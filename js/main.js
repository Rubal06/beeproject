let currentUserState = null;
let activeVibeFilter = "all";
let activeBudgetFilter = 500;
let currentSearchQuery = "";
let currentSortMode = "rating";
let favoriteRestaurantIds = [];

function setStatus(elementId, message, isError) {
  const status = document.getElementById(elementId);
  if (!status) return;
  status.textContent = message || "";
  status.classList.toggle("hidden", !message);
  status.classList.toggle("error-msg", Boolean(isError));
  status.classList.toggle("visible", Boolean(isError && message));
}

function getSelectedVibe() {
  const selected = document.querySelector('input[name="vibe"]:checked');
  return selected ? selected.value : "all";
}

function applyRestaurantFilters() {
  let matches = filterRestaurants(activeVibeFilter, activeBudgetFilter, restaurantData);
  if (currentSearchQuery) {
    const query = currentSearchQuery.toLowerCase();
    matches = matches.filter(function (restaurant) {
      return [restaurant.name, restaurant.cuisine, restaurant.vibe, restaurant.description]
        .some(function (value) { return typeof value === "string" && value.toLowerCase().includes(query); });
    });
  }
  matches = sortRestaurants(matches, currentSortMode);
  const cardsFeed = document.getElementById("cards-feed");
  const emptyState = document.getElementById("results-empty-state");
  if (emptyState) emptyState.classList.add("hidden");
  if (cardsFeed) cardsFeed.classList.remove("hidden");
  renderCards(matches, handleCardClick, favoriteRestaurantIds);
}

async function loadFavorites() {
  if (!getAuthToken()) {
    favoriteRestaurantIds = [];
    return favoriteRestaurantIds;
  }
  const response = await apiRequest("/users/me/favorites");
  favoriteRestaurantIds = (response.data || []).map(function (restaurant) { return String(restaurant.id); });
  return favoriteRestaurantIds;
}

async function refreshRestaurantData() {
  try {
    await loadRestaurants();
    setStatus("restaurant-status", "", false);
    const exploreStatus = document.getElementById("explore-status");
    if (exploreStatus) exploreStatus.textContent = "";
    if (getAuthToken()) {
      try {
        await loadFavorites();
      } catch (error) {
        if (!(error.status === 401)) throw error;
      }
    }
    return restaurantData;
  } catch (error) {
    setStatus("restaurant-status", error.message || "Restaurants could not be loaded.", true);
    setStatus("explore-status", error.message || "Restaurants could not be loaded.", true);
    throw error;
  }
}

