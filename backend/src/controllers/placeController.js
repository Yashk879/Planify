
const MOCK_PLACES = [
    // =====================================================
    // EXISTING POPULAR PLACES
    // =====================================================
    {
        placeId: "mock_place_001",
        name: "The Reader's Cafe",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6358, longitude: 77.3705 },
        types: ["cafe", "restaurant", "food"],
    },
    {
        placeId: "mock_place_002",
        name: "Shipra Mall",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6353, longitude: 77.3691 },
        types: ["shopping_mall", "shopping", "entertainment"],
    },
    {
        placeId: "mock_place_003",
        name: "Worlds of Wonder",
        address: "Sector 38A, Noida, Uttar Pradesh, India",
        location: { latitude: 28.5672, longitude: 77.3245 },
        types: ["amusement_park", "tourist_attraction", "entertainment"],
    },
    {
        placeId: "mock_place_004",
        name: "ISKATE",
        address: "Ambience Mall, Gurugram, Haryana, India",
        location: { latitude: 28.5035, longitude: 77.0971 },
        types: ["ice_skating_rink", "sports", "entertainment"],
    },
    {
        placeId: "mock_place_005",
        name: "Drizzling Land",
        address: "Delhi-Meerut Expressway, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6985, longitude: 77.4545 },
        types: ["amusement_park", "water_park", "entertainment"],
    },
    {
        placeId: "mock_place_006",
        name: "Pacific Mall",
        address: "Kaushambi, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6458, longitude: 77.3248 },
        types: ["shopping_mall", "shopping", "entertainment"],
    },
    {
        placeId: "mock_place_007",
        name: "Bikanervala",
        address: "Indirapuram, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6415, longitude: 77.3700 },
        types: ["restaurant", "indian_restaurant", "food"],
    },
    {
        placeId: "mock_place_008",
        name: "City Forest",
        address: "Raj Nagar Extension, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6945, longitude: 77.4140 },
        types: ["park", "tourist_attraction", "outdoor"],
    },

    // =====================================================
    // CROSSINGS REPUBLIK AND PARAMOUNT
    // These are named listings / map-search shortcuts.
    // Check current operating status before treating them
    // as confirmed open businesses.
    // =====================================================
    {
        placeId: "crossing_001",
        name: "Paramount Symphony",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6250, longitude: 77.4350 },
        types: ["residential_area", "shopping", "food"],
    },
    {
        placeId: "crossing_002",
        name: "Paramount Spectrum",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["shopping_mall", "shopping", "food"],
    },
    {
        placeId: "crossing_003",
        name: "Orbit Plaza",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6265, longitude: 77.4370 },
        types: ["shopping_mall", "shopping", "restaurant"],
    },
    {
        placeId: "crossing_004",
        name: "Ajnara Arcade",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6270, longitude: 77.4355 },
        types: ["shopping_mall", "shopping", "restaurant"],
    },
    {
        placeId: "crossing_005",
        name: "Panchsheel Square",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6245, longitude: 77.4335 },
        types: ["shopping_mall", "shopping", "restaurant"],
    },
    {
        placeId: "crossing_006",
        name: "Galleria Market",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6255, longitude: 77.4345 },
        types: ["shopping_area", "shopping", "market"],
    },
    {
        placeId: "crossing_007",
        name: "Galleria Market 2",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4340 },
        types: ["shopping_area", "shopping", "market"],
    },
    {
        placeId: "crossing_008",
        name: "Coffee Voodoo",
        address: "Assotech HI-STREET, Crossings Republik, Ghaziabad, India",
        location: { latitude: 28.6255, longitude: 77.4365 },
        types: ["cafe", "coffee", "restaurant"],
    },
    {
        placeId: "crossing_009",
        name: "Chaayos",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6250, longitude: 77.4350 },
        types: ["cafe", "tea", "restaurant"],
    },
    {
        placeId: "crossing_010",
        name: "Red Cherry Cafe",
        address: "Orbit Plaza, Crossings Republik, Ghaziabad, India",
        location: { latitude: 28.6265, longitude: 77.4370 },
        types: ["cafe", "restaurant", "food"],
    },
    {
        placeId: "crossing_011",
        name: "Butter Berry",
        address: "Orbit Plaza, Crossings Republik, Ghaziabad, India",
        location: { latitude: 28.6265, longitude: 77.4370 },
        types: ["cafe", "bakery", "dessert"],
    },
    {
        placeId: "crossing_012",
        name: "Yaariyaan Cafe",
        address: "Tyagi Market, Crossings Republik, Ghaziabad, India",
        location: { latitude: 28.6250, longitude: 77.4340 },
        types: ["cafe", "restaurant", "food"],
    },
    {
        placeId: "crossing_013",
        name: "Cafe Snooker",
        address: "Near Paramount Symphony, Crossings Republik, Ghaziabad, India",
        location: { latitude: 28.6250, longitude: 77.4350 },
        types: ["cafe", "snooker", "sports", "entertainment"],
    },
    {
        placeId: "crossing_014",
        name: "Haldiram's",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["restaurant", "indian_restaurant", "sweets", "food"],
    },
    {
        placeId: "crossing_015",
        name: "KFC",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["restaurant", "fast_food", "food"],
    },
    {
        placeId: "crossing_016",
        name: "Pizza Hut",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["restaurant", "pizza", "food"],
    },
    {
        placeId: "crossing_017",
        name: "Wow Kitchen",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["restaurant", "food"],
    },
    {
        placeId: "crossing_018",
        name: "The Mask Cafe and Lounge",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["cafe", "restaurant", "lounge", "food"],
    },
    {
        placeId: "crossing_019",
        name: "Mithaas",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["restaurant", "sweets", "food"],
    },
    {
        placeId: "crossing_020",
        name: "Vishal Mega Mart",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["shopping", "department_store", "supermarket"],
    },
    {
        placeId: "crossing_021",
        name: "More Supermarket",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6260, longitude: 77.4360 },
        types: ["supermarket", "grocery", "shopping"],
    },
    {
        placeId: "crossing_022",
        name: "Crossings Republik Green Belt",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6240, longitude: 77.4320 },
        types: ["park", "garden", "picnic", "outdoor"],
    },
    {
        placeId: "crossing_023",
        name: "Crossings Republik Central Park",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6245, longitude: 77.4340 },
        types: ["park", "garden", "picnic", "outdoor"],
    },
    {
        placeId: "crossing_024",
        name: "Crossings Sports Ground",
        address: "Crossings Republik, Ghaziabad, Uttar Pradesh, India",
        location: { latitude: 28.6240, longitude: 77.4370 },
        types: ["sports", "cricket", "football", "outdoor"],
    },

    // =====================================================
    // POPULAR DELHI-NCR LANDMARKS
    // =====================================================
    {
        placeId: "known_001",
        name: "India Gate",
        address: "Kartavya Path, New Delhi, Delhi, India",
        location: { latitude: 28.6129, longitude: 77.2295 },
        types: ["tourist_attraction", "historical_landmark", "picnic"],
    },
    {
        placeId: "known_002",
        name: "Connaught Place",
        address: "Connaught Place, New Delhi, Delhi, India",
        location: { latitude: 28.6315, longitude: 77.2167 },
        types: ["shopping_area", "restaurant", "cafe"],
    },
    {
        placeId: "known_003",
        name: "Lodhi Garden",
        address: "Lodhi Road, New Delhi, Delhi, India",
        location: { latitude: 28.5931, longitude: 77.2197 },
        types: ["park", "picnic", "garden"],
    },
    {
        placeId: "known_004",
        name: "Garden of Five Senses",
        address: "Saidul Ajaib, Saket, New Delhi, India",
        location: { latitude: 28.5133, longitude: 77.1970 },
        types: ["park", "picnic", "tourist_attraction"],
    },
    {
        placeId: "known_005",
        name: "Humayun's Tomb",
        address: "Nizamuddin East, New Delhi, India",
        location: { latitude: 28.5933, longitude: 77.2507 },
        types: ["historical_landmark", "tourist_attraction"],
    },
    {
        placeId: "known_006",
        name: "Qutub Minar",
        address: "Mehrauli, New Delhi, India",
        location: { latitude: 28.5245, longitude: 77.1855 },
        types: ["historical_landmark", "tourist_attraction"],
    },
    {
        placeId: "known_007",
        name: "Akshardham Temple",
        address: "Pandav Nagar, New Delhi, India",
        location: { latitude: 28.6127, longitude: 77.2773 },
        types: ["tourist_attraction", "religious_site"],
    },
    {
        placeId: "known_008",
        name: "National Zoological Park",
        address: "Mathura Road, New Delhi, India",
        location: { latitude: 28.6030, longitude: 77.2480 },
        types: ["zoo", "tourist_attraction", "family_activity"],
    },
    {
        placeId: "known_009",
        name: "Sanjay Van",
        address: "Vasant Kunj, New Delhi, India",
        location: { latitude: 28.5200, longitude: 77.1700 },
        types: ["park", "nature", "picnic"],
    },
    {
        placeId: "known_010",
        name: "Hauz Khas Village",
        address: "Hauz Khas, New Delhi, India",
        location: { latitude: 28.5543, longitude: 77.1940 },
        types: ["restaurant", "cafe", "shopping_area", "entertainment"],
    },
];

