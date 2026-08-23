/* ==========================================================================
   js/data.js
   Topic Coverage:
   - JavaScript Array of Objects
   - Clean JSON-style Object Literals
   - Primitive Data Types (String, Number, Boolean)
   - Nested Objects (location: { lat, lng, address })
   - Arrays of Objects for Menu & Reviews
   - Dual-Role User Data Model (Customers & Restaurant Owners)
   ========================================================================== */

const restaurantData = [
  {
    id: 1,
    name: "Taco Loco Fiesta",
    cuisine: "Mexican",
    vibe: "spicy",
    budget: 150,
    rating: 4.8,
    emoji: "🌮",
    ownerEmail: "marco@tacofiesta.com",
    image: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-coral",
    sizeClass: "card-tall",
    description: "Zesty street tacos, house-made salsa, and vibrant mariachi beats. Perfect for late-night cravings!",
    location: {
      lat: 40.7128,
      lng: -74.0060,
      address: "124 Sunset Boulevard, Downtown"
    },
    tags: ["Tacos", "Spicy", "Outdoor Seating"],
    /* Restaurant Details — dishes / menu & reviews */
    dishes: [
      { name: "Carnitas Street Tacos (3)", price: 14 },
      { name: "Spicy Al Pastor Bowl", price: 16 },
      { name: "Loaded Nachos Supreme", price: 18 },
      { name: "Fresh Guacamole & Chips", price: 10 },
      { name: "Horchata", price: 5 }
    ],
    menu: [
      { name: "Carnitas Street Tacos (3)", price: 14 },
      { name: "Spicy Al Pastor Bowl", price: 16 },
      { name: "Loaded Nachos Supreme", price: 18 },
      { name: "Fresh Guacamole & Chips", price: 10 },
      { name: "Horchata", price: 5 }
    ],
    reviews: [
      { user: "Marco", rating: 5, comment: "Best tacos in town! The salsa verde is absolutely fire." },
      { user: "Priya", rating: 4, comment: "Great vibe and generous portions. A bit loud on weekends though." },
      { user: "Jake", rating: 5, comment: "Late-night spot that never disappoints. Al pastor is a must-try!" }
    ]
  },
  {
    id: 2,
    name: "Matcha & Chill Cafe",
    cuisine: "Japanese Dessert & Tea",
    vibe: "chill",
    budget: 90,
    rating: 4.6,
    emoji: "🍵",
    ownerEmail: "yuki@matchachill.com",
    image: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-teal",
    sizeClass: "card-standard",
    description: "Soothing organic ceremonial matcha, fluffy soufflé pancakes, and lo-fi beats in a minimalist greenhouse.",
    location: {
      lat: 40.7180,
      lng: -74.0010,
      address: "45 Zen Garden Way, East Village"
    },
    tags: ["Matcha", "Pancakes", "Cozy Vibes"],
    dishes: [
      { name: "Ceremonial Matcha Latte", price: 8 },
      { name: "Soufflé Pancake Stack", price: 14 },
      { name: "Strawberry Mochi Parfait", price: 12 },
      { name: "Hojicha Cold Brew", price: 7 },
      { name: "Matcha Tiramisu", price: 10 }
    ],
    menu: [
      { name: "Ceremonial Matcha Latte", price: 8 },
      { name: "Soufflé Pancake Stack", price: 14 },
      { name: "Strawberry Mochi Parfait", price: 12 },
      { name: "Hojicha Cold Brew", price: 7 },
      { name: "Matcha Tiramisu", price: 10 }
    ],
    reviews: [
      { user: "Ananya", rating: 5, comment: "So peaceful and the matcha is top-tier quality." },
      { user: "Chris", rating: 4, comment: "Perfect study spot. Pancakes are fluffy heaven." },
      { user: "Yuki", rating: 5, comment: "Authentic Japanese desserts — reminds me of home." }
    ]
  },
  {
    id: 3,
    name: "Burger Royale & Brews",
    cuisine: "American Comfort",
    vibe: "party",
    budget: 250,
    rating: 4.7,
    emoji: "🍔",
    ownerEmail: "tyler@burgerroyale.com",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-yellow",
    sizeClass: "card-wide",
    description: "Smash burgers layered with aged cheddar, truffle fries, and artisanal craft shakes served on neon trays.",
    location: {
      lat: 40.7230,
      lng: -73.9950,
      address: "88 Neon Highway, Soho"
    },
    tags: ["Smash Burgers", "Truffle Fries", "Craft Beer"],
    dishes: [
      { name: "Double Smash Royale", price: 18 },
      { name: "Truffle Parmesan Fries", price: 12 },
      { name: "Buffalo Wings (8pc)", price: 14 },
      { name: "Craft IPA Pint", price: 8 },
      { name: "Neon Milkshake (Vanilla)", price: 9 }
    ],
    menu: [
      { name: "Double Smash Royale", price: 18 },
      { name: "Truffle Parmesan Fries", price: 12 },
      { name: "Buffalo Wings (8pc)", price: 14 },
      { name: "Craft IPA Pint", price: 8 },
      { name: "Neon Milkshake (Vanilla)", price: 9 }
    ],
    reviews: [
      { user: "Tyler", rating: 5, comment: "Game day perfection! Burgers are juicy and fries are insane." },
      { user: "Sam", rating: 4, comment: "Loud and fun — exactly what you want for a party vibe." },
      { user: "Rahul", rating: 5, comment: "The truffle fries alone are worth the visit. Great beer selection too." }
    ]
  },
  {
    id: 4,
    name: "Trattoria Bella Notte",
    cuisine: "Italian",
    vibe: "romantic",
    budget: 450,
    rating: 4.9,
    emoji: "🍝",
    ownerEmail: "bella@trattoria.com",
    image: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-purple",
    sizeClass: "card-standard",
    description: "Candle-lit tables, hand-rolled pasta, wood-fired sourdough pizzas, and rich vintage wines.",
    location: {
      lat: 40.7150,
      lng: -73.9980,
      address: "12 Little Italy Lane, Historic Center"
    },
    tags: ["Handmade Pasta", "Wine Bar", "Candlelight"],
    dishes: [
      { name: "Tagliatelle al Ragù", price: 28 },
      { name: "Margherita Wood-Fired Pizza", price: 22 },
      { name: "Tiramisu Classico", price: 12 },
      { name: "Burrata & Heirloom Tomato", price: 18 },
      { name: "House Chianti (Glass)", price: 14 }
    ],
    menu: [
      { name: "Tagliatelle al Ragù", price: 28 },
      { name: "Margherita Wood-Fired Pizza", price: 22 },
      { name: "Tiramisu Classico", price: 12 },
      { name: "Burrata & Heirloom Tomato", price: 18 },
      { name: "House Chianti (Glass)", price: 14 }
    ],
    reviews: [
      { user: "Elena", rating: 5, comment: "Romantic candlelit dinner — pasta was handmade perfection." },
      { user: "David", rating: 5, comment: "Best date night spot in the city. Wine list is excellent." },
      { user: "Meera", rating: 4, comment: "Beautiful ambience. Reservations recommended on weekends." }
    ]
  },
  {
    id: 5,
    name: "Golden Wok Noodle Lab",
    cuisine: "Chinese / Asian Street Food",
    vibe: "quick",
    budget: 120,
    rating: 4.5,
    emoji: "🍜",
    ownerEmail: "wei@goldenwok.com",
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "Sizzling wok-tossed noodles, spicy Sichuan dumplings, and boba teas served piping hot in 5 minutes flat.",
    location: {
      lat: 40.7280,
      lng: -74.0080,
      address: "302 Chinatown Arcade, Market District"
    },
    tags: ["Ramen", "Dumplings", "Quick Bite"],
    dishes: [
      { name: "Spicy Dan Dan Noodles", price: 13 },
      { name: "Pork & Chive Dumplings (8)", price: 10 },
      { name: "Wok-Fried Chow Mein", price: 12 },
      { name: "Classic Bubble Tea", price: 6 },
      { name: "Sichuan Hot & Sour Soup", price: 8 }
    ],
    menu: [
      { name: "Spicy Dan Dan Noodles", price: 13 },
      { name: "Pork & Chive Dumplings (8)", price: 10 },
      { name: "Wok-Fried Chow Mein", price: 12 },
      { name: "Classic Bubble Tea", price: 6 },
      { name: "Sichuan Hot & Sour Soup", price: 8 }
    ],
    reviews: [
      { user: "Wei", rating: 5, comment: "In and out in 5 minutes — noodles still piping hot and delicious!" },
      { user: "Alex", rating: 4, comment: "Great value for money. Dumplings are crispy and flavorful." },
      { user: "Sara", rating: 4, comment: "Quick lunch spot near the market. Dan dan noodles hit the spot." }
    ]
  },
  {
    id: 6,
    name: "The Velvet Steakhouse",
    cuisine: "Fine Dining Steakhouse",
    vibe: "fancy",
    budget: 850,
    rating: 4.9,
    emoji: "🥩",
    ownerEmail: "james@velvetsteak.com",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-coral",
    sizeClass: "card-wide",
    description: "Dry-aged Wagyu cuts, seafood towers, white tablecloth elegance, and custom mixology.",
    location: {
      lat: 40.7090,
      lng: -74.0120,
      address: "1 Financial Plaza, Wall Street"
    },
    tags: ["Wagyu", "Cocktails", "Luxury"],
    dishes: [
      { name: "Dry-Aged Ribeye (12oz)", price: 68 },
      { name: "Wagyu Tartare", price: 42 },
      { name: "Lobster Bisque", price: 24 },
      { name: "Truffle Mac & Cheese", price: 22 },
      { name: "Old Fashioned (Signature)", price: 18 }
    ],
    menu: [
      { name: "Dry-Aged Ribeye (12oz)", price: 68 },
      { name: "Wagyu Tartare", price: 42 },
      { name: "Lobster Bisque", price: 24 },
      { name: "Truffle Mac & Cheese", price: 22 },
      { name: "Old Fashioned (Signature)", price: 18 }
    ],
    reviews: [
      { user: "James", rating: 5, comment: "White-glove service and the Wagyu melts in your mouth." },
      { user: "Victoria", rating: 5, comment: "Splurge-worthy fine dining. Every course was impeccable." },
      { user: "Arjun", rating: 4, comment: "Pricey but unforgettable. Perfect for special occasions." }
    ]
  },
  {
    id: 7,
    name: "Curry Blossom Express",
    cuisine: "Indian Street Food",
    vibe: "spicy",
    budget: 180,
    rating: 4.6,
    emoji: "🍛",
    ownerEmail: "rahul@curryblossom.com",
    image: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-yellow",
    sizeClass: "card-standard",
    description: "Aromatic chicken tikka masala, garlic butter naan, and crispy pani puri exploding with flavor.",
    location: {
      lat: 40.7210,
      lng: -73.9890,
      address: "77 Spice Market Row, Midtown"
    },
    tags: ["Curry", "Biryani", "Flavor Bomb"],
    dishes: [
      { name: "Butter Chicken", price: 16 },
      { name: "Paneer Tikka", price: 14 },
      { name: "Garlic Naan", price: 4 },
      { name: "Chicken Biryani", price: 15 },
      { name: "Pani Puri (6pc)", price: 8 }
    ],
    menu: [
      { name: "Butter Chicken", price: 16 },
      { name: "Paneer Tikka", price: 14 },
      { name: "Garlic Naan", price: 4 },
      { name: "Chicken Biryani", price: 15 },
      { name: "Pani Puri (6pc)", price: 8 }
    ],
    reviews: [
      { user: "Rahul", rating: 5, comment: "Amazing food and great spice levels — feels like Delhi street food!" },
      { user: "Ananya", rating: 4, comment: "Good food and reasonable prices. Naan is always fresh." },
      { user: "Omar", rating: 5, comment: "Best butter chicken in the neighborhood. Pani puri is explosive!" }
    ]
  },
  {
    id: 8,
    name: "Oceanic Sushi & Raw Bar",
    cuisine: "Japanese Sushi",
    vibe: "fancy",
    budget: 600,
    rating: 4.8,
    emoji: "🍣",
    ownerEmail: "kenji@oceanicsushi.com",
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-teal",
    sizeClass: "card-tall",
    description: "Omakase tasting menus, fresh salmon sashimi, dragon rolls, and premium chilled sake.",
    location: {
      lat: 40.7260,
      lng: -74.0040,
      address: "500 Marina View Pier, Waterfront"
    },
    tags: ["Omakase", "Sashimi", "Sake Bar"],
    dishes: [
      { name: "Chef's Omakase (12pc)", price: 55 },
      { name: "Salmon Sashimi Trio", price: 22 },
      { name: "Dragon Roll", price: 18 },
      { name: "Miso Black Cod", price: 32 },
      { name: "Premium Sake Flight", price: 28 }
    ],
    menu: [
      { name: "Chef's Omakase (12pc)", price: 55 },
      { name: "Salmon Sashimi Trio", price: 22 },
      { name: "Dragon Roll", price: 18 },
      { name: "Miso Black Cod", price: 32 },
      { name: "Premium Sake Flight", price: 28 }
    ],
    reviews: [
      { user: "Kenji", rating: 5, comment: "Omakase experience rivals top Tokyo spots. Fish is incredibly fresh." },
      { user: "Lisa", rating: 5, comment: "Elegant waterfront setting. Dragon roll is a work of art." },
      { user: "Tom", rating: 4, comment: "Pricey but the sashimi quality speaks for itself." }
    ]
  },
  {
    id: 9,
    name: "Slice Oasis Pizza",
    cuisine: "NYC Pizza",
    vibe: "quick",
    budget: 60,
    rating: 4.4,
    emoji: "🍕",
    ownerEmail: "nick@sliceoasis.com",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "Gigantic crispy thin-crust slices, spicy pepperoni cups, and garlic knots dripping in herb butter.",
    location: {
      lat: 40.7195,
      lng: -74.0035,
      address: "99 Broadway Corner, Tribeca"
    },
    tags: ["By The Slice", "Late Night", "Garlic Knots"],
    dishes: [
      { name: "Pepperoni Slice", price: 5 },
      { name: "Margherita Whole Pie", price: 18 },
      { name: "Garlic Knots (6pc)", price: 6 },
      { name: "BBQ Chicken Slice", price: 6 },
      { name: "Soda (Can)", price: 2 }
    ],
    menu: [
      { name: "Pepperoni Slice", price: 5 },
      { name: "Margherita Whole Pie", price: 18 },
      { name: "Garlic Knots (6pc)", price: 6 },
      { name: "BBQ Chicken Slice", price: 6 },
      { name: "Soda (Can)", price: 2 }
    ],
    reviews: [
      { user: "Nick", rating: 4, comment: "Classic NYC slice — crispy, greasy, and perfect at 2 AM." },
      { user: "Jess", rating: 5, comment: "Garlic knots dripping in herb butter. Can't stop coming back!" },
      { user: "Dev", rating: 4, comment: "Quick, cheap, and hits the spot every time." }
    ]
  },
  {
    id: 10,
    name: "Sunnyside Breakfast Club",
    cuisine: "Brunch & Bakery",
    vibe: "chill",
    budget: 140,
    rating: 4.7,
    emoji: "🥞",
    ownerEmail: "emma@sunnyside.com",
    image: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-purple",
    sizeClass: "card-standard",
    description: "Avocado toast with poached eggs, berry-topped French toast stack, freshly squeezed mimosas.",
    location: {
      lat: 40.7165,
      lng: -74.0075,
      address: "15 Morning Light Way, Greenwich"
    },
    tags: ["Brunch", "Mimosas", "Pancakes"],
    dishes: [
      { name: "Avocado Toast & Poached Eggs", price: 14 },
      { name: "Berry French Toast Stack", price: 13 },
      { name: "Classic Eggs Benedict", price: 15 },
      { name: "Fresh Mimosa", price: 10 },
      { name: "Side of Maple Bacon", price: 6 }
    ],
    menu: [
      { name: "Avocado Toast & Poached Eggs", price: 14 },
      { name: "Berry French Toast Stack", price: 13 },
      { name: "Classic Eggs Benedict", price: 15 },
      { name: "Fresh Mimosa", price: 10 },
      { name: "Side of Maple Bacon", price: 6 }
    ],
    reviews: [
      { user: "Emma", rating: 5, comment: "Best brunch in Greenwich! Mimosas are dangerously good." },
      { user: "Ryan", rating: 4, comment: "Cozy Sunday morning vibes. French toast is a must-order." },
      { user: "Nina", rating: 5, comment: "Instagram-worthy plates and genuinely delicious food." }
    ]
  }
];

