let restaurantData = [];

async function loadRestaurants() {
  try {
    const response = await apiRequest("/restaurants");
    if (!response || response.success !== true || !Array.isArray(response.data)) {
      throw new ApiError("The restaurant service returned an invalid response.", 502, "INVALID_RESTAURANT_RESPONSE");
    }
    restaurantData = response.data;
    return restaurantData;
  } catch (error) {
    restaurantData = [];
    throw error;
  }
}

function getRestaurantById(id) {
  return restaurantData.find(function (restaurant) {
    return String(restaurant.id) === String(id);
  }) || null;
}
