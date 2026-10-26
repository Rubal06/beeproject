const mongoose = require("mongoose");

const { Schema } = mongoose;

const locationSchema = new Schema({
  lat: { type: Number, min: -90, max: 90, default: 0 },
  lng: { type: Number, min: -180, max: 180, default: 0 },
  address: { type: String, default: "" }
}, { _id: false });

const dishSchema = new Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 }
}, { _id: false });

const reviewSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User" },
  user: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true, trim: true }
}, { _id: false });

const restaurantSchema = new Schema({
  legacyId: { type: Number, min: 1, index: true },
  legacyKey: { type: String, unique: true, sparse: true, select: false },
  name: { type: String, required: true, trim: true, minlength: 1 },
  cuisine: { type: String, required: true, trim: true, minlength: 1 },
  vibe: { type: String, required: true, trim: true, minlength: 1 },
  budget: { type: Number, required: true, min: 0 },
  rating: { type: Number, required: true, min: 0, max: 5 },
  emoji: { type: String, default: "🍽️" },
  ownerEmail: { type: String, default: "" },
  ownerId: { type: Schema.Types.ObjectId, ref: "User", index: true },
  image: { type: String, default: "" },
  colorClass: { type: String, default: "card-teal" },
  sizeClass: { type: String, default: "card-standard" },
  description: { type: String, default: "" },
  location: { type: locationSchema, default: function () { return {}; } },
  tags: { type: [String], default: [] },
  dishes: { type: [dishSchema], default: [] },
  menu: { type: [dishSchema], default: [] },
  reviews: { type: [reviewSchema], default: [] }
}, {
  strict: "throw",
  toJSON: {
    virtuals: false,
    transform: function (document, result) {
      result.id = result._id.toString();
      delete result._id;
      delete result.__v;
      delete result.ownerId;
      delete result.legacyId;
      delete result.legacyKey;
      if (result.reviews) result.reviews.forEach(function (review) { delete review.userId; });
      return result;
    }
  }
});

module.exports = mongoose.models.Restaurant || mongoose.model("Restaurant", restaurantSchema);