// =====================================================
// LOCALITY DATA
// Each locality has an approximate neighbourhood centre.
// =====================================================

const LOCALITIES = {
    "Ghaziabad": {
        state: "Uttar Pradesh",
        areas: [
            ["Indirapuram", 28.6422, 77.3700],
            ["Vaishali", 28.6458, 77.3390],
            ["Vasundhara", 28.6600, 77.3650],
            ["Kaushambi", 28.6450, 77.3240],
            ["Sahibabad", 28.6690, 77.3500],
            ["Raj Nagar", 28.6850, 77.4420],
            ["Raj Nagar Extension", 28.7000, 77.4000],
            ["Kavi Nagar", 28.6690, 77.4530],
            ["Shastri Nagar", 28.6750, 77.4550],
            ["Nehru Nagar", 28.6650, 77.4300],
            ["Patel Nagar", 28.6700, 77.4200],
            ["Crossings Republik", 28.6250, 77.4350],
            ["Paramount Symphony", 28.6250, 77.4350],
            ["Paramount Spectrum", 28.6260, 77.4360],
            ["Pratap Vihar", 28.6400, 77.4250],
            ["Vijay Nagar", 28.6550, 77.4100],
            ["Siddharth Vihar", 28.6400, 77.3900],
            ["Mohan Nagar", 28.6750, 77.3850],
            ["Loni", 28.7500, 77.2900],
            ["Muradnagar", 28.7800, 77.5000],
            ["Modinagar", 28.8300, 77.5800],
            ["Dasna", 28.6800, 77.5200],
            ["Govindpuram", 28.7100, 77.4700],
            ["Wave City", 28.6500, 77.5200],
            ["Dundahera", 28.6200, 77.4250],
            ["Shalimar Garden", 28.6850, 77.3400],
            ["Rajendra Nagar", 28.6900, 77.3500],
            ["Surya Nagar", 28.6750, 77.3250],
            ["Ramprastha", 28.6700, 77.3300],
            ["Chiranjeev Vihar", 28.6800, 77.4600],
            ["Sanjay Nagar", 28.7000, 77.4500],
            ["Old Ghaziabad", 28.6650, 77.4300],
            ["Hapur Road", 28.6500, 77.4550],
            ["Meerut Road", 28.6900, 77.4400],
            ["NH-24", 28.6350, 77.4650],
            ["Delhi Gate", 28.6650, 77.4300],
            ["Madhuban Bapudham", 28.6600, 77.4750],
            ["Chander Nagar", 28.6700, 77.3400],
            ["Gyan Khand", 28.6480, 77.3750],
            ["Niti Khand", 28.6500, 77.3700],
            ["Ahinsa Khand", 28.6350, 77.3750],
            ["Shakti Khand", 28.6550, 77.3750],
            ["Shipra Suncity", 28.6350, 77.3750],
        ],
    },

    "Delhi": {
        state: "Delhi",
        areas: [
            ["Connaught Place", 28.6315, 77.2167],
            ["Karol Bagh", 28.6514, 77.1907],
            ["Paharganj", 28.6440, 77.2130],
            ["Chandni Chowk", 28.6506, 77.2303],
            ["Civil Lines", 28.6760, 77.2250],
            ["Kashmere Gate", 28.6670, 77.2280],
            ["Rajouri Garden", 28.6420, 77.1210],
            ["Patel Nagar", 28.6510, 77.1680],
            ["Punjabi Bagh", 28.6680, 77.1310],
            ["Moti Nagar", 28.6570, 77.1430],
            ["Shalimar Bagh", 28.7170, 77.1620],
            ["Pitampura", 28.7030, 77.1320],
            ["Rohini", 28.7490, 77.0560],
            ["Prashant Vihar", 28.7130, 77.1390],
            ["Model Town", 28.7020, 77.1930],
            ["Ashok Vihar", 28.6900, 77.1760],
            ["Kamla Nagar", 28.6820, 77.2050],
            ["GTB Nagar", 28.6980, 77.2040],
            ["Mukherjee Nagar", 28.7100, 77.2050],
            ["Burari", 28.7580, 77.2000],
            ["Saket", 28.5245, 77.2066],
            ["Malviya Nagar", 28.5350, 77.2100],
            ["Hauz Khas", 28.5543, 77.1940],
            ["Green Park", 28.5590, 77.2060],
            ["Greater Kailash", 28.5490, 77.2420],
            ["Greater Kailash 1", 28.5490, 77.2350],
            ["Greater Kailash 2", 28.5350, 77.2440],
            ["Defence Colony", 28.5730, 77.2310],
            ["Lajpat Nagar", 28.5670, 77.2430],
            ["South Extension", 28.5680, 77.2210],
            ["Kalkaji", 28.5490, 77.2580],
            ["Nehru Place", 28.5490, 77.2510],
            ["Chittaranjan Park", 28.5380, 77.2500],
            ["New Friends Colony", 28.5610, 77.2680],
            ["Vasant Kunj", 28.5200, 77.1580],
            ["Vasant Vihar", 28.5610, 77.1610],
            ["Munirka", 28.5550, 77.1730],
            ["Mehrauli", 28.5240, 77.1850],
            ["Chhatarpur", 28.5060, 77.1750],
            ["Sultanpur", 28.4880, 77.1610],
            ["Sarita Vihar", 28.5280, 77.2880],
            ["Jasola", 28.5410, 77.2940],
            ["Okhla", 28.5350, 77.2800],
            ["Khan Market", 28.6000, 77.2270],
            ["Lodhi Colony", 28.5880, 77.2250],
            ["Jor Bagh", 28.5900, 77.2180],
            ["Nizamuddin", 28.5880, 77.2500],
            ["Laxmi Nagar", 28.6300, 77.2770],
            ["Preet Vihar", 28.6410, 77.2950],
            ["Anand Vihar", 28.6470, 77.3150],
            ["Mayur Vihar", 28.6050, 77.2950],
            ["Mayur Vihar Phase 1", 28.6050, 77.2950],
            ["Mayur Vihar Phase 2", 28.6170, 77.3050],
            ["Patparganj", 28.6230, 77.3000],
            ["Vivek Vihar", 28.6720, 77.3150],
            ["Shahdara", 28.6730, 77.2890],
            ["Dilshad Garden", 28.6750, 77.3250],
            ["Krishna Nagar", 28.6580, 77.2870],
            ["Gandhi Nagar", 28.6620, 77.2800],
            ["Geeta Colony", 28.6500, 77.2750],
            ["Shastri Park", 28.6690, 77.2500],
            ["Yamuna Vihar", 28.7020, 77.2800],
            ["Bhajanpura", 28.7040, 77.2650],
            ["Seelampur", 28.6690, 77.2650],
            ["Dilshad Colony", 28.6800, 77.3300],
            ["Dwarka", 28.5921, 77.0460],
            ["Dwarka Sector 6", 28.5910, 77.0670],
            ["Dwarka Sector 10", 28.5810, 77.0580],
            ["Dwarka Sector 12", 28.5920, 77.0400],
            ["Dwarka Sector 21", 28.5520, 77.0580],
            ["Janakpuri", 28.6219, 77.0878],
            ["Tilak Nagar", 28.6360, 77.0960],
            ["Uttam Nagar", 28.6210, 77.0560],
            ["Vikaspuri", 28.6380, 77.0700],
            ["Subhash Nagar", 28.6410, 77.1060],
            ["Hari Nagar", 28.6250, 77.1080],
            ["Najafgarh", 28.6120, 76.9790],
            ["Palam", 28.5890, 77.0820],
            ["Mahipalpur", 28.5430, 77.1230],
            ["Kapashera", 28.5270, 77.0860],
            ["Paschim Vihar", 28.6690, 77.1020],
            ["Meera Bagh", 28.6600, 77.0900],
            ["Nangloi", 28.6830, 77.0670],
            ["Mundka", 28.6820, 77.0300],
            ["Tagore Garden", 28.6500, 77.1120],
            ["Kirti Nagar", 28.6550, 77.1510],
            ["Ramesh Nagar", 28.6520, 77.1300],
        ],
    },

    "Noida": {
        state: "Uttar Pradesh",
        areas: [
            ["Sector 18", 28.5708, 77.3260],
            ["Sector 16", 28.5780, 77.3170],
            ["Sector 15", 28.5850, 77.3100],
            ["Sector 29", 28.5700, 77.3350],
            ["Sector 37", 28.5650, 77.3500],
            ["Sector 38A", 28.5635, 77.3210],
            ["Sector 50", 28.5700, 77.3670],
            ["Sector 51", 28.5720, 77.3650],
            ["Sector 52", 28.5880, 77.3660],
            ["Sector 62", 28.6270, 77.3650],
            ["Sector 63", 28.6270, 77.3800],
            ["Sector 75", 28.5700, 77.3850],
            ["Sector 76", 28.5650, 77.3850],
            ["Sector 78", 28.5650, 77.3900],
            ["Sector 104", 28.5350, 77.3650],
            ["Sector 110", 28.5350, 77.3700],
            ["Sector 125", 28.5450, 77.3350],
            ["Sector 137", 28.5050, 77.4050],
            ["Sector 142", 28.5000, 77.4100],
            ["Sector 150", 28.4900, 77.4800],
            ["Sector 93A", 28.5200, 77.3750],
            ["Sector 120", 28.5750, 77.3900],
            ["Sector 128", 28.5350, 77.3500],
            ["Sector 135", 28.5050, 77.3850],
        ],
    },

    "Greater Noida": {
        state: "Uttar Pradesh",
        areas: [
            ["Alpha 1", 28.4700, 77.5100],
            ["Alpha 2", 28.4650, 77.5150],
            ["Beta 1", 28.4750, 77.5250],
            ["Beta 2", 28.4700, 77.5300],
            ["Gamma 1", 28.4800, 77.5350],
            ["Delta 1", 28.4650, 77.5450],
            ["Pari Chowk", 28.4650, 77.5080],
            ["Knowledge Park 1", 28.4550, 77.4950],
            ["Knowledge Park 2", 28.4500, 77.4900],
            ["Knowledge Park 3", 28.4450, 77.4850],
            ["Knowledge Park 5", 28.4300, 77.5000],
            ["Surajpur", 28.5150, 77.5050],
            ["Ecotech", 28.5350, 77.4900],
            ["Techzone 4", 28.5900, 77.4450],
            ["Noida Extension", 28.5950, 77.4350],
            ["Gaur City", 28.6050, 77.4350],
            ["Bisrakh", 28.5700, 77.4300],
            ["Jaypee Greens", 28.4600, 77.5100],
        ],
    },

    "Gurugram": {
        state: "Haryana",
        areas: [
            ["Cyber City", 28.4950, 77.0890],
            ["Golf Course Road", 28.4600, 77.0950],
            ["Sohna Road", 28.4200, 77.0400],
            ["Sector 29", 28.4690, 77.0620],
            ["Sector 14", 28.4690, 77.0460],
            ["Sector 15", 28.4650, 77.0450],
            ["Sector 31", 28.4500, 77.0500],
            ["Sector 43", 28.4590, 77.0850],
            ["Sector 56", 28.4250, 77.0950],
            ["Sector 57", 28.4200, 77.0850],
            ["Sector 65", 28.4050, 77.0850],
            ["Palam Vihar", 28.5100, 77.0300],
            ["DLF Phase 1", 28.4750, 77.1000],
            ["DLF Phase 2", 28.4900, 77.0950],
            ["DLF Phase 3", 28.4950, 77.0850],
            ["Udyog Vihar", 28.5050, 77.0800],
            ["Manesar", 28.3600, 76.9400],
        ],
    },

    "Faridabad": {
        state: "Haryana",
        areas: [
            ["Sector 15", 28.3950, 77.3150],
            ["Sector 16", 28.4050, 77.3150],
            ["Sector 17", 28.4100, 77.3200],
            ["Sector 21C", 28.4300, 77.2950],
            ["Sector 28", 28.4450, 77.3000],
            ["Sector 37", 28.4800, 77.3050],
            ["NIT Faridabad", 28.3900, 77.2900],
            ["Old Faridabad", 28.4050, 77.3100],
            ["Greater Faridabad", 28.3900, 77.3500],
            ["Neharpar", 28.3900, 77.3550],
            ["Ballabgarh", 28.3400, 77.3200],
            ["Surajkund", 28.4900, 77.2900],
            ["Badkhal", 28.4200, 77.2800],
        ],
    },
};

