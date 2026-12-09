import api from "./api";

export async function getRestaurants(params = {}) {
  const response = await api.get("/restaurants", { params });
  return response.data.data;
}

export async function getRestaurant(id) {
  const response = await api.get(`/restaurants/${encodeURIComponent(id)}`);
  return response.data.data;
}

export async function getOwnedRestaurants() {
  const response = await api.get("/restaurants/mine");
  return response.data.data;
}

export async function createRestaurant(data) {
  const response = await api.post("/restaurants", data);
  return response.data.data;
}

export async function updateRestaurant(id, data) {
  const response = await api.patch(`/restaurants/${encodeURIComponent(id)}`, data);
  return response.data.data;
}

export async function uploadRestaurantImage(id, file) {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post(`/restaurants/${encodeURIComponent(id)}/image`, formData);
  return response.data.data;
}