function initLoginPage() {
  const loginForm = document.getElementById("login-form");
  const resultsEmptyState = document.getElementById("results-empty-state");
  const cardsFeed = document.getElementById("cards-feed");

  if (loginForm) {
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const usernameInput = document.getElementById("username");
      const budgetInput = document.getElementById("budget-input");
      const rawUsername = usernameInput ? usernameInput.value.trim() : "Foodie";
      const rawBudget = budgetInput ? Number(budgetInput.value) : 200;
      const selectedVibe = getSelectedVibe();

      if (rawUsername.length < 2) {
        showAuthError("Name must contain at least 2 characters.", "error-message");
        return;
      }
      if (!Number.isFinite(rawBudget) || rawBudget < 10 || rawBudget > 5000) {
        showAuthError("Budget must be between ₹10 and ₹5,000 per meal.", "error-message");
        return;
      }
      hideAuthError("error-message");
      activeVibeFilter = selectedVibe;
      activeBudgetFilter = rawBudget;
      saveFiltersToSession(selectedVibe, rawBudget);
      sessionStorage.setItem("restaurant_finder_preferences", JSON.stringify({ name: rawUsername, vibe: selectedVibe, budget: rawBudget }));

      if (!restaurantData.length) {
        setStatus("restaurant-status", "Restaurants are not available yet. Check that the backend is running.", true);
        return;
      }
      if (resultsEmptyState) resultsEmptyState.classList.add("hidden");
      if (cardsFeed) cardsFeed.classList.remove("hidden");
      applyRestaurantFilters();
      const resultsSection = document.getElementById("results-section");
      if (resultsSection) resultsSection.scrollIntoView({ behavior: "smooth" });
    });
  }

  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalOverlay = document.getElementById("detail-modal");
  if (closeModalBtn && modalOverlay) {
    closeModalBtn.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", function (event) {
      if (event.target === modalOverlay) closeModal();
    });
  }

  const closeAuthModalBtn = document.getElementById("close-auth-modal-btn");
  const authModalOverlay = document.getElementById("auth-modal");
  const navLoginBtn = document.getElementById("nav-login-btn");
  if (closeAuthModalBtn && authModalOverlay) {
    closeAuthModalBtn.addEventListener("click", closeAuthModal);
    authModalOverlay.addEventListener("click", function (event) {
      if (event.target === authModalOverlay) closeAuthModal();
    });
  }
  if (navLoginBtn) {
    navLoginBtn.addEventListener("click", function (event) {
      event.preventDefault();
      if (getCurrentUser()) logoutCurrentUser();
      else openAuthModal("login");
    });
  }

  setupAuthForm();
  setupSearch();
  const favoritesDrawer = document.getElementById("favorites-drawer");
  const openFavorites = document.getElementById("open-fav-btn");
  const closeFavorites = document.getElementById("close-fav-btn");
  if (openFavorites && favoritesDrawer) {
    openFavorites.addEventListener("click", async function () {
      if (!getAuthToken()) {
        openAuthModal("login");
        return;
      }
      try {
        await loadFavorites();
        renderFavoritesDrawer(favoriteRestaurantIds, restaurantData);
        favoritesDrawer.classList.add("open");
        favoritesDrawer.setAttribute("aria-hidden", "false");
      } catch (error) {
        setStatus("restaurant-status", error.message, true);
      }
    });
  }
  if (closeFavorites && favoritesDrawer) {
    closeFavorites.addEventListener("click", function () {
      favoritesDrawer.classList.remove("open");
      favoritesDrawer.setAttribute("aria-hidden", "true");
    });
  }
  syncAuthUI();
  refreshRestaurantData().then(function () {
    if (getCurrentUser() && getCurrentUser().role === "owner") renderOwnerDashboard(getCurrentUser());
  }).catch(function () {});

  window.addEventListener("restaurant-auth-expired", function () {
    currentUserState = null;
    favoriteRestaurantIds = [];
    syncAuthUI();
    if (cardsFeedVisible()) applyRestaurantFilters();
    const drawer = document.getElementById("favorites-drawer");
    drawer?.classList.remove("open");
    drawer?.setAttribute("aria-hidden", "true");
    showAuthError("Your session expired. Sign in again to continue.", "auth-error-message");
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeModal();
      closeAuthModal();
      favoritesDrawer?.classList.remove("open");
      favoritesDrawer?.setAttribute("aria-hidden", "true");
    }
  });
}

function setupAuthForm() {
  const form = document.getElementById("auth-form");
  if (!form) return;
  const modeSelect = document.getElementById("auth-mode");
  const roleSelect = document.getElementById("auth-role");
  const nameInput = document.getElementById("auth-name");
  const nameGroup = document.getElementById("auth-name-group");
  const roleGroup = document.getElementById("auth-role-group");
  const ownerCodeGroup = document.getElementById("auth-owner-code-group");
  const ownerCodeInput = document.getElementById("auth-owner-code");
  const submitButton = document.getElementById("auth-submit-btn");

  function syncModeFields() {
    const isRegister = modeSelect.value === "register";
    if (nameGroup) nameGroup.classList.toggle("hidden", !isRegister);
    if (roleGroup) roleGroup.classList.toggle("hidden", !isRegister);
    if (nameInput) nameInput.required = isRegister;
    const isOwnerRegistration = isRegister && roleSelect.value === "owner";
    if (ownerCodeGroup) ownerCodeGroup.classList.toggle("hidden", !isOwnerRegistration);
    if (ownerCodeInput) ownerCodeInput.required = false;
    if (submitButton) submitButton.textContent = isRegister ? "Create Account" : "Sign In";
  }

  modeSelect.addEventListener("change", syncModeFields);
  roleSelect.addEventListener("change", syncModeFields);
  syncModeFields();

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    hideAuthError("auth-error-message");
    const isRegister = modeSelect.value === "register";
    const name = nameInput.value.trim();
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const role = roleSelect.value;
    const ownerCode = ownerCodeInput ? ownerCodeInput.value : "";
    submitButton.disabled = true;
    submitButton.textContent = isRegister ? "Creating account..." : "Signing in...";

    try {
      await authenticateOrRegisterUser(name, email, password, role, modeSelect.value, ownerCode);
      closeAuthModal();
      form.reset();
      syncModeFields();
      currentUserState = getCurrentUser();
      await loadFavorites();
      syncAuthUI();
      if (currentUserState && currentUserState.role === "owner") {
        await renderOwnerDashboard(currentUserState);
        document.getElementById("owner-dashboard-section")?.scrollIntoView({ behavior: "smooth" });
      }
      if (cardsFeedVisible()) applyRestaurantFilters();
    } catch (error) {
      showAuthError(error.message, "auth-error-message");
    } finally {
      submitButton.disabled = false;
      syncModeFields();
    }
  });
}

