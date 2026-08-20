/* ==========================================================================
   js/render.js
   Topic Coverage:
   - DOM Manipulation (querySelector, querySelectorAll, getElementById)
   - Element Creation & Removal (createElement, appendChild, remove, innerHTML)
   - DOM Traversal (parentElement, children, closest)
   - Template Literals & Object Destructuring
   - for...in Loop (iterating over a single restaurant's own properties)
   - Plain (non-Promise) Callback Pattern: renderCards(restaurants, onCardClick)
   - Array Methods for Favorites: push, pop, splice, unshift
   - Spread Syntax ({ ...user, favorites: [...user.favorites, newFav] })
   ========================================================================== */

/**
 * Renders restaurant feed cards in non-uniform scattered grid
 * Demonstrates: DOM manipulation, Template Literals, Destructuring, Plain Callback Pattern (onCardClick)
 * 
 * @param {Array} restaurants 
 * @param {Function} onCardClick - callback executed when card is clicked
 * @param {Array} favoriteIds - list of currently favorited IDs
 */
function renderCards(restaurants, onCardClick, favoriteIds = []) {
  // DOM Selection: getElementById
  const container = document.getElementById("cards-feed");
  if (!container) return;

  // Clear existing cards
  container.innerHTML = "";

  // Handle empty state using DOM element creation
  if (!restaurants || restaurants.length === 0) {
    const emptyDiv = document.createElement("div");
    emptyDiv.className = "empty-state";
    emptyDiv.innerHTML = `
      <div class="empty-state-emoji">🙈</div>
      <h3>No Matches Found!</h3>
      <p>Try tweaking your vibe filter or increasing your budget slider.</p>
    `;
    container.appendChild(emptyDiv);
    return;
  }

  // Iterate over restaurant items
  restaurants.forEach(function (restaurant) {
    // Object Destructuring
    const { id, name, cuisine, vibe, budget, rating, emoji, image, colorClass, sizeClass, description } = restaurant;

    const isFav = favoriteIds.includes(id);

    // Element Creation
    const cardEl = document.createElement("article");
    cardEl.className = `restaurant-card ${colorClass || 'card-teal'} ${sizeClass || ''}`;
    cardEl.setAttribute("data-id", id);

    // Apply photo background with category color overlay if image is available
    if (image && typeof image === "string" && image.trim() !== "") {
      cardEl.classList.add("has-photo");
      cardEl.style.backgroundImage = `linear-gradient(var(--card-overlay, rgba(0, 0, 0, 0.55)), var(--card-overlay, rgba(0, 0, 0, 0.55))), url('${image.trim()}')`;
      cardEl.style.backgroundSize = "cover";
      cardEl.style.backgroundPosition = "center center";
      cardEl.style.backgroundRepeat = "no-repeat";
    }

    // Template Literals
    cardEl.innerHTML = `
      <div>
        <div class="card-header">
          <div class="card-emoji">${emoji || '🍽️'}</div>
          <button class="fav-btn ${isFav ? 'is-fav' : ''}" data-fav-id="${id}" title="Toggle Favorite">
            ${isFav ? '❤️' : '🤍'}
          </button>
        </div>
        <span class="card-vibe-tag">${vibe}</span>
        <h3 class="card-title">${name}</h3>
        <div class="card-meta">
          <span>🍴 ${cuisine}</span>
          <span>⭐ ${rating}</span>
        </div>
        <p class="card-desc">${description}</p>
      </div>
      <div class="card-footer">
        <span class="card-price">₹${budget} / meal</span>
        <a href="explore-restaurants.html?id=${id}" class="btn btn-sm card-detail-btn" style="background: rgba(255,255,255,0.9); color: var(--text-dark);" onclick="event.stopPropagation();">
          View Details ✨
        </a>
      </div>
    `;

    // Event listener attached with Plain Callback Pattern
    cardEl.addEventListener("click", function (event) {
      // DOM Traversal check using .closest()
      const favBtnClick = event.target.closest(".fav-btn");
      if (favBtnClick) {
        event.stopPropagation(); // prevent opening detail modal when heart is clicked
        const favId = Number(favBtnClick.getAttribute("data-fav-id"));
        toggleFavoriteRestaurant(favId);
        return;
      }

      // Execute callback function passed as parameter
      if (typeof onCardClick === "function") {
        onCardClick(restaurant);
      }
    });

    // Append created card to DOM container
    container.appendChild(cardEl);
  });
}

/**
 * Displays detailed information modal for a single restaurant
 * Demonstrates: for...in Loop iterating over object properties, DOM Traversal & Creation
 * 
 * @param {object} restaurant 
 */
