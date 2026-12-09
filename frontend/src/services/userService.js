import api from "./api";

export async function getFavorites() {
  const response = await api.get("/users/me/favorites");
  return response.data.data;
}

export async function addFavorite(id) {
  const response = await api.post(`/users/me/favorites/${encodeURIComponent(id)}`);
  return response.data.data;
}

export async function removeFavorite(id) {
  const response = await api.delete(`/users/me/favorites/${encodeURIComponent(id)}`);
  return response.data.data;
}
