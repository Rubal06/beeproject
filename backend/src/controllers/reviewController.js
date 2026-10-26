const mongoose = require("mongoose");
const Restaurant = require("../models/Restaurant");

function sendError(response, status, code, message, details) {
  const error = { code: code, message: message };
  if (details) error.details = details;
  return response.status(status).json({ success: false, error: error });
}

async function getMyReview(request, response) {
  const restaurantId = request.params.id;
  if (!/^[a-f\d]{24}$/i.test(restaurantId) || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    return sendError(response, 400, "INVALID_RESTAURANT_ID", "Restaurant ID must be a valid MongoDB ObjectId");
  }

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return sendError(response, 404, "RESTAURANT_NOT_FOUND", "Restaurant not found");
  const userId = request.authUser._id.toString();
  const review = restaurant.reviews.find(function (item) {
    return item.userId && item.userId.toString() === userId;
  });
  const data = review ? { rating: review.rating, comment: review.comment } : null;
  return response.status(200).json({ success: true, data: data });
}

async function upsertMyReview(request, response) {
  const restaurantId = request.params.id;
  if (!/^[a-f\d]{24}$/i.test(restaurantId) || !mongoose.Types.ObjectId.isValid(restaurantId)) {
    return sendError(response, 400, "INVALID_RESTAURANT_ID", "Restaurant ID must be a valid MongoDB ObjectId");
  }

  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return sendError(response, 400, "VALIDATION_ERROR", "Request body must be a JSON object");
  }

  const errors = [];
  Object.keys(body).forEach(function (field) {
    if (field !== "rating" && field !== "comment") errors.push({ field: field, message: "Is not an allowed review field." });
  });
  if (typeof body.rating !== "number" || !Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
    errors.push({ field: "rating", message: "Must be an integer from 1 to 5." });
  }
  if (body.comment !== undefined && (typeof body.comment !== "string" || body.comment.trim().length > 500)) {
    errors.push({ field: "comment", message: "Must be a string no longer than 500 characters." });
  }
  if (errors.length > 0) return sendError(response, 400, "VALIDATION_ERROR", "Invalid review data", errors);

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return sendError(response, 404, "RESTAURANT_NOT_FOUND", "Restaurant not found");

  const userId = request.authUser._id;
  const review = {
    userId: userId,
    user: request.authUser.name,
    rating: body.rating,
    comment: body.comment === undefined ? "Rated this restaurant." : body.comment.trim()
  };
  const reviewIndex = restaurant.reviews.findIndex(function (existingReview) {
    return existingReview.userId && existingReview.userId.toString() === userId.toString();
  });

  if (reviewIndex === -1) restaurant.reviews.push(review);
  else restaurant.reviews[reviewIndex] = review;

  restaurant.rating = restaurant.reviews.reduce(function (total, item) {
    return total + item.rating;
  }, 0) / restaurant.reviews.length;

  await restaurant.save();
  return response.status(200).json({ success: true, data: restaurant });
}

module.exports = { getMyReview, upsertMyReview };