function cardsFeedVisible() {
  const cardsFeed = document.getElementById("cards-feed");
  return Boolean(cardsFeed && !cardsFeed.classList.contains("hidden"));
}

function setupSearch() {
  const searchInput = document.getElementById("search-input");
  const searchDropdown = document.getElementById("search-dropdown");
  if (!searchInput || !searchDropdown) return;

  searchInput.addEventListener("input", function () {
    const query = searchInput.value.trim().toLowerCase();
    currentSearchQuery = query;
    if (cardsFeedVisible()) applyRestaurantFilters();
    searchDropdown.replaceChildren();
    if (!query) {
      searchDropdown.classList.remove("active");
      return;
    }

    const matches = restaurantData.filter(function (restaurant) {
      const searchable = [restaurant.name, restaurant.cuisine, restaurant.vibe, restaurant.description]
        .concat(restaurant.tags || [], (restaurant.menu || []).map(function (item) { return item.name; }));
      return searchable.some(function (value) { return typeof value === "string" && value.toLowerCase().includes(query); });
    }).slice(0, 8);

    if (matches.length === 0) {
      const emptyResult = document.createElement("div");
      emptyResult.className = "search-no-results";
      emptyResult.textContent = restaurantData.length ? "No restaurants found." : "Restaurant search is unavailable.";
      searchDropdown.appendChild(emptyResult);
    } else {
      matches.forEach(function (restaurant) {
        const result = document.createElement("button");
        result.type = "button";
        result.className = "search-result";
        const emoji = document.createElement("span");
        emoji.className = "search-result-emoji";
        emoji.textContent = restaurant.emoji || "🍽️";
        const info = document.createElement("span");
        info.className = "search-result-info";
        const name = document.createElement("span");
        name.className = "search-result-name";
        name.textContent = restaurant.name;
        const cuisine = document.createElement("span");
        cuisine.className = "search-result-cuisine";
        cuisine.textContent = restaurant.cuisine;
        info.append(name, cuisine);
        result.append(emoji, info);
        result.addEventListener("click", function () {
          window.location.href = `explore-restaurants.html?id=${encodeURIComponent(restaurant.id)}`;
        });
        searchDropdown.appendChild(result);
      });
    }
    searchDropdown.classList.add("active");
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".nav-search")) searchDropdown.classList.remove("active");
  });
}

function handleCardClick(restaurant) {
  renderRestaurantDetailModal(restaurant);
}

function closeModal() {
  document.getElementById("detail-modal")?.classList.remove("active");
}

function openAuthModal(mode) {
  const authModal = document.getElementById("auth-modal");
  hideAuthError("auth-error-message");
  const modeSelect = document.getElementById("auth-mode");
  if (modeSelect) {
    modeSelect.value = mode || "login";
    modeSelect.dispatchEvent(new Event("change"));
  }
  if (authModal) authModal.classList.add("active");
}

function closeAuthModal() {
  document.getElementById("auth-modal")?.classList.remove("active");
}

function syncAuthUI() {
  currentUserState = getCurrentUser();
  const navLoginBtn = document.getElementById("nav-login-btn");
  const ownerSection = document.getElementById("owner-dashboard-section");
  if (currentUserState) {
    if (navLoginBtn) {
      navLoginBtn.textContent = `Logout (${currentUserState.name})`;
      navLoginBtn.title = `Logged in as ${currentUserState.email}. Click to log out.`;
    }
    if (currentUserState.role === "owner") {
      ownerSection?.classList.remove("hidden");
      renderOwnerDashboard(currentUserState).catch(function () {});
    } else {
      ownerSection?.classList.add("hidden");
    }
  } else {
    if (navLoginBtn) {
      navLoginBtn.textContent = "Login";
      navLoginBtn.title = "Sign in or create an account";
    }
    ownerSection?.classList.add("hidden");
  }
}

