
const mockPlaces = [
    {
        placeId: "mock_place_001",
        name: "The Reader's Cafe",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.6422, longitude: 77.3700 },
        types: ["restaurant", "cafe"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=The+Readers+Cafe+Ghaziabad"
    },
    {
        placeId: "mock_place_002",
        name: "Shipra Mall",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.6353, longitude: 77.3704 },
        types: ["shopping_mall"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Shipra+Mall"
    },
    {
        placeId: "mock_place_003",
        name: "Worlds of Wonder",
        address: "Sector 38A, Noida, Uttar Pradesh",
        location: { latitude: 28.5635, longitude: 77.3210 },
        types: ["amusement_park"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Worlds+of+Wonder+Noida"
    },
    {
        placeId: "mock_place_004",
        name: "ISKATE",
        address: "Ambience Mall, Gurugram, Haryana",
        location: { latitude: 28.5045, longitude: 77.0970 },
        types: ["ice_skating_rink", "amusement_center"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=ISKATE+Gurugram"
    },
    {
        placeId: "mock_place_005",
        name: "Drizzling Land",
        address: "Delhi-Meerut Road, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.7500, longitude: 77.4800 },
        types: ["amusement_park", "water_park"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Drizzling+Land+Ghaziabad"
    },
    {
        placeId: "mock_place_006",
        name: "Pacific Mall",
        address: "Sahibabad, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.6558, longitude: 77.3230 },
        types: ["shopping_mall"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Pacific+Mall+Ghaziabad"
    },
    {
        placeId: "mock_place_007",
        name: "Bikanervala",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.6400, longitude: 77.3650 },
        types: ["restaurant"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Bikanervala+Indirapuram"
    },
    {
        placeId: "mock_place_008",
        name: "City Forest",
        address: "Raj Nagar Extension, Ghaziabad, Uttar Pradesh",
        location: { latitude: 28.7000, longitude: 77.4000 },
        types: ["park"],
        googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=City+Forest+Ghaziabad"
    }
];

const searchMockPlaces = (req, res) => {
    try {
        const { query } = req.query;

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

        const searchTerms = query
            .toLowerCase()
            .split(/[\s,]+/)
            .filter(term =>
                term.length > 2 &&
                !["the", "and", "for", "near", "in"].includes(term)
            );

        const results = mockPlaces.filter(place => {
            const searchableText = [
                place.name,
                place.address,
                ...place.types
            ].join(" ").toLowerCase();

            return searchTerms.some(term =>
                searchableText.includes(term)
            );
        });

        return res.status(200).json({
            success: true,
            count: results.length,
            places: results,
            isMockData: true
        });
    }
    catch (err) {
        console.error("Mock Place Search Error:", err);

        return res.status(500).json({
            success: false,
            message: "Failed to search places."
        });
    }
};

module.exports = {
    searchMockPlaces
};
