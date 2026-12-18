const searchPlaces = async (req, res) => {
    try {
        const { query, lat, lng, radius } = req.query;

        // Validate search query
        if (
            typeof query !== "string" ||
            !query.trim() ||
            query.trim().length > 200
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid search query is required."
            });
        }

        const apiKey = process.env.GOOGLE_PLACES_API_KEY;

        if (!apiKey || apiKey === "your_google_places_api_key") {
            return res.status(503).json({
                success: false,
                message: "Google Places API is not configured."
            });
        }

        // Validate optional location parameters
        const hasLat = lat !== undefined;
        const hasLng = lng !== undefined;
        const hasRadius = radius !== undefined;

        if (hasLat !== hasLng) {
            return res.status(400).json({
                success: false,
                message: "Both latitude and longitude are required."
            });
        }

        if (hasRadius && !hasLat) {
            return res.status(400).json({
                success: false,
                message: "Latitude and longitude are required when providing a radius."
            });
        }

        const requestBody = {
            textQuery: query.trim(),
            pageSize: 10,
            regionCode: "IN"
        };

        // Add location bias when coordinates are provided
        if (hasLat && hasLng) {
            if (
                typeof lat !== "string" ||
                typeof lng !== "string" ||
                (hasRadius && typeof radius !== "string")
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid location parameters."
                });
            }

            const latitude = Number(lat);
            const longitude = Number(lng);
            const searchRadius = hasRadius ? Number(radius) : 5000;

            if (
                !Number.isFinite(latitude) ||
                latitude < -90 ||
                latitude > 90 ||
                !Number.isFinite(longitude) ||
                longitude < -180 ||
                longitude > 180 ||
                !Number.isFinite(searchRadius) ||
                searchRadius <= 0 ||
                searchRadius > 50000
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid location coordinates or radius."
                });
            }

            requestBody.locationBias = {
                circle: {
                    center: {
                        latitude,
                        longitude
                    },
                    radius: searchRadius
                }
            };
        }

        // Call Google Places API with a 10-second timeout
        const response = await fetch(
            "https://places.googleapis.com/v1/places:searchText",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Goog-Api-Key": apiKey,
                    "X-Goog-FieldMask": [
                        "places.id",
                        "places.displayName",
                        "places.formattedAddress",
                        "places.location",
                        "places.types",
                        "places.googleMapsUri"
                    ].join(",")
                },
                body: JSON.stringify(requestBody),
                signal: AbortSignal.timeout(10000)
            }
        );

        let data;

        try {
            data = await response.json();
        }
        catch (parseError) {
            console.error("Google Places Invalid Response:", parseError);

            return res.status(502).json({
                success: false,
                message: "Google Places returned an invalid response."
            });
        }

        if (!response.ok) {
            console.error("Google Places API Error:", {
                status: response.status,
                error: data.error?.message || "Unknown API error"
            });

            return res.status(502).json({
                success: false,
                message: "Google Places search failed."
            });
        }

        // Normalize Google Places results
        const places = (
            Array.isArray(data.places) ? data.places : []
        ).map(place => ({
            placeId: place.id,
            name: place.displayName?.text || "Unknown Place",
            address: place.formattedAddress || null,
            location: place.location || null,
            types: Array.isArray(place.types) ? place.types : [],
            googleMapsUrl: place.googleMapsUri || null
        }));

        return res.status(200).json({
            success: true,
            count: places.length,
            places
        });
    }
    catch (err) {
        console.error("Search Places Error:", err);

        if (err.name === "TimeoutError" || err.name === "AbortError") {
            return res.status(504).json({
                success: false,
                message: "Google Places request timed out. Please try again."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to search places."
        });
    }
};

module.exports = {
    searchPlaces
};
