(function (window) {
  const configuredBaseUrl = window.RESTAURANT_VIBE_API_BASE_URL;
  const localApiBase = `${window.location.protocol === "file:" ? "http:" : window.location.protocol}//${window.location.hostname || "localhost"}:3001/api`;
  const API_BASE_URL = (configuredBaseUrl || localApiBase).replace(/\/+$/, "");
  const TOKEN_KEY = "restaurant_vibe_picker_token";
  const USER_KEY = "restaurant_vibe_picker_user";

  class ApiError extends Error {
    constructor(message, status, code, details) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.code = code;
      this.details = details;
    }
  }

  function readSessionValue(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function getAuthToken() {
    return readSessionValue(TOKEN_KEY);
  }

  function getStoredUser() {
    const stored = readSessionValue(USER_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch (error) {
      clearAuthSession();
      return null;
    }
  }

  function setAuthSession(data) {
    if (!data || typeof data.token !== "string" || !data.user) {
      throw new ApiError("The server returned an incomplete authentication response.", 500, "INVALID_AUTH_RESPONSE");
    }
    window.sessionStorage.setItem(TOKEN_KEY, data.token);
    window.sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }

  function clearAuthSession() {
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
      window.sessionStorage.removeItem(USER_KEY);
    } catch (error) {
      return;
    }
  }

  async function apiRequest(path, options) {
    const requestOptions = options || {};
    const headers = new Headers(requestOptions.headers || {});
    const FormDataCtor = window.FormData;
    const isFormData = Boolean(FormDataCtor) && requestOptions.body instanceof FormDataCtor;
    if (requestOptions.body !== undefined && !headers.has("Content-Type") && !isFormData) {
      headers.set("Content-Type", "application/json");
    }

    const token = getAuthToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    let response;
    try {
      response = await window.fetch(`${API_BASE_URL}${path}`, {
        ...requestOptions,
        headers: headers
      });
    } catch (error) {
      throw new ApiError("Could not reach the restaurant service. Check that the backend is running.", 0, "NETWORK_ERROR");
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch (error) {
      payload = null;
    }

    if (!response.ok) {
      if (response.status === 401 && token) {
        clearAuthSession();
        window.dispatchEvent(new CustomEvent("restaurant-auth-expired"));
      }
      const error = payload && payload.error;
      throw new ApiError(
        error && error.message ? error.message : "The request could not be completed.",
        response.status,
        error && error.code ? error.code : "REQUEST_FAILED",
        error && error.details ? error.details : null
      );
    }

    return payload;
  }

  function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function resolveRestaurantImageUrl(image) {
    if (typeof image !== "string") return "";
    const trimmed = image.trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) return trimmed;
    const origin = API_BASE_URL.replace(/\/api\/?$/, "");
    return trimmed.startsWith("/") ? `${origin}${trimmed}` : `${origin}/${trimmed}`;
  }

  window.RESTAURANT_API_BASE_URL = API_BASE_URL;
  window.resolveRestaurantImageUrl = resolveRestaurantImageUrl;
  window.ApiError = ApiError;
  window.apiRequest = apiRequest;
  window.getAuthToken = getAuthToken;
  window.getStoredUser = getStoredUser;
  window.setAuthSession = setAuthSession;
  window.clearAuthSession = clearAuthSession;
  window.escapeHtml = escapeHtml;
})(window);