/* ==========================================================================
   Mock Users Data Model
   Dual-Role: "customer" vs "owner"
   NOTE: Plain text passwords are strictly for this mock/demo simulation.
   In a real application with a backend, passwords must be securely hashed.
   ========================================================================== */

const mockUsers = [
  {
    name: "Alex Customer",
    email: "alex@example.com",
    password: "password123",
    role: "customer"
  },
  {
    name: "Sarah Jenkins",
    email: "sarah@example.com",
    password: "password123",
    role: "customer"
  },
  {
    name: "Chef Marco",
    email: "marco@tacofiesta.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Yuki Tanaka",
    email: "yuki@matchachill.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Tyler Brooks",
    email: "tyler@burgerroyale.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Bella Notte",
    email: "bella@trattoria.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Wei Chen",
    email: "wei@goldenwok.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "James Sterling",
    email: "james@velvetsteak.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Rahul Sharma",
    email: "rahul@curryblossom.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Kenji Sato",
    email: "kenji@oceanicsushi.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Nick Romano",
    email: "nick@sliceoasis.com",
    password: "password123",
    role: "owner"
  },
  {
    name: "Emma Watson",
    email: "emma@sunnyside.com",
    password: "password123",
    role: "owner"
  }
];

/**
 * Retrieves the list of users from localStorage or initializes from mockUsers
 * @returns {Array}
 */
function getStoredUsers() {
  const stored = localStorage.getItem("restaurant_users");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return mockUsers;
    }
  }
  // Initialize storage with mock users
  localStorage.setItem("restaurant_users", JSON.stringify(mockUsers));
  return mockUsers;
}

/**
 * Persists the users array to localStorage
 * @param {Array} usersArray 
 */
function saveStoredUsers(usersArray) {
  localStorage.setItem("restaurant_users", JSON.stringify(usersArray));
}

/* ==========================================================================
   Restaurant Details Helpers
   Used by explore-restaurants.html to look up a restaurant by ID from the URL
   ========================================================================== */

/**
 * Finds a single restaurant object by its numeric ID
 * @param {number|string} id - restaurant id from URL query param
 * @returns {object|undefined}
 */
function getRestaurantById(id) {
  const numericId = Number(id);
  return restaurantData.find(function (restaurant) {
    return restaurant.id === numericId;
  });
}