// =====================================================
// MOCK CATEGORIES
// Ten categories across every locality generate 1,000+
// category-based suggestions.
// =====================================================

const MOCK_CATEGORIES = [
    {
        label: "Cafe",
        type: "cafe",
        keywords: ["cafe", "cafes", "coffee", "coffeehouse", "bakery", "dessert"],
    },
    {
        label: "Restaurant",
        type: "restaurant",
        keywords: ["restaurant", "restaurants", "food", "dinner", "lunch", "dining", "eat"],
    },
    {
        label: "Shopping",
        type: "shopping_mall",
        keywords: ["shopping", "shop", "shops", "mall", "malls", "market", "store"],
    },
    {
        label: "Park and Picnic",
        type: "park",
        keywords: ["park", "parks", "garden", "nature", "picnic", "outdoor"],
    },
    {
        label: "Cinema",
        type: "movie_theater",
        keywords: ["cinema", "movie", "movies", "theatre", "theater", "multiplex"],
    },
    {
        label: "Entertainment",
        type: "amusement_center",
        keywords: ["entertainment", "gaming", "games", "arcade", "bowling", "fun"],
    },
    {
        label: "Sports",
        type: "sports_complex",
        keywords: ["sports", "sport", "badminton", "football", "cricket", "activity", "activities"],
    },
    {
        label: "Tourist Attraction",
        type: "tourist_attraction",
        keywords: ["tourism", "tourist", "attraction", "sightseeing", "landmark"],
    },
    {
        label: "Gym and Fitness",
        type: "gym",
        keywords: ["gym", "fitness", "workout", "exercise", "yoga"],
    },
    {
        label: "Salon and Spa",
        type: "beauty_salon",
        keywords: ["salon", "spa", "beauty", "haircut", "massage"],
    },
];

