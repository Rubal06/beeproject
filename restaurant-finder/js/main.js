/* ==========================================================================
   js/main.js
   Topic Coverage:
   - Application Master Controller
   - Managing Overall App State with let & const
   - Event Listeners for Mouse, Keyboard, and Form Events (click, input, submit, keydown)
   - Event Object Usage (event.target, event.key, event.preventDefault())
   - Wiring Filters -> Rendering -> Leaflet Map
   - LocalStorage & SessionStorage Integration
   ========================================================================== */

// Global Application State (managed with let & const)
let currentUserState = null;
let currentFilteredList = [];
let activeVibeFilter = "all";
let activeBudgetFilter = 500;
let currentSearchQuery = "";
let currentSortMode = "rating";
let isMapViewActive = false;

/**
 * App Initialization Point
 * Runs on DOMContentLoaded
 */
document.addEventListener("DOMContentLoaded", function () {
  console.log("🚀 Restaurant Finder App Initializing...");

  // Check current page context
  const isLoginPage = document.getElementById("login-form") !== null;
  const isAppDashboard = document.getElementById("map") !== null;

  if (isLoginPage) {
    initLoginPage();
  } else if (isAppDashboard) {
    initDashboardPage();
  }
});

/**
 * Initialize Login / Landing Page Handlers
 */
function initLoginPage() {
  const loginForm = document.getElementById("login-form");
  const resultsEmptyState = document.getElementById("results-empty-state");
  const cardsFeed = document.getElementById("cards-feed");

  if (loginForm) {
    // Form Submit Event Listener with show/hide toggle for results section
    loginForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const usernameInput = document.getElementById("username");
      const budgetInput = document.getElementById("budget-input");
      const errorDiv = document.getElementById("error-message");
      const vibeRadio = document.querySelector('input[name="vibe"]:checked');

      const rawUsername = usernameInput ? usernameInput.value.trim() : "Foodie";
      const rawBudget = budgetInput ? Number(budgetInput.value) || 200 : 200;
      const selectedVibe = vibeRadio ? vibeRadio.value : "all";

      // Form validation
      if (rawUsername === "" || rawUsername.length < 2) {
        if (typeof showAuthError === "function") {
          showAuthError("Username must be at least 2 characters long!");
        }
        return;
      }

      if (rawBudget < 10 || rawBudget > 5000) {
        if (typeof showAuthError === "function") {
          showAuthError("Budget must be between $10 and $5,000 per meal!");
        }
        return;
      }

      // Reset error state
      if (errorDiv) {
        errorDiv.classList.remove("visible");
        errorDiv.textContent = "";
      }

      // Save user session to localStorage & sessionStorage
      const userSession = {
        username: rawUsername,
        budget: rawBudget,
        vibe: selectedVibe,
        isLoggedIn: true,
        favorites: []
      };
      localStorage.setItem("restaurant_finder_user", JSON.stringify(userSession));
      if (typeof saveFiltersToSession === "function") {
        saveFiltersToSession(selectedVibe, rawBudget);
      }

      // Front-page results section show/hide toggle & restaurant cards render
      if (typeof filterRestaurants === "function" && typeof renderCards === "function" && typeof restaurantData !== "undefined") {
        const matches = filterRestaurants(selectedVibe, rawBudget, restaurantData);

        // Hide empty-state message and reveal populated results grid
        if (resultsEmptyState) resultsEmptyState.classList.add("hidden");
        if (cardsFeed) {
          cardsFeed.classList.remove("hidden");
          renderCards(matches, handleCardClick, userSession.favorites || []);
        }

        // Smooth scroll to results
        const resultsSection = document.getElementById("results-section");
        if (resultsSection) {
          resultsSection.scrollIntoView({ behavior: "smooth" });
        }
      }
    });
  }

  // Attach modal close event listeners
  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalOverlay = document.getElementById("detail-modal");

  if (closeModalBtn && modalOverlay) {
    closeModalBtn.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", function (event) {
      if (event.target === modalOverlay) {
        closeModal();
      }
    });
  }

  // Keyboard Escape listener
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeModal();
    }
  });

  // Auto fill if session exists
  const existingUser = getCurrentUser();
  if (existingUser) {
    const usernameInput = document.getElementById("username");
    const budgetInput = document.getElementById("budget-input");
    if (usernameInput) usernameInput.value = existingUser.username || "";
    if (budgetInput) budgetInput.value = existingUser.budget || 200;
  }
}

/**
 * Initialize Main Dashboard Page Handlers
 */
