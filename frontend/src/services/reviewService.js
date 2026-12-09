import api from "./api";

export async function getMyReview(id) {
  const response = await api.get(`/restaurants/${encodeURIComponent(id)}/reviews/me`);
  return response.data.data;
}

export async function saveMyReview(id, rating, comment) {
  const response = await api.put(`/restaurants/${encodeURIComponent(id)}/reviews/me`, { rating, comment });
  return response.data.data;
}
