function renderCards(restaurants, onCardClick, favoriteIds = []) {
  const container = document.getElementById("cards-feed");
  if (!container) return;

  container.innerHTML = "";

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

  restaurants.forEach(function (restaurant) {
    const { id, name, cuisine, vibe, budget, rating, emoji, image, colorClass, sizeClass, description } = restaurant;

    const isFav = favoriteIds.includes(id);

    const cardEl = document.createElement("article");
    cardEl.className = `restaurant-card ${colorClass || 'card-teal'} ${sizeClass || ''}`;
    cardEl.setAttribute("data-id", id);

    if (image && typeof image === "string" && image.trim() !== "") {
      cardEl.classList.add("has-photo");
      cardEl.style.backgroundImage = `linear-gradient(var(--card-overlay, rgba(0, 0, 0, 0.55)), var(--card-overlay, rgba(0, 0, 0, 0.55))), url('${image.trim()}')`;
      cardEl.style.backgroundSize = "cover";
      cardEl.style.backgroundPosition = "center center";
      cardEl.style.backgroundRepeat = "no-repeat";
    }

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

    cardEl.addEventListener("click", function (event) {
      const favBtnClick = event.target.closest(".fav-btn");
      if (favBtnClick) {
        event.stopPropagation();
        const favId = Number(favBtnClick.getAttribute("data-fav-id"));
        toggleFavoriteRestaurant(favId);
        return;
      }

      if (typeof onCardClick === "function") {
        onCardClick(restaurant);
      }
    });

    container.appendChild(cardEl);
  });
}

function renderRestaurantDetailModal(restaurant) {
  const modalOverlay = document.getElementById("detail-modal");
  const modalContent = document.getElementById("modal-content");
  if (!modalOverlay || !modalContent) return;

  const { name, cuisine, vibe, budget, rating, emoji, description, location } = restaurant;

  let propertyRowsHTML = "";

  for (const prop in restaurant) {
    if (Object.prototype.hasOwnProperty.call(restaurant, prop)) {
      let val = restaurant[prop];
      
      if (typeof val === "object" && val !== null) {
        val = JSON.stringify(val);
      }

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

  modalOverlay.classList.add("active");
}

function unshiftFavoriteId(user, restaurantId) {
  if (!user.favorites.includes(restaurantId)) {
    const updatedFavs = [...user.favorites];
    updatedFavs.unshift(restaurantId);

    const updatedUser = {
      ...user,
      favorites: updatedFavs
    };
    return updatedUser;
  }
  return user;
}

function removeFavoriteIdWithSplice(user, restaurantId) {
  const index = user.favorites.indexOf(restaurantId);
  if (index !== -1) {
    const updatedFavs = [...user.favorites];
    updatedFavs.splice(index, 1);

    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

function popLastFavorite(user) {
  if (user.favorites.length > 0) {
    const updatedFavs = [...user.favorites];
    const removedId = updatedFavs.pop();
    console.log("Popped last favorite ID:", removedId);

    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

function shiftFirstFavorite(user) {
  if (user.favorites.length > 0) {
    const updatedFavs = [...user.favorites];
    const removedId = updatedFavs.shift();
    console.log("Shifted first favorite ID:", removedId);

    return {
      ...user,
      favorites: updatedFavs
    };
  }
  return user;
}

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
    user = removeFavoriteIdWithSplice(user, restaurantId);
  } else {
    user = unshiftFavoriteId(user, restaurantId);
  }

  localStorage.setItem("restaurant_finder_user", JSON.stringify(user));

  if (typeof updateAppUI === "function") {
    updateAppUI();
  }
}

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

    itemEl.querySelector(".remove-fav-btn").addEventListener("click", function (e) {
      const parentCard = e.target.parentElement;
      console.log("Removing item from parent element:", parentCard.tagName);
      
      toggleFavoriteRestaurant(item.id);
    });

    listContainer.appendChild(itemEl);
  });
}
