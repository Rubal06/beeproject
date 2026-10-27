function renderCards(restaurants, onCardClick, favoriteIds) {
  const container = document.getElementById("cards-feed");
  if (!container) return;
  const favorites = favoriteIds || [];
  container.replaceChildren();

  if (!restaurants || restaurants.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = '<div class="empty-state-emoji">🙈</div><h3>No Matches Found!</h3><p>Try adjusting the vibe or budget.</p>';
    container.appendChild(empty);
    return;
  }

  restaurants.forEach(function (restaurant) {
    const id = String(restaurant.id);
    const isFavorite = favorites.some(function (favoriteId) { return String(favoriteId) === id; });
    const card = document.createElement("article");
    card.className = `restaurant-card ${escapeHtml(restaurant.colorClass || "card-teal")} ${escapeHtml(restaurant.sizeClass || "")}`;
    card.dataset.id = id;
    const imageUrl = typeof resolveRestaurantImageUrl === "function"
      ? resolveRestaurantImageUrl(restaurant.image)
      : restaurant.image;
    if (imageUrl) {
      card.classList.add("has-photo");
      card.style.backgroundImage = `linear-gradient(var(--card-overlay, rgba(0, 0, 0, 0.55)), var(--card-overlay, rgba(0, 0, 0, 0.55))), url('${String(imageUrl).replace(/[\\'"()\n\r]/g, "") }')`;
      card.style.backgroundSize = "cover";
      card.style.backgroundPosition = "center center";
      card.style.backgroundRepeat = "no-repeat";
    }
    card.innerHTML = `
      <div>
        <div class="card-header">
          <div class="card-emoji">${escapeHtml(restaurant.emoji || "🍽️")}</div>
          <button class="fav-btn ${isFavorite ? "is-fav" : ""}" type="button" data-fav-id="${escapeHtml(id)}" title="Toggle Favorite" aria-label="${isFavorite ? "Remove from" : "Add to"} favorites">${isFavorite ? "❤️" : "🤍"}</button>
        </div>
        <span class="card-vibe-tag">${escapeHtml(restaurant.vibe)}</span>
        <h3 class="card-title">${escapeHtml(restaurant.name)}</h3>
        <div class="card-meta"><span>🍴 ${escapeHtml(restaurant.cuisine)}</span><span>⭐ ${Number(restaurant.rating || 0).toFixed(1)}</span></div>
        <p class="card-desc">${escapeHtml(restaurant.description || "")}</p>
      </div>
      <div class="card-footer">
        <span class="card-price">₹${Number(restaurant.budget || 0)} / meal</span>
        <a href="explore-restaurants.html?id=${encodeURIComponent(id)}" class="btn btn-sm card-detail-btn" style="background: rgba(255,255,255,0.9); color: var(--text-dark);">View Details ✨</a>
      </div>`;

    card.addEventListener("click", function (event) {
      const favoriteButton = event.target.closest(".fav-btn");
      if (favoriteButton) {
        event.preventDefault();
        event.stopPropagation();
        toggleFavoriteRestaurant(favoriteButton.dataset.favId).catch(function () {});
        return;
      }
      if (event.target.closest(".card-detail-btn")) return;
      if (typeof onCardClick === "function") onCardClick(restaurant);
    });
    container.appendChild(card);
  });
}

function renderRestaurantDetailModal(restaurant) {
  const modalOverlay = document.getElementById("detail-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modalOverlay || !modalContent) return;

  const safe = function (value) {
    if (value && typeof value === "object") value = JSON.stringify(value);
    return escapeHtml(value);
  };
  const rows = Object.entries(restaurant)
    .filter(function ([key]) { return key !== "colorClass" && key !== "sizeClass" && key !== "ownerId"; })
    .map(function ([key, value]) { return `<tr><th>${safe(key)}</th><td>${safe(value)}</td></tr>`; })
    .join("");

  modalContent.innerHTML = `
    <div style="text-align: center; margin-bottom: var(--spacing-md);">
      <div style="font-size: 3.5rem; margin-bottom: 8px;">${safe(restaurant.emoji)}</div>
      <h2 style="font-size: 2rem;">${safe(restaurant.name)}</h2>
      <p style="color: var(--text-muted); font-weight: 600;">${safe(restaurant.cuisine)} · ${safe(restaurant.vibe)} Vibe</p>
    </div>
    <p style="font-size: 1.05rem; line-height: 1.5; margin-bottom: var(--spacing-md); background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-sm);">${safe(restaurant.description)}</p>
    <div style="margin-bottom: var(--spacing-md);">
      <p><strong>📍 Address:</strong> ${safe(restaurant.location && restaurant.location.address)}</p>
      <p><strong>💵 Budget:</strong> ₹${Number(restaurant.budget || 0)} per person</p>
      <p><strong>⭐ Rating:</strong> ${Number(restaurant.rating || 0).toFixed(1)} / 5</p>
    </div>
    <table class="modal-property-table"><tbody>${rows}</tbody></table>`;
  modalOverlay.classList.add("active");
}

async function toggleFavoriteRestaurant(restaurantId) {
  if (!getAuthToken()) {
    openAuthModal("login");
    return;
  }
  const id = String(restaurantId);
  const isFavorite = favoriteRestaurantIds.some(function (favoriteId) { return String(favoriteId) === id; });
  try {
    const response = await apiRequest(`/users/me/favorites/${encodeURIComponent(id)}`, {
      method: isFavorite ? "DELETE" : "POST"
    });
    favoriteRestaurantIds = (response.data || []).map(function (restaurant) { return String(restaurant.id); });
    if (typeof applyRestaurantFilters === "function") applyRestaurantFilters();
    renderFavoritesDrawer(favoriteRestaurantIds, restaurantData);
  } catch (error) {
    setStatus("restaurant-status", error.message, true);
  }
}

function renderFavoritesDrawer(favoritesList, allRestaurants) {
  const list = document.getElementById("favorites-list");
  const count = document.getElementById("fav-count");
  if (!list) return;
  if (count) count.textContent = String(favoritesList ? favoritesList.length : 0);
  list.replaceChildren();
  if (!favoritesList || favoritesList.length === 0) {
    list.textContent = "No favorites saved yet.";
    return;
  }

  favoritesList.forEach(function (favoriteId) {
    const restaurant = allRestaurants.find(function (item) { return String(item.id) === String(favoriteId); });
    if (!restaurant) return;
    const item = document.createElement("div");
    item.className = "fav-item-card";
    item.innerHTML = `<div><span>${escapeHtml(restaurant.emoji || "🍽️")}</span><h4>${escapeHtml(restaurant.name)}</h4><span>₹${Number(restaurant.budget || 0)} · ⭐ ${Number(restaurant.rating || 0).toFixed(1)}</span></div><button class="btn btn-sm remove-fav-btn" type="button" aria-label="Remove favorite">&times;</button>`;
    item.querySelector(".remove-fav-btn").addEventListener("click", function () {
      toggleFavoriteRestaurant(restaurant.id).catch(function () {});
    });
    list.appendChild(item);
  });
}
