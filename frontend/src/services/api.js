import axios from "axios";

export const TOKEN_KEY = "restaurant_vibe_picker_token";
export const USER_KEY = "restaurant_vibe_picker_user";

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  // Add the current session token to protected API requests.
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(USER_KEY);
      window.dispatchEvent(new CustomEvent("restaurant-auth-expired"));
    }
    return Promise.reject(error);
  }
);

export function getApiError(error) {
  return error.response?.data?.error?.message || error.message || "The request could not be completed.";
}

export function resolveImageUrl(image) {
  if (!image) return "";
  if (/^https?:\/\//i.test(image) || image.startsWith("data:")) return image;
  return image.startsWith("/") ? image : `/${image}`;
}

export default api;