function renderRestaurantDetailModal(restaurant) {
  const modalOverlay = document.getElementById("detail-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modalOverlay || !modalContent) return;

  // Object Destructuring
  const { name, cuisine, vibe, budget, rating, emoji, description, location } = restaurant;

  // Build property rows using a for...in loop over the restaurant object
  let propertyRowsHTML = "";

  // for...in loop iterating over single restaurant's own properties
  for (const prop in restaurant) {
    if (Object.prototype.hasOwnProperty.call(restaurant, prop)) {
      let val = restaurant[prop];
      
      // Format nested object if encountered
      if (typeof val === "object" && val !== null) {
        val = JSON.stringify(val);
      }

      // Filter display keys
      if (prop !== "colorClass" && prop !== "sizeClass") {
        propertyRowsHTML += `
          <tr>
            <th>${prop}</th>
            <td>${val}</td>
          </tr>
        `;
      }
    }
  }

  modalContent.innerHTML = `
    <div style="text-align: center; margin-bottom: var(--spacing-md);">
      <div style="font-size: 3.5rem; margin-bottom: 8px;">${emoji}</div>
      <h2 style="font-size: 2rem;">${name}</h2>
      <p style="color: var(--text-muted); font-weight: 600;">${cuisine} • <span style="text-transform: capitalize;">${vibe} Vibe</span></p>
    </div>

    <p style="font-size: 1.05rem; line-height: 1.5; margin-bottom: var(--spacing-md); background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-sm);">
      ${description}
    </p>

    <div style="margin-bottom: var(--spacing-md);">
      <p><strong>📍 Address:</strong> ${location ? location.address : 'Downtown'}</p>
      <p><strong>💵 Budget:</strong> ₹${budget} per person</p>
      <p><strong>⭐ Rating:</strong> ${rating} / 5.0</p>
    </div>

    <h4 style="margin-bottom: 8px;">Technical Object Properties (for...in inspection):</h4>
    <table class="modal-property-table">
      <tbody>
        ${propertyRowsHTML}
      </tbody>
    </table>
  `;

  // Open modal
  modalOverlay.classList.add("active");
}

/**
 * Array Methods for Favorites: push, pop, splice, unshift
 * and Spread Syntax for Immutable Object Updates
 */

/**
 * Adds restaurant ID to favorites using unshift (add to front)
 * Demonstrates: Array.unshift() and Spread Syntax ({ ...user, favorites: [...] })
 */
function unshiftFavoriteId(user, restaurantId) {
  if (!user.favorites.includes(restaurantId)) {
    // Array unshift method (mutates copy)
    const updatedFavs = [...user.favorites];
    updatedFavs.unshift(restaurantId);

    // Immutable object update using Spread Syntax
    const updatedUser = {
      ...user,
      favorites: updatedFavs
    };
    return updatedUser;
  }
  return user;
}

/**
 * Removes favorite by ID using splice
 * Demonstrates: Array.indexOf() and Array.splice()
 */
function removeFavoriteIdWithSplice(user, restaurantId) {
  const index = user.favorites.indexOf(restaurantId);
  if (index !== -1) {
    const updatedFavs = [...user.favorites];
    // Array splice method
    updatedFavs.splice(index, 1);

    // Spread syntax update
    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

/**
 * Removes last favorite using pop
 * Demonstrates: Array.pop()
 */
function popLastFavorite(user) {
  if (user.favorites.length > 0) {
    const updatedFavs = [...user.favorites];
    // Array pop method
    const removedId = updatedFavs.pop();
    console.log("Popped last favorite ID:", removedId);

    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

/**
 * Removes first favorite using shift
 * Demonstrates: Array.shift()
 */
function shiftFirstFavorite(user) {
  if (user.favorites.length > 0) {
    const updatedFavs = [...user.favorites];
    // Array shift method
    const removedId = updatedFavs.shift();
    console.log("Shifted first favorite ID:", removedId);

    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

/**
 * Main toggle helper for favorite buttons
 */
function toggleFavoriteRestaurant(restaurantId) {
  let user = getCurrentUser();
  if (!user) {
    alert("Please login to save favorites!");
    return;
  }

  if (!user.favorites) {
    user.favorites = [];
  }

  if (user.favorites.includes(restaurantId)) {
    // Remove using splice
    user = removeFavoriteIdWithSplice(user, restaurantId);
  } else {
    // Add using unshift / push & spread syntax
    user = unshiftFavoriteId(user, restaurantId);
  }

  // Persist updated user object in localStorage
  localStorage.setItem("restaurant_finder_user", JSON.stringify(user));

  // Trigger UI refresh
  if (typeof updateAppUI === "function") {
    updateAppUI();
  }
}

/**
 * Render favorites list inside sidebar drawer
 * Demonstrates: DOM traversal (parentElement), querySelector, and Array methods
 */
function renderFavoritesDrawer(favoritesList, allRestaurants) {
  const listContainer = document.getElementById("favorites-list");
  const countBadge = document.getElementById("fav-count");
  if (!listContainer) return;

  if (countBadge) {
    countBadge.textContent = favoritesList ? favoritesList.length : 0;
  }

  listContainer.innerHTML = "";

  if (!favoritesList || favoritesList.length === 0) {
    listContainer.innerHTML = `<p style="color: var(--text-muted); text-align: center; margin-top: 20px;">No favorites saved yet! Click 🤍 on any card.</p>`;
    return;
  }

  favoritesList.forEach(function (favId) {
    const item = allRestaurants.find(r => r.id === favId);
    if (!item) return;

    const itemEl = document.createElement("div");
    itemEl.className = "fav-item-card";
    itemEl.innerHTML = `
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 1.5rem;">${item.emoji}</span>
        <div>
          <h4 style="font-size: 0.95rem;">${item.name}</h4>
          <span style="font-size: 0.8rem; color: var(--text-muted);">₹${item.budget} • ⭐ ${item.rating}</span>
        </div>
      </div>
      <button class="btn btn-sm remove-fav-btn" data-id="${item.id}" style="padding: 2px 8px; background: #ffccd5; color: #c9184a;">&times;</button>
    `;

    // DOM Traversal & click binding
    itemEl.querySelector(".remove-fav-btn").addEventListener("click", function (e) {
      // DOM Traversal: parentElement
      const parentCard = e.target.parentElement;
      console.log("Removing item from parent element:", parentCard.tagName);
      
      toggleFavoriteRestaurant(item.id);
    });

    listContainer.appendChild(itemEl);
  });
}