function initDashboardPage() {
  // Check user session
  currentUserState = getCurrentUser();
  if (!currentUserState || !currentUserState.isLoggedIn) {
    // Redirect to login if not logged in
    window.location.href = "index.html";
    return;
  }

  // Restore filter state from sessionStorage if available
  const savedSessionFilters = getFiltersFromSession();
  if (savedSessionFilters) {
    activeVibeFilter = savedSessionFilters.vibe || currentUserState.vibe || "all";
    activeBudgetFilter = savedSessionFilters.budget || currentUserState.budget || 500;
  } else {
    activeVibeFilter = currentUserState.vibe || "all";
    activeBudgetFilter = currentUserState.budget || 500;
  }

  // Sync UI Filter Control Inputs
  syncFilterInputsUI();

  // Attach All Event Listeners (Mouse, Keyboard, Form Input)
  setupDashboardEventListeners();

  // Initial Leaflet Map Setup
  initLeafletMap();

  // Update App UI (Render Cards, Update Map, Render Favorites)
  updateAppUI();
}

/**
 * Sync UI controls (vibe select, budget slider) to current JS state
 */
function syncFilterInputsUI() {
  const usernameNav = document.getElementById("nav-username");
  const budgetNav = document.getElementById("nav-budget-badge");
  const vibeSelect = document.getElementById("vibe-filter");
  const budgetSlider = document.getElementById("budget-slider");
  const budgetText = document.getElementById("budget-value-text");

  if (usernameNav) usernameNav.textContent = currentUserState.username;
  if (budgetNav) budgetNav.textContent = `$${activeBudgetFilter}`;
  if (vibeSelect) vibeSelect.value = activeVibeFilter;
  if (budgetSlider) budgetSlider.value = activeBudgetFilter;
  if (budgetText) budgetText.textContent = `$${activeBudgetFilter}`;
}

/**
 * Setup All Dashboard Event Listeners
 * Demonstrates: Mouse, Keyboard, Input Events, and Event Object (event.target, event.key)
 */
