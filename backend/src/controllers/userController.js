const mongoose = require("mongoose");
const Restaurant = require("../models/Restaurant");
const User = require("../models/User");

function sendError(response, status, code, message) {
  return response.status(status).json({
    success: false,
    error: { code: code, message: message }
  });
}

function parseRestaurantId(value, response) {
  if (!/^[a-f\d]{24}$/i.test(value) || !mongoose.Types.ObjectId.isValid(value)) {
    sendError(response, 400, "INVALID_RESTAURANT_ID", "Restaurant ID must be a valid MongoDB ObjectId");
    return null;
  }
  return value;
}

async function listFavorites(request, response) {
  const user = await User.findById(request.authUser._id);
  await user.populate("favorites");
  return response.status(200).json({ success: true, data: user.favorites });
}

async function addFavorite(request, response) {
  const id = parseRestaurantId(request.params.restaurantId, response);
  if (!id) return undefined;
  const restaurantExists = await Restaurant.exists({ _id: id });
  if (!restaurantExists) return sendError(response, 404, "RESTAURANT_NOT_FOUND", "Restaurant not found");

  const user = await User.findById(request.authUser._id);
  user.favorites.addToSet(id);
  await user.save();
  await user.populate("favorites");
  return response.status(200).json({ success: true, data: user.favorites });
}

async function removeFavorite(request, response) {
  const id = parseRestaurantId(request.params.restaurantId, response);
  if (!id) return undefined;
  const user = await User.findById(request.authUser._id);
  user.favorites.pull(id);
  await user.save();
  await user.populate("favorites");
  return response.status(200).json({ success: true, data: user.favorites });
}

module.exports = { listFavorites, addFavorite, removeFavorite };