async function renderOwnerDashboard(ownerUser) {
  const container = document.getElementById("owner-restaurants-container");
  const welcomeText = document.getElementById("owner-welcome-text");
  if (!container || !ownerUser || ownerUser.role !== "owner") return;
  if (welcomeText) welcomeText.textContent = `Managing restaurants for ${ownerUser.name}`;
  container.textContent = "Loading your restaurants...";

  try {
    const response = await apiRequest("/restaurants/mine");
    const restaurants = response.data || [];
    container.replaceChildren();
    if (restaurants.length === 0) {
      const empty = document.createElement("p");
      empty.className = "owner-empty-state";
      empty.textContent = "No restaurants are currently linked to this owner account.";
      container.appendChild(empty);
      return;
    }

    restaurants.forEach(function (restaurant) {
      const id = String(restaurant.id);
      const dishes = restaurant.dishes || restaurant.menu || [];
      const card = document.createElement("article");
      const imageUrl = typeof resolveRestaurantImageUrl === "function"
        ? resolveRestaurantImageUrl(restaurant.image)
        : (restaurant.image || "");
      const safePreviewUrl = String(imageUrl).replace(/[\\'"()\n\r]/g, "");
      card.className = "owner-restaurant-card";
      card.dataset.restaurantId = id;
      card.innerHTML = `
        <div class="owner-card-header">
          <div class="owner-rest-meta">
            <div class="owner-rest-emoji">${escapeHtml(restaurant.emoji || "🍽️")}</div>
            <div><h3 class="owner-rest-name">${escapeHtml(restaurant.name)}</h3>
              <p class="owner-rest-sub">${escapeHtml(restaurant.cuisine)} · ${escapeHtml(restaurant.vibe)} · ${escapeHtml(restaurant.location?.address || "")}</p></div>
          </div>
          <div class="owner-rating-box"><div class="owner-rating-score">⭐ ${Number(restaurant.rating).toFixed(1)} / 5</div>
            <div class="owner-rating-count">${(restaurant.reviews || []).length} customer reviews</div></div>
        </div>
        <div class="owner-card-body">
          <div class="owner-panel">
            <h4 class="owner-panel-title">Edit Restaurant Info</h4>
            <form class="owner-edit-form" data-id="${escapeHtml(id)}">
              <div class="form-group"><label class="form-label" for="owner-desc-${escapeHtml(id)}">Description</label>
                <textarea id="owner-desc-${escapeHtml(id)}" class="form-input owner-textarea" rows="3" required>${escapeHtml(restaurant.description || "")}</textarea></div>
              <div class="form-group"><label class="form-label" for="owner-budget-${escapeHtml(id)}">Average Budget per Meal (₹)</label>
                <input id="owner-budget-${escapeHtml(id)}" class="form-input" type="number" min="0" max="5000" value="${Number(restaurant.budget)}" required></div>
              <button type="submit" class="btn btn-secondary">Save Changes</button>
              <p class="owner-status-toast hidden" data-owner-status role="status"></p>
            </form>
            <form class="owner-image-form" data-id="${escapeHtml(id)}">
              <h4 class="owner-panel-title">Restaurant Image</h4>
              <p class="owner-panel-desc">JPEG, PNG, WEBP, or GIF. Maximum 5 MB.</p>
              ${safePreviewUrl
                ? `<div class="owner-image-preview" style="background-image: url('${safePreviewUrl}')"></div>`
                : `<div class="owner-image-preview owner-image-preview-empty">${escapeHtml(restaurant.emoji || "🍽️")}</div>`}
              <div class="form-group">
                <label class="form-label" for="owner-image-${escapeHtml(id)}">Choose image</label>
                <input id="owner-image-${escapeHtml(id)}" class="form-input owner-image-input" type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg">
              </div>
              <button type="submit" class="btn btn-secondary">Upload Image</button>
            </form>
          </div>
          <div class="owner-panel">
            <h4 class="owner-panel-title">Dishes &amp; Menu Management</h4>
            <form class="owner-add-dish-form" data-id="${escapeHtml(id)}">
              <div class="owner-add-dish-row">
                <div><input class="form-input owner-dish-name-input" placeholder="Dish name" required></div>
                <div><input class="form-input owner-dish-price-input" type="number" min="0" placeholder="Price (₹)" required></div>
                <button type="submit" class="btn btn-primary btn-sm owner-add-btn">Add Dish</button>
              </div>
            </form>
            <div class="owner-dishes-wrapper"><h5 class="owner-dishes-title">Active Dishes (${dishes.length}):</h5>
              <ul class="owner-dishes-list">${dishes.map(function (dish) {
                return `<li class="owner-dish-item"><span class="owner-dish-name">${escapeHtml(dish.name)}</span><span class="owner-dish-price">₹${Number(dish.price)}</span></li>`;
              }).join("")}</ul></div>
          </div>
        </div>`;

      card.querySelector(".owner-edit-form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector("button[type=submit]");
        button.disabled = true;
        try {
          await apiRequest(`/restaurants/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({
              description: form.querySelector("textarea").value.trim(),
              budget: Number(form.querySelector("input[type=number]").value)
            })
          });
          await refreshRestaurantData();
          await renderOwnerDashboard(getCurrentUser());
          setStatusForOwner(id, "Restaurant information saved.");
          if (cardsFeedVisible()) applyRestaurantFilters();
        } catch (error) {
          showOwnerError(error.message);
        } finally {
          button.disabled = false;
        }
      });

      const imageForm = card.querySelector(".owner-image-form");
      if (imageForm) {
        const fileInput = imageForm.querySelector(".owner-image-input");
        const preview = imageForm.querySelector(".owner-image-preview");
        if (fileInput && preview) {
          fileInput.addEventListener("change", function () {
            const file = fileInput.files && fileInput.files[0];
            if (!file || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return;
            preview.style.backgroundImage = `url('${URL.createObjectURL(file)}')`;
            preview.textContent = "";
            preview.classList.remove("owner-image-preview-empty");
          });
        }
        imageForm.addEventListener("submit", async function (event) {
          event.preventDefault();
          const file = fileInput && fileInput.files && fileInput.files[0];
          if (!file) {
            showOwnerError("Please select an image to upload.");
            return;
          }
          const button = imageForm.querySelector("button[type=submit]");
          if (button) button.disabled = true;
          try {
            const formData = new FormData();
            formData.append("image", file);
            await apiRequest(`/restaurants/${encodeURIComponent(id)}/image`, {
              method: "POST",
              body: formData
            });
            await refreshRestaurantData();
            await renderOwnerDashboard(getCurrentUser());
            setStatusForOwner(id, "Restaurant image uploaded.");
            if (typeof cardsFeedVisible === "function" && cardsFeedVisible()) applyRestaurantFilters();
          } catch (error) {
            showOwnerError(error.message);
          } finally {
            if (button) button.disabled = false;
          }
        });
      }

      card.querySelector(".owner-add-dish-form").addEventListener("submit", async function (event) {
        event.preventDefault();
        const form = event.currentTarget;
        const button = form.querySelector("button[type=submit]");
        const name = form.querySelector(".owner-dish-name-input").value.trim();
        const price = Number(form.querySelector(".owner-dish-price-input").value);
        const existing = restaurantData.find(function (item) { return String(item.id) === id; }) || restaurant;
        const dish = { name: name, price: price };
        button.disabled = true;
        try {
          await apiRequest(`/restaurants/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({
              dishes: [...(existing.dishes || existing.menu || []), dish],
              menu: [...(existing.menu || existing.dishes || []), dish]
            })
          });
          await refreshRestaurantData();
          await renderOwnerDashboard(getCurrentUser());
          setStatusForOwner(id, "Dish added to the menu.");
          if (cardsFeedVisible()) applyRestaurantFilters();
        } catch (error) {
          showOwnerError(error.message);
        } finally {
          button.disabled = false;
        }
      });
      container.appendChild(card);
    });
  } catch (error) {
    container.textContent = error.message || "Your restaurants could not be loaded.";
  }
}

function setStatusForOwner(id, message) {
  const card = document.querySelector(`.owner-restaurant-card[data-restaurant-id="${CSS.escape(String(id))}"]`);
  const status = card && card.querySelector("[data-owner-status]");
  if (status) {
    status.textContent = message;
    status.classList.remove("hidden");
  }
}

function showOwnerError(message) {
  const container = document.getElementById("owner-restaurants-container");
  if (!container) return;
  let status = container.querySelector("[data-owner-error]");
  if (!status) {
    status = document.createElement("p");
    status.dataset.ownerError = "true";
    status.className = "error-msg visible";
    container.prepend(status);
  }
  status.textContent = message;
}

window.addEventListener("DOMContentLoaded", function () {
  initLoginPage();
});