function setupDashboardEventListeners() {
  // Event 1: Vibe Selector Dropdown (change event)
  const vibeSelect = document.getElementById("vibe-filter");
  if (vibeSelect) {
    vibeSelect.addEventListener("change", function (event) {
      activeVibeFilter = event.target.value;
      saveFiltersToSession(activeVibeFilter, activeBudgetFilter);
      updateAppUI();
    });
  }

  // Event 2: Budget Slider Input (input event - real time drag)
  const budgetSlider = document.getElementById("budget-slider");
  const budgetText = document.getElementById("budget-value-text");
  if (budgetSlider) {
    budgetSlider.addEventListener("input", function (event) {
      activeBudgetFilter = Number(event.target.value);
      if (budgetText) budgetText.textContent = `$${activeBudgetFilter}`;
      saveFiltersToSession(activeVibeFilter, activeBudgetFilter);
      updateAppUI();
    });
  }

  // Event 3: Search Text Input (input event)
  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", function (event) {
      currentSearchQuery = event.target.value.toLowerCase().trim();
      updateAppUI();
    });
  }

  // Event 4: Sort Selector (change event)
  const sortSelect = document.getElementById("sort-select");
  if (sortSelect) {
    sortSelect.addEventListener("change", function (event) {
      currentSortMode = event.target.value;
      updateAppUI();
    });
  }

  // Event 5: Load 5 Matches Button (click event)
  const loadFiveBtn = document.getElementById("load-five-btn");
  if (loadFiveBtn) {
    loadFiveBtn.addEventListener("click", function () {
      // Uses while loop helper function from filters.js
      const cappedFive = loadMatchesUntilLimit(restaurantData, activeVibeFilter, activeBudgetFilter, 5);
      currentFilteredList = cappedFive;
      renderCards(currentFilteredList, handleCardClick, currentUserState.favorites || []);
      plotRestaurantMapMarkers(currentFilteredList);
    });
  }

  // Event 6: View Toggle Buttons (Grid vs Map View)
  const gridViewBtn = document.getElementById("view-grid-btn");
  const mapViewBtn = document.getElementById("view-map-btn");
  const mapSection = document.getElementById("map-section");
  const cardsFeed = document.getElementById("cards-feed");

  if (gridViewBtn && mapViewBtn) {
    gridViewBtn.addEventListener("click", function () {
      gridViewBtn.classList.add("active");
      mapViewBtn.classList.remove("active");
      if (mapSection) mapSection.classList.remove("active");
      if (cardsFeed) cardsFeed.style.display = "grid";
      isMapViewActive = false;
    });

    mapViewBtn.addEventListener("click", function () {
      mapViewBtn.classList.add("active");
      gridViewBtn.classList.remove("active");
      if (mapSection) mapSection.classList.add("active");
      if (cardsFeed) cardsFeed.style.display = "none";
      isMapViewActive = true;
      // Invalidate Leaflet map size on display toggle
      if (leafletMapInstance) {
        setTimeout(() => leafletMapInstance.invalidateSize(), 100);
      }
    });
  }

  // Event 7: Favorites Drawer Toggle
  const openFavBtn = document.getElementById("open-fav-btn");
  const closeFavBtn = document.getElementById("close-fav-btn");
  const favDrawer = document.getElementById("favorites-drawer");

  if (openFavBtn && favDrawer) {
    openFavBtn.addEventListener("click", function () {
      favDrawer.classList.add("open");
    });
  }

  if (closeFavBtn && favDrawer) {
    closeFavBtn.addEventListener("click", function () {
      favDrawer.classList.remove("open");
    });
  }

  // Event 8: Favorite Array Methods Demo Buttons (Pop & Shift)
  const favPopBtn = document.getElementById("fav-pop-btn");
  const favShiftBtn = document.getElementById("fav-shift-btn");

  if (favPopBtn) {
    favPopBtn.addEventListener("click", function () {
      currentUserState = popLastFavorite(currentUserState);
      localStorage.setItem("restaurant_finder_user", JSON.stringify(currentUserState));
      updateAppUI();
    });
  }

  if (favShiftBtn) {
    favShiftBtn.addEventListener("click", function () {
      currentUserState = shiftFirstFavorite(currentUserState);
      localStorage.setItem("restaurant_finder_user", JSON.stringify(currentUserState));
      updateAppUI();
    });
  }

  // Event 9: Modal Close Event
  const closeModalBtn = document.getElementById("close-modal-btn");
  const modalOverlay = document.getElementById("detail-modal");

  if (closeModalBtn && modalOverlay) {
    closeModalBtn.addEventListener("click", closeModal);
    modalOverlay.addEventListener("click", function (event) {
      if (event.target === modalOverlay) {
        closeModal();
      }
    });
  }

  // Event 10: Keyboard Event Listener (keydown - Escape key closes modal)
  document.addEventListener("keydown", function (event) {
    // Event Object: checking event.key
    if (event.key === "Escape") {
      closeModal();
      if (favDrawer) favDrawer.classList.remove("open");
    }
  });

  // Event 11: Logout Button (click event)
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logoutUser);
  }
}

/**
 * Callback function triggered when a restaurant card is clicked
 * Passed as plain callback parameter to renderCards(list, onCardClick)
 * @param {object} restaurant 
 */
function handleCardClick(restaurant) {
  console.log("📍 Card clicked:", restaurant.name);
  renderRestaurantDetailModal(restaurant);
}

/**
 * Close Detail View Modal
 */
function closeModal() {
  const modalOverlay = document.getElementById("detail-modal");
  if (modalOverlay) {
    modalOverlay.classList.remove("active");
  }
}

/**
 * Core Application UI Refresh Pipeline
 * Filters -> Sorts -> Searches -> Renders Cards -> Updates Map -> Renders Favorites
 */
function updateAppUI() {
  currentUserState = getCurrentUser() || currentUserState;
  const favIds = currentUserState ? (currentUserState.favorites || []) : [];

  // Step 1: Filter dataset using higher-order function filterRestaurants()
  let filtered = filterRestaurants(activeVibeFilter, activeBudgetFilter, restaurantData);

  // Step 2: Apply Search query filter if entered
  if (currentSearchQuery !== "") {
    filtered = filtered.filter(function (spot) {
      return spot.name.toLowerCase().includes(currentSearchQuery) ||
             spot.cuisine.toLowerCase().includes(currentSearchQuery) ||
             spot.vibe.toLowerCase().includes(currentSearchQuery);
    });
  }

  // Step 3: Sort list using higher-order function sortRestaurants()
  filtered = sortRestaurants(filtered, currentSortMode);
  currentFilteredList = filtered;

  // Step 4: Render Scattered Feed Cards (via render.js callback pattern)
  renderCards(currentFilteredList, handleCardClick, favIds);

  // Step 5: Update Leaflet Map Pins (via map.js)
  plotRestaurantMapMarkers(currentFilteredList);

  // Step 6: Render Favorites Drawer (via render.js)
  renderFavoritesDrawer(favIds, restaurantData);
}
