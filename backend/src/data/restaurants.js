const restaurants = [
  {
    id: 1,
    name: "Sample Garden Kitchen",
    cuisine: "Modern Indian",
    vibe: "chill",
    budget: 550,
    rating: 4.6,
    emoji: "🥗",
    ownerEmail: "owner@example.test",
    image: "",
    colorClass: "card-green",
    sizeClass: "card-standard",
    description: "A sample neighborhood kitchen serving seasonal vegetarian plates.",
    location: {
      lat: 40.718,
      lng: -74.001,
      address: "18 Garden Street, Downtown"
    },
    tags: ["Vegetarian", "Seasonal", "Outdoor Seating"],
    dishes: [
      { name: "Garden Thali", price: 420 },
      { name: "Paneer Tikka Wrap", price: 280 }
    ],
    menu: [
      { name: "Garden Thali", price: 420 },
      { name: "Paneer Tikka Wrap", price: 280 }
    ],
    reviews: [
      { user: "Avery", rating: 5, comment: "Fresh ingredients and a relaxed atmosphere." },
      { user: "Jordan", rating: 4, comment: "Good portions and friendly service." }
    ]
  },
  {
    id: 2,
    name: "Sample Ember Noodles",
    cuisine: "Chinese",
    vibe: "spicy",
    budget: 400,
    rating: 4.3,
    emoji: "🍜",
    ownerEmail: "noodles@example.test",
    image: "",
    colorClass: "card-coral",
    sizeClass: "card-standard",
    description: "A casual noodle shop with wok-fired dishes and adjustable spice levels.",
    location: {
      lat: 40.721,
      lng: -73.998,
      address: "52 Market Lane, Downtown"
    },
    tags: ["Noodles", "Quick Bite", "Spicy"],
    dishes: [
      { name: "Chili Garlic Noodles", price: 320 },
      { name: "Vegetable Dumplings", price: 240 }
    ],
    menu: [
      { name: "Chili Garlic Noodles", price: 320 },
      { name: "Vegetable Dumplings", price: 240 }
    ],
    reviews: [
      { user: "Morgan", rating: 4, comment: "Fast service and satisfying noodles." }
    ]
  }
];

module.exports = restaurants;