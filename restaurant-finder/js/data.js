/* ==========================================================================
   js/data.js
   Topic Coverage:
   - JavaScript Array of Objects
   - Clean JSON-style Object Literals
   - Primitive Data Types (String, Number, Boolean)
   - Nested Objects (location: { lat, lng, address })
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
    image: "https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-coral",
    sizeClass: "card-tall",
    description: "Zesty street tacos, house-made salsa, and vibrant mariachi beats. Perfect for late-night cravings!",
    location: {
      lat: 40.7128,
      lng: -74.0060,
      address: "124 Sunset Boulevard, Downtown"
    },
    tags: ["Tacos", "Spicy", "Outdoor Seating"]
  },
  {
    id: 2,
    name: "Matcha & Chill Cafe",
    cuisine: "Japanese Dessert & Tea",
    vibe: "chill",
    budget: 90,
    rating: 4.6,
    emoji: "🍵",
    image: "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-teal",
    sizeClass: "card-standard",
    description: "Soothing organic ceremonial matcha, fluffy soufflé pancakes, and lo-fi beats in a minimalist greenhouse.",
    location: {
      lat: 40.7180,
      lng: -74.0010,
      address: "45 Zen Garden Way, East Village"
    },
    tags: ["Matcha", "Pancakes", "Cozy Vibes"]
  },
  {
    id: 3,
    name: "Burger Royale & Brews",
    cuisine: "American Comfort",
    vibe: "party",
    budget: 250,
    rating: 4.7,
    emoji: "🍔",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-yellow",
    sizeClass: "card-wide",
    description: "Smash burgers layered with aged cheddar, truffle fries, and artisanal craft shakes served on neon trays.",
    location: {
      lat: 40.7230,
      lng: -73.9950,
      address: "88 Neon Highway, Soho"
    },
    tags: ["Smash Burgers", "Truffle Fries", "Craft Beer"]
  },
  {
    id: 4,
    name: "Trattoria Bella Notte",
    cuisine: "Italian",
    vibe: "romantic",
    budget: 450,
    rating: 4.9,
    emoji: "🍝",
    image: "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-purple",
    sizeClass: "card-standard",
    description: "Candle-lit tables, hand-rolled pasta, wood-fired sourdough pizzas, and rich vintage wines.",
    location: {
      lat: 40.7150,
      lng: -73.9980,
      address: "12 Little Italy Lane, Historic Center"
    },
    tags: ["Handmade Pasta", "Wine Bar", "Candlelight"]
  },
  {
    id: 5,
    name: "Golden Wok Noodle Lab",
    cuisine: "Chinese / Asian Street Food",
    vibe: "quick",
    budget: 120,
    rating: 4.5,
    emoji: "🍜",
    image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "Sizzling wok-tossed noodles, spicy Sichuan dumplings, and boba teas served piping hot in 5 minutes flat.",
    location: {
      lat: 40.7280,
      lng: -74.0080,
      address: "302 Chinatown Arcade, Market District"
    },
    tags: ["Ramen", "Dumplings", "Quick Bite"]
  },
  {
    id: 6,
    name: "The Velvet Steakhouse",
    cuisine: "Fine Dining Steakhouse",
    vibe: "fancy",
    budget: 850,
    rating: 4.9,
    emoji: "🥩",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-coral",
    sizeClass: "card-wide",
    description: "Dry-aged Wagyu cuts, seafood towers, white tablecloth elegance, and custom mixology.",
    location: {
      lat: 40.7090,
      lng: -74.0120,
      address: "1 Financial Plaza, Wall Street"
    },
    tags: ["Wagyu", "Cocktails", "Luxury"]
  },
  {
    id: 7,
    name: "Curry Blossom Express",
    cuisine: "Indian Street Food",
    vibe: "spicy",
    budget: 180,
    rating: 4.6,
    emoji: "🍛",
    image: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-yellow",
    sizeClass: "card-standard",
    description: "Aromatic chicken tikka masala, garlic butter naan, and crispy pani puri exploding with flavor.",
    location: {
      lat: 40.7210,
      lng: -73.9890,
      address: "77 Spice Market Row, Midtown"
    },
    tags: ["Curry", "Biryani", "Flavor Bomb"]
  },
  {
    id: 8,
    name: "Oceanic Sushi & Raw Bar",
    cuisine: "Japanese Sushi",
    vibe: "fancy",
    budget: 600,
    rating: 4.8,
    emoji: "🍣",
    image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-teal",
    sizeClass: "card-tall",
    description: "Omakase tasting menus, fresh salmon sashimi, dragon rolls, and premium chilled sake.",
    location: {
      lat: 40.7260,
      lng: -74.0040,
      address: "500 Marina View Pier, Waterfront"
    },
    tags: ["Omakase", "Sashimi", "Sake Bar"]
  },
  {
    id: 9,
    name: "Slice Oasis Pizza",
    cuisine: "NYC Pizza",
    vibe: "quick",
    budget: 60,
    rating: 4.4,
    emoji: "🍕",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "Gigantic crispy thin-crust slices, spicy pepperoni cups, and garlic knots dripping in herb butter.",
    location: {
      lat: 40.7195,
      lng: -74.0035,
      address: "99 Broadway Corner, Tribeca"
    },
    tags: ["By The Slice", "Late Night", "Garlic Knots"]
  },
  {
    id: 10,
    name: "Sunnyside Breakfast Club",
    cuisine: "Brunch & Bakery",
    vibe: "chill",
    budget: 140,
    rating: 4.7,
    emoji: "🥞",
    image: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=800&q=80",
    colorClass: "card-purple",
    sizeClass: "card-standard",
    description: "Avocado toast with poached eggs, berry-topped French toast stack, freshly squeezed mimosas.",
    location: {
      lat: 40.7165,
      lng: -74.0075,
      address: "15 Morning Light Way, Greenwich"
    },
    tags: ["Brunch", "Mimosas", "Pancakes"]
  }
];
