const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["customer", "owner"], default: "customer", required: true },
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" }]
}, {
  timestamps: true,
  toJSON: {
    transform: function (document, result) {
      result.id = result._id.toString();
      delete result._id;
      delete result.__v;
      delete result.passwordHash;
      return result;
    }
  }
});

module.exports = mongoose.models.User || mongoose.model("User", userSchema);