// =====================================================
// GENERATE MOCK SUGGESTIONS
// =====================================================

const generatedMockPlaces = [];
let generatedPlaceCounter = 1;

Object.entries(LOCALITIES).forEach(([city, cityData]) => {
    cityData.areas.forEach(([areaName, latitude, longitude]) => {
        MOCK_CATEGORIES.forEach((category, categoryIndex) => {
            const searchQuery = `${category.label} near ${areaName}, ${city}`;

            generatedMockPlaces.push({
                placeId: `generated_${generatedPlaceCounter++}`,
                name: `${category.label} options near ${areaName}`,
                address: `${areaName}, ${city}, ${cityData.state}, India`,
                location: {
                    latitude: latitude + categoryIndex * 0.0001,
                    longitude: longitude + categoryIndex * 0.0001,
                },
                types: [category.type],
                searchKeywords: category.keywords,
                googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`,
                isMockPlace: true,
                isGeneratedSuggestion: true,
            });
        });
    });
});

// Add map links and mock metadata to named places.
const namedMockPlaces = MOCK_PLACES.map((place) => ({
    ...place,
    googleMapsUrl:
        place.googleMapsUrl ||
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
            `${place.name}, ${place.address}`
        )}`,
    isMockPlace: true,
    isGeneratedSuggestion: false,
}));

const ALL_MOCK_PLACES = [
    ...namedMockPlaces,
    ...generatedMockPlaces,
];

// =====================================================
// SEARCH ALIASES
// =====================================================

const SEARCH_ALIASES = {
    cafes: "cafe",
    coffee: "cafe",
    coffeehouse: "cafe",
    restaurants: "restaurant",
    food: "restaurant",
    dining: "restaurant",
    eat: "restaurant",
    malls: "mall",
    shops: "shop",
    stores: "store",
    shopping: "shopping",
    parks: "park",
    gardens: "garden",
    picnic: "picnic",
    cinemas: "cinema",
    movies: "movie",
    theatres: "theatre",
    theaters: "theater",
    multiplexes: "multiplex",
    games: "gaming",
    activities: "activity",
    attractions: "attraction",
    sightseeing: "tourist",
    workouts: "workout",
    gyms: "gym",
    gurgaon: "gurugram",
    crossings: "crossings",
    "crossing": "crossings",
};

const STOP_WORDS = new Set([
    "the", "and", "for", "near", "in", "at", "around",
    "best", "top", "good", "places", "place", "options",
    "to", "do", "me", "of", "a", "an", "with",
    "find", "show", "search", "want", "looking",
]);

const normalizeText = (value) =>
    String(value || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

const tokenize = (value) =>
    normalizeText(value)
        .split(/[\s,]+/)
        .map((word) => SEARCH_ALIASES[word] || word)
        .filter((word) => word.length > 1 && !STOP_WORDS.has(word));

// =====================================================
// CATEGORY MATCHING
// =====================================================

const getMatchingCategories = (searchTerms) => {
    return MOCK_CATEGORIES.filter((category) =>
        category.keywords.some((keyword) => {
            const normalizedKeyword = normalizeText(keyword);
            return searchTerms.some((term) =>
                normalizedKeyword.includes(term) ||
                term.includes(normalizedKeyword)
            );
        })
    );
};

// =====================================================
// MOCK SEARCH
// =====================================================

const searchMockPlaces = (query) => {
    const searchTerms = tokenize(query);

    if (searchTerms.length === 0) {
        return [];
    }

    const matchingCategories = getMatchingCategories(searchTerms);

    const scoredResults = ALL_MOCK_PLACES.map((place) => {
        const searchableText = normalizeText([
            place.name,
            place.address,
            ...place.types,
            ...(place.searchKeywords || []),
        ].join(" "));

        const matchedTerms = searchTerms.filter((term) =>
            searchableText.includes(term)
        );

        const categoryMatch = matchingCategories.some((category) =>
            place.types.includes(category.type)
        );

        // Prefer exact named places over generated suggestions.
        let score = matchedTerms.length * 10;

        if (categoryMatch) {
            score += 15;
        }

        if (!place.isGeneratedSuggestion) {
            score += 20;
        }

        return {
            place,
            score,
            matchedCount: matchedTerms.length,
        };
    });

    // Require every meaningful search term to match.
    // This prevents unrelated locations from appearing.
    const results = scoredResults
        .filter((item) =>
            item.matchedCount === searchTerms.length
        )
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return a.place.name.localeCompare(b.place.name);
        })
        .map((item) => item.place);

    return results;
};

// =====================================================
// GOOGLE PLACES + MOCK FALLBACK SERVICE
// =====================================================



const searchPlaces = async (req, res) => {
    try {
        const { query, page = "1", pageToken, lat, lng, radius } = req.query;

        if (!query || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search query is required"
            });
        }

        const currentPage = Number(page);
        const PAGE_SIZE = 10;

        if (
            !Number.isInteger(currentPage) ||
            currentPage < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid page number"
            });
        }

        // ==========================================
        // MOCK DATA PAGINATION
        // ==========================================

        if (
            process.env.NODE_ENV === "development" &&
            !process.env.GOOGLE_PLACES_API_KEY
        ) {
            const allPlaces = searchMockPlaces(query.trim());

            const totalResults = allPlaces.length;
            const totalPages = Math.ceil(totalResults / PAGE_SIZE);

            const startIndex = (currentPage - 1) * PAGE_SIZE;

            const places = allPlaces.slice(
                startIndex,
                startIndex + PAGE_SIZE
            );

            return res.status(200).json({
                success: true,
                count: places.length,
                places,
                pagination: {
                    page: currentPage,
                    pageSize: PAGE_SIZE,
                    totalResults,
                    totalPages,
                    hasNextPage: currentPage < totalPages,
                    hasPreviousPage: currentPage > 1
                }
            });
        }

        // ==========================================
        // GOOGLE PLACES API PAGINATION
        // ==========================================

        const apiKey = process.env.GOOGLE_PLACES_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                success: false,
                message: "Google Places API key is missing"
            });
        }

        const requestBody = {
            textQuery: query.trim(),
            pageSize: PAGE_SIZE
        };

        // Pass the token received from the previous page.
        if (pageToken) {
            requestBody.pageToken = pageToken;
        }

        // Optional location parameters.
        if (lat !== undefined && lng !== undefined) {
            const latitude = Number(lat);
            const longitude = Number(lng);

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid latitude or longitude"
                });
            }

            requestBody.locationBias = {
                circle: {
                    center: {
                        latitude,
                        longitude
                    },
                    radius: Number(radius) || 5000
                }
            };
        }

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
                        "places.googleMapsUri",
                        "nextPageToken"
                    ].join(",")
                },
                body: JSON.stringify(requestBody)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("Google Places API Error:", data);

            return res.status(response.status).json({
                success: false,
                message:
                    data.error?.message ||
                    "Failed to fetch places from Google"
            });
        }

        const places = (data.places || []).map((place) => ({
            placeId: place.id,
            name: place.displayName?.text || "Unknown Place",
            address: place.formattedAddress || "",
            location: place.location || null,
            types: place.types || [],
            googleMapsUrl: place.googleMapsUri || ""
        }));

        return res.status(200).json({
            success: true,
            count: places.length,
            places,
            pagination: {
                page: currentPage,
                pageSize: PAGE_SIZE,
                hasNextPage: Boolean(data.nextPageToken),
                hasPreviousPage: currentPage > 1,
                nextPageToken: data.nextPageToken || null
            }
        });

    } catch (error) {
        console.error("Search Places Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error while searching places"
        });
    }
};



module.exports = {
    searchPlaces,
};
