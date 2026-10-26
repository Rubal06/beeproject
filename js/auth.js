function validateUserBudget(rawBudgetInput) {
  const budgetNumber = Number(rawBudgetInput);
  if (!Number.isFinite(budgetNumber)) return 100;
  return Math.min(5000, Math.max(10, budgetNumber));
}

function getCurrentUser() {
  return getStoredUser();
}

function setCurrentUser(user) {
  if (!user) {
    clearAuthSession();
    return;
  }
  const token = getAuthToken();
  if (token) setAuthSession({ user: user, token: token });
}

function logoutCurrentUser() {
  clearAuthSession();
  if (typeof favoriteRestaurantIds !== "undefined") favoriteRestaurantIds = [];
  const drawer = document.getElementById("favorites-drawer");
  if (drawer) {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  }
  if (typeof syncAuthUI === "function") syncAuthUI();
  if (typeof applyRestaurantFilters === "function" && typeof cardsFeedVisible === "function" && cardsFeedVisible()) {
    applyRestaurantFilters();
  }
}

async function authenticateOrRegisterUser(name, email, password, role, mode, ownerRegistrationCode) {
  const isLogin = mode === "login";
  const body = isLogin
    ? { email: email, password: password }
    : {
      name: name,
      email: email,
      password: password,
      role: role || "customer",
      ...(role === "owner" ? { ownerRegistrationCode: ownerRegistrationCode } : {})
    };
  const response = await apiRequest(isLogin ? "/auth/login" : "/auth/register", {
    method: "POST",
    body: JSON.stringify(body)
  });

  if (!response || response.success !== true || !response.data) {
    throw new ApiError("The authentication service returned an invalid response.", 502, "INVALID_AUTH_RESPONSE");
  }
  setAuthSession({ token: response.data.token, user: response.data.user });
  return response.data.user;
}

function showAuthError(message, elementId) {
  const errorDiv = document.getElementById(elementId || "error-message");
  if (!errorDiv) return;
  errorDiv.textContent = message || "The request could not be completed.";
  errorDiv.classList.add("visible");
}

function hideAuthError(elementId) {
  const errorDiv = document.getElementById(elementId || "error-message");
  if (!errorDiv) return;
  errorDiv.classList.remove("visible");
  errorDiv.textContent = "";
}
