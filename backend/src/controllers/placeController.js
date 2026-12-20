
const MOCK_PLACES = [
    {
        placeId: "mock_place_001",
        name: "The Reader's Cafe",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6358,
            longitude: 77.3705
        },
        types: ["cafe", "restaurant", "food"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Readers+Cafe+Ghaziabad"
    },
    {
        placeId: "mock_place_002",
        name: "Shipra Mall",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6353,
            longitude: 77.3691
        },
        types: ["shopping_mall", "shopping", "entertainment"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Shipra+Mall+Ghaziabad"
    },
    {
        placeId: "mock_place_003",
        name: "Worlds of Wonder",
        address: "Sector 38A, Noida, Uttar Pradesh, India",
        location: {
            latitude: 28.5672,
            longitude: 77.3245
        },
        types: ["amusement_park", "tourist_attraction", "entertainment"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Worlds+of+Wonder+Noida"
    },
    {
        placeId: "mock_place_004",
        name: "ISKATE",
        address: "Ambience Mall, Gurugram, Haryana, India",
        location: {
            latitude: 28.5035,
            longitude: 77.0971
        },
        types: ["ice_skating_rink", "sports", "entertainment"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=ISKATE+Gurugram"
    },
    {
        placeId: "mock_place_005",
        name: "Drizzling Land",
        address: "Delhi-Meerut Expressway, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6985,
            longitude: 77.4545
        },
        types: ["amusement_park", "water_park", "entertainment"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Drizzling+Land+Ghaziabad"
    },
    {
        placeId: "mock_place_006",
        name: "Pacific Mall",
        address: "Kaushambi, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6458,
            longitude: 77.3248
        },
        types: ["shopping_mall", "shopping", "entertainment"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Pacific+Mall+Ghaziabad"
    },
    {
        placeId: "mock_place_007",
        name: "Bikanervala",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6415,
            longitude: 77.3700
        },
        types: ["restaurant", "indian_restaurant", "food"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Bikanervala+Indirapuram"
    },
    {
        placeId: "mock_place_008",
        name: "City Forest",
        address: "Raj Nagar Extension, Ghaziabad, Uttar Pradesh, India",
        location: {
            latitude: 28.6945,
            longitude: 77.4140
        },
        types: ["park", "tourist_attraction", "outdoor"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=City+Forest+Ghaziabad"
    }
];

// Search mock places during local development
const searchMockPlaces = (query) => {
    const normalizedQuery = query.toLowerCase().trim();

    const words = normalizedQuery
        .split(/[\s,]+/)
        .filter(word => word.length > 2);

    const stopWords = [
        "the",
        "for",
        "and",
        "near",
        "in",
        "at",
        "around",
        "best",
        "places",
        "place"
    ];

    const searchWords = words.filter(
        word => !stopWords.includes(word)
    );

    const categoryKeywords = {
        restaurant: [
            "restaurant",
            "restaurants",
            "food",
            "dinner",
            "lunch",
            "eat",
            "eating"
        ],
        cafe: [
            "cafe",
            "cafes",
            "coffee",
            "coffeehouse"
        ],
        shopping_mall: [
            "mall",
            "malls",
            "shopping",
            "shop"
        ],
        amusement_park: [
            "amusement",
            "adventure",
            "rides",
            "waterpark",
            "water",
            "park"
        ],
        sports: [
            "sports",
            "skating",
            "ice",
            "activity",
            "activities"
        ],
        park: [
            "park",
            "parks",
            "garden",
            "nature"
        ]
    };

    const matchingCategories = Object.entries(categoryKeywords)
        .filter(([, keywords]) =>
            keywords.some(keyword =>
                searchWords.includes(keyword)
            )
        )
        .map(([category]) => category);

    const results = MOCK_PLACES.filter(place => {
        const searchableText = [
            place.name,
            place.address,
            ...place.types
        ].join(" ").toLowerCase();

        const matchesText = searchWords.some(word =>
            searchableText.includes(word)
        );

        const matchesCategory = matchingCategories.some(category =>
            place.types.includes(category)
        );

        // If a category is present, prioritize category matches.
        if (matchingCategories.length > 0) {
            return matchesCategory || matchesText;
        }

        return matchesText;
    });

    // Return useful suggestions even when no exact match exists.
    return (results.length > 0 ? results : MOCK_PLACES)
        .slice(0, 10);
};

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

        // Use mock places only in development when no API key exists.
        if (
            process.env.NODE_ENV === "development" &&
            (!apiKey || apiKey === "your_google_places_api_key")
        ) {
            const places = searchMockPlaces(query);

            return res.status(200).json({
                success: true,
                count: places.length,
                places,
                isMockData: true
            });
        }

        // Do not silently use mock data in production.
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
            places,
            isMockData: false
        });
    }
    catch (err) {
        console.error("Search Places Error:", err);

        if (
            err.name === "TimeoutError" ||
            err.name === "AbortError"
        ) {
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
