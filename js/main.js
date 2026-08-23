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

  // Attach detail modal close event listeners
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

  // Attach auth modal open/close event listeners
  const closeAuthModalBtn = document.getElementById("close-auth-modal-btn");
  const authModalOverlay = document.getElementById("auth-modal");
  const navLoginBtn = document.getElementById("nav-login-btn") || document.querySelector(".nav-link-login");

  if (closeAuthModalBtn && authModalOverlay) {
    closeAuthModalBtn.addEventListener("click", closeAuthModal);
    authModalOverlay.addEventListener("click", function (event) {
      if (event.target === authModalOverlay) {
        closeAuthModal();
      }
    });
  }

  // Navbar Login / Logout Button Click Handler
  if (navLoginBtn) {
    navLoginBtn.addEventListener("click", function (event) {
      event.preventDefault();
      const currentUser = getCurrentUser();
      if (currentUser) {
        // Logged in -> click triggers logout
        logoutCurrentUser();
        syncAuthUI();
      } else {
        // Not logged in -> click opens login modal
        openAuthModal();
      }
    });
  }

  // Auth Form Submit Handler (Login / Signup)
  const authForm = document.getElementById("auth-form");
  if (authForm) {
    authForm.addEventListener("submit", function (event) {
      event.preventDefault();

      const nameInput = document.getElementById("auth-name");
      const emailInput = document.getElementById("auth-email");
      const passwordInput = document.getElementById("auth-password");
      const roleSelect = document.getElementById("auth-role");

      const name = nameInput ? nameInput.value.trim() : "";
      const email = emailInput ? emailInput.value.trim() : "";
      const password = passwordInput ? passwordInput.value : "";
      const role = roleSelect ? roleSelect.value : "customer";

      // Authenticate or register user
      const result = authenticateOrRegisterUser(name, email, password, role);

      if (result.success) {
        // Clear error and close modal
        hideAuthError("auth-error-message");
        closeAuthModal();
        authForm.reset();

        // Update UI state for dual role
        syncAuthUI();

        // If owner, smoothly scroll to owner dashboard section
        if (result.user && result.user.role === "owner") {
          const ownerSection = document.getElementById("owner-dashboard-section");
          if (ownerSection) {
            setTimeout(() => {
              ownerSection.scrollIntoView({ behavior: "smooth" });
            }, 100);
          }
        }
      } else {
        // Display validation or auth error message
        showAuthError(result.message, "auth-error-message");
      }
    });
  }

  // Keyboard Escape listener for both modals
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeModal();
      closeAuthModal();
    }
  });

  // Sync dual-role navbar and owner dashboard state on page load
  syncAuthUI();

  // Auto fill if session exists
  const existingUser = getCurrentUser();
  if (existingUser) {
    const usernameInput = document.getElementById("username");
    if (usernameInput) usernameInput.value = existingUser.name || "";
  }
    // Homepage restaurant search dropdown
  const searchInput = document.getElementById("search-input");
  const searchDropdown = document.getElementById("search-dropdown");

  if (searchInput && searchDropdown && typeof restaurantData !== "undefined") {

    searchInput.addEventListener("input", function (event) {
      const query = event.target.value.toLowerCase().trim();

      // Clear dropdown when search is empty
      if (query === "") {
        searchDropdown.innerHTML = "";
        searchDropdown.classList.remove("active");
        return;
      }

      // Find restaurants matching cuisine, name, tags, or menu items
      const matches = restaurantData.filter(function (restaurant) {

        const cuisineMatch = restaurant.cuisine
          .toLowerCase()
          .includes(query);

        const nameMatch = restaurant.name
          .toLowerCase()
          .includes(query);

        const tagMatch = restaurant.tags &&
          restaurant.tags.some(function (tag) {
            return tag.toLowerCase().includes(query);
          });

        const menuMatch = restaurant.menu &&
          restaurant.menu.some(function (item) {
            return item.name.toLowerCase().includes(query);
          });

        return cuisineMatch || nameMatch || tagMatch || menuMatch;
      });

      searchDropdown.innerHTML = "";

      if (matches.length === 0) {
        searchDropdown.innerHTML =
          '<div class="search-no-results">No restaurants found 🍽️</div>';

        searchDropdown.classList.add("active");
        return;
      }

      // Create dropdown restaurant options
      matches.forEach(function (restaurant) {

        const result = document.createElement("div");
        result.className = "search-result";

        result.innerHTML = `
          <div class="search-result-emoji">
            ${restaurant.emoji || "🍽️"}
          </div>

          <div class="search-result-info">
            <div class="search-result-name">
              ${restaurant.name}
            </div>

            <div class="search-result-cuisine">
              ${restaurant.cuisine}
            </div>
          </div>

          <div class="search-result-rating">
            ⭐ ${restaurant.rating}
          </div>
        `;

        // Open restaurant review/details page
        result.addEventListener("click", function () {
          window.location.href =
            "explore-restaurants.html?id=" + restaurant.id;
        });

        searchDropdown.appendChild(result);
      });

      searchDropdown.classList.add("active");
    });

    // Hide dropdown when clicking elsewhere
    document.addEventListener("click", function (event) {
      if (!event.target.closest(".nav-search")) {
        searchDropdown.classList.remove("active");
      }
    });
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
 * Open Auth (Login / Signup) Modal
 */
function openAuthModal() {
  const authModal = document.getElementById("auth-modal");
  if (typeof hideAuthError === "function") {
    hideAuthError("auth-error-message");
  }
  if (authModal) {
    authModal.classList.add("active");
  }
}

/**
 * Close Auth (Login / Signup) Modal
 */
function closeAuthModal() {
  const authModal = document.getElementById("auth-modal");
  if (authModal) {
    authModal.classList.remove("active");
  }
}

/**
 * Synchronize dual-role authentication UI state:
 * - Swaps navbar Login button to show user name & logout option when logged in
 * - Shows Owner Dashboard section if currentUser.role === 'owner'
 * - Hides Owner Dashboard section if currentUser.role === 'customer' or logged out
 */
function syncAuthUI() {
  const currentUser = getCurrentUser();
  const navLoginBtn = document.getElementById("nav-login-btn") || document.querySelector(".nav-link-login");
  const ownerSection = document.getElementById("owner-dashboard-section");

  if (currentUser) {
    // User is logged in
    if (navLoginBtn) {
      navLoginBtn.textContent = `Logout (${currentUser.name})`;
      navLoginBtn.title = `Logged in as ${currentUser.email} (${currentUser.role}). Click to log out.`;
    }

    if (currentUser.role === "owner") {
      if (ownerSection) {
        ownerSection.classList.remove("hidden");
        renderOwnerDashboard(currentUser);
      }
    } else {
      if (ownerSection) {
        ownerSection.classList.add("hidden");
      }
    }
  } else {
    // User is logged out
    if (navLoginBtn) {
      navLoginBtn.textContent = "Login";
      navLoginBtn.title = "Click to Login or Sign Up";
    }
    if (ownerSection) {
      ownerSection.classList.add("hidden");
    }
  }
}

/**
 * Renders the Restaurant Owner Dashboard for the authenticated owner
 * Demonstrates:
 * - Higher-order Array method: .filter() on ownerEmail
 * - Array method: .push() to add dishes
 * - Spread Syntax: { ...restaurant, description, budget } to update immutably
 * - DOM manipulation & Form handling
 * 
 * @param {object} ownerUser - logged in owner object
 */
function renderOwnerDashboard(ownerUser) {
  const container = document.getElementById("owner-restaurants-container");
  const welcomeText = document.getElementById("owner-welcome-text");
  if (!container) return;

  if (welcomeText) {
    welcomeText.textContent = `Managing restaurant(s) for ${ownerUser.name} (${ownerUser.email})`;
  }

  // Filter restaurants belonging to this owner using .filter() on ownerEmail
  const ownerRestaurants = restaurantData.filter(function (restaurant) {
    return restaurant.ownerEmail && restaurant.ownerEmail.toLowerCase() === ownerUser.email.toLowerCase();
  });

  container.innerHTML = "";

  if (ownerRestaurants.length === 0) {
    // No restaurant linked to this new owner email
    container.innerHTML = `
      <div class="owner-empty-state">
        <div class="owner-empty-emoji">🏪</div>
        <h3>No Restaurant Currently Linked to ${ownerUser.email}</h3>
        <p>You are logged in with Owner permissions, but no restaurant in the catalog is currently linked to this email address.</p>
        <div class="owner-demo-tip">
          <strong>💡 Pre-configured Owner Accounts for Quick Testing:</strong>
          <ul>
            <li><code>marco@tacofiesta.com</code> — Taco Loco Fiesta</li>
            <li><code>yuki@matchachill.com</code> — Matcha & Chill Cafe</li>
            <li><code>bella@trattoria.com</code> — Trattoria Bella Notte</li>
            <li><code>tyler@burgerroyale.com</code> — Burger Royale & Brews</li>
          </ul>
          <small>Password for all demo accounts: <code>password123</code></small>
        </div>
      </div>
    `;
    return;
  }

  // Render each restaurant belonging to the owner
  ownerRestaurants.forEach(function (restaurant) {
    const { id, name, emoji, cuisine, vibe, budget, rating, description, location, dishes, menu, reviews } = restaurant;
    const currentDishes = dishes || menu || [];
    const reviewCount = reviews ? reviews.length : 0;

    const card = document.createElement("article");
    card.className = "owner-restaurant-card";
    card.setAttribute("data-restaurant-id", id);

    // Escape description for textarea
    const safeDescription = description || "";

    card.innerHTML = `
      <!-- Restaurant Header & Rating Overview -->
      <div class="owner-card-header">
        <div class="owner-rest-meta">
          <div class="owner-rest-emoji">${emoji || '🍽️'}</div>
          <div>
            <h3 class="owner-rest-name">${name}</h3>
            <p class="owner-rest-sub">${cuisine} • <span class="owner-vibe-tag">${vibe} vibe</span> • 📍 ${location ? location.address : 'Downtown'}</p>
          </div>
        </div>

        <div class="owner-rating-box">
          <div class="owner-rating-score">⭐ ${rating} / 5.0</div>
          <div class="owner-rating-count">${reviewCount} customer review${reviewCount === 1 ? '' : 's'}</div>
        </div>
      </div>

      <div class="owner-card-body">
        <!-- Panel 1: Edit Basic Information (Spread Syntax Immutable Update) -->
        <div class="owner-panel owner-edit-panel">
          <h4 class="owner-panel-title">✏️ Edit Restaurant Info</h4>
          <p class="owner-panel-desc">Update description and budget immutably using spread syntax.</p>

          <form class="owner-edit-form" data-id="${id}">
            <div class="form-group">
              <label class="form-label" for="edit-desc-${id}">Description</label>
              <textarea id="edit-desc-${id}" class="form-input owner-textarea" rows="3" required>${safeDescription}</textarea>
            </div>

            <div class="form-group">
              <label class="form-label" for="edit-budget-${id}">Average Budget per Meal (₹)</label>
              <input type="number" id="edit-budget-${id}" class="form-input" value="${budget}" min="10" max="5000" required>
            </div>

            <button type="submit" class="btn btn-secondary" style="width: 100%;">
              💾 Save Changes (Spread Update)
            </button>
            <div class="owner-status-toast hidden" id="edit-success-${id}">
              ✨ Info updated successfully!
            </div>
          </form>
        </div>

        <!-- Panel 2: Add Dish & Current Menu List (Array push() Method) -->
        <div class="owner-panel owner-dishes-panel">
          <h4 class="owner-panel-title">🍲 Dishes & Menu Management</h4>
          <p class="owner-panel-desc">Add a dish to your menu in real-time via array methods.</p>

          <!-- Add Dish Form -->
          <form class="owner-add-dish-form" data-id="${id}">
            <div class="owner-add-dish-row">
              <div style="flex: 2;">
                <input type="text" class="form-input owner-dish-name-input" placeholder="Dish Name (e.g. Avocado Toast)" required>
              </div>
              <div style="flex: 1; max-width: 130px;">
                <input type="number" class="form-input owner-dish-price-input" placeholder="Price (₹)" min="1" max="5000" required>
              </div>
              <button type="submit" class="btn btn-primary btn-sm owner-add-btn">
                ➕ Add Dish
              </button>
            </div>
          </form>

          <!-- Current Dishes List -->
          <div class="owner-dishes-wrapper">
            <h5 class="owner-dishes-title">Active Dishes (<span id="dish-count-${id}">${currentDishes.length}</span>):</h5>
            <ul class="owner-dishes-list" id="owner-dishes-list-${id}">
              ${currentDishes.map(function (dish) {
                return `
                  <li class="owner-dish-item">
                    <span class="owner-dish-name">🍽️ ${dish.name}</span>
                    <span class="owner-dish-price">₹${dish.price}</span>
                  </li>
                `;
              }).join('')}
            </ul>
          </div>
        </div>
      </div>
    `;

    // Event Listener: Edit Info Form (Uses Spread Syntax to update immutably)
    const editForm = card.querySelector(`.owner-edit-form[data-id="${id}"]`);
    if (editForm) {
      editForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const newDescInput = document.getElementById(`edit-desc-${id}`);
        const newBudgetInput = document.getElementById(`edit-budget-${id}`);
        const successMsg = document.getElementById(`edit-success-${id}`);

        const newDesc = newDescInput ? newDescInput.value.trim() : safeDescription;
        const newBudget = newBudgetInput ? Number(newBudgetInput.value) : budget;

        // Locate restaurant in restaurantData array
        const rIndex = restaurantData.findIndex(function (r) {
          return r.id === id;
        });

        if (rIndex !== -1) {
          // Spread Syntax: update restaurant object immutably
          const updatedRestaurant = {
            ...restaurantData[rIndex],
            description: newDesc,
            budget: newBudget
          };
          restaurantData[rIndex] = updatedRestaurant;

          // Show confirmation badge
          if (successMsg) {
            successMsg.classList.remove("hidden");
            setTimeout(function () {
              successMsg.classList.add("hidden");
            }, 3000);
          }

          // If front-page results cards are currently rendered, refresh them
          if (typeof filterRestaurants === "function" && typeof renderCards === "function") {
            const cardsFeed = document.getElementById("cards-feed");
            if (cardsFeed && !cardsFeed.classList.contains("hidden")) {
              const vibeRadio = document.querySelector('input[name="vibe"]:checked');
              const rawBudget = Number(document.getElementById("budget-input")?.value) || 500;
              const matches = filterRestaurants(vibeRadio ? vibeRadio.value : "all", rawBudget, restaurantData);
              renderCards(matches, handleCardClick, []);
            }
          }
        }
      });
    }

    // Event Listener: Add Dish Form (push()es into dishes array)
    const addDishForm = card.querySelector(`.owner-add-dish-form[data-id="${id}"]`);
    if (addDishForm) {
      addDishForm.addEventListener("submit", function (e) {
        e.preventDefault();
        const nameInput = addDishForm.querySelector(".owner-dish-name-input");
        const priceInput = addDishForm.querySelector(".owner-dish-price-input");

        const dishName = nameInput ? nameInput.value.trim() : "";
        const dishPrice = priceInput ? Number(priceInput.value) : 0;

        if (dishName && dishPrice > 0) {
          const rIndex = restaurantData.findIndex(function (r) {
            return r.id === id;
          });

          if (rIndex !== -1) {
            const targetRest = restaurantData[rIndex];
            if (!targetRest.dishes) targetRest.dishes = [];
            if (!targetRest.menu) targetRest.menu = targetRest.dishes;

            const newDish = { name: dishName, price: dishPrice };

            // Array push() method
            targetRest.dishes.push(newDish);
            if (targetRest.menu !== targetRest.dishes) {
              targetRest.menu.push(newDish);
            }

            // Reset input values
            if (nameInput) nameInput.value = "";
            if (priceInput) priceInput.value = "";

            // Update dish count text
            const countSpan = document.getElementById(`dish-count-${id}`);
            if (countSpan) {
              countSpan.textContent = targetRest.dishes.length;
            }

            // Re-render dishes list
            const listEl = document.getElementById(`owner-dishes-list-${id}`);
            if (listEl) {
              listEl.innerHTML = targetRest.dishes.map(function (dish) {
                return `
                  <li class="owner-dish-item">
                    <span class="owner-dish-name">🍽️ ${dish.name}</span>
                    <span class="owner-dish-price">₹${dish.price}</span>
                  </li>
                `;
              }).join('');
            }
          }
        }
      });
    }

    container.appendChild(card);
  });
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

