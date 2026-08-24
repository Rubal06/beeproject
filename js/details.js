const USER_RATINGS_KEY = "restaurant_finder_user_ratings";

let currentRestaurantId = null;
let selectedStarRating = 0;
let ratingControlsInitialized = false;

function getUserRatings() {
  const stored = localStorage.getItem(USER_RATINGS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      return {};
    }
  }
  return {};
}

function saveUserRating(restaurantId, rating) {
  const allRatings = getUserRatings();
  allRatings[String(restaurantId)] = rating;
  localStorage.setItem(USER_RATINGS_KEY, JSON.stringify(allRatings));
}

function getQueryParam(paramName) {
  const params = new URLSearchParams(window.location.search);
  return params.get(paramName);
}

function formatVibe(vibe) {
  if (!vibe) return "";
  return vibe.charAt(0).toUpperCase() + vibe.slice(1);
}

function renderStars(rating) {
  const fullStars = Math.round(rating);
  let stars = "";
  for (let i = 1; i <= 5; i++) {
    stars += i <= fullStars ? "⭐" : "☆";
  }
  return stars;
}

function renderExploreGrid(activeId) {
  const gridEl = document.getElementById("explore-grid");
  if (!gridEl || typeof restaurantData === "undefined") return;

  gridEl.innerHTML = "";

  restaurantData.forEach(function (restaurant) {
    const { id, name, cuisine, vibe, rating, emoji, image, budget, colorClass, sizeClass, description } = restaurant;
    const isActive = activeId && Number(activeId) === id;

    const card = document.createElement("article");
    card.className = "restaurant-card " + (colorClass || "card-teal") + " " + (sizeClass || "") +
      (isActive ? " explore-card-active" : "");
    card.setAttribute("data-id", id);
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "link");
    card.setAttribute("aria-label", "View details for " + name);

    if (image && typeof image === "string" && image.trim() !== "") {
      card.classList.add("has-photo");
      card.style.backgroundImage =
        "linear-gradient(var(--card-overlay, rgba(0, 0, 0, 0.55)), var(--card-overlay, rgba(0, 0, 0, 0.55))), url('" + image.trim() + "')";
      card.style.backgroundSize = "cover";
      card.style.backgroundPosition = "center center";
      card.style.backgroundRepeat = "no-repeat";
    }

    card.innerHTML =
      '<div>' +
        '<div class="card-header">' +
          '<div class="card-emoji">' + (emoji || "🍽️") + '</div>' +
          '<span class="card-vibe-tag">' + formatVibe(vibe) + '</span>' +
        '</div>' +
        '<h3 class="card-title">' + name + '</h3>' +
        '<div class="card-meta">' +
          '<span>🍴 ' + cuisine + '</span>' +
          '<span>⭐ ' + rating + '</span>' +
        '</div>' +
        '<p class="card-desc">' + (description || "Discover this restaurant and its menu.") + '</p>' +
      '</div>' +
      '<div class="card-footer">' +
        '<span class="card-price">₹' + budget + ' / meal</span>' +
        '<a href="explore-restaurants.html?id=' + id + '" class="btn btn-sm card-detail-btn" ' +
          'style="background: rgba(255,255,255,0.92); color: var(--text-dark);" ' +
          'aria-label="View details for ' + name + '">View Details ✨</a>' +
      '</div>';

    card.addEventListener("click", function (event) {
      if (event.target.closest(".card-detail-btn")) return;
      window.location.href = "explore-restaurants.html?id=" + id;
    });

    card.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        window.location.href = "explore-restaurants.html?id=" + id;
      }
    });

    gridEl.appendChild(card);
  });
}

function renderRestaurantDetails(restaurant) {
  currentRestaurantId = restaurant.id;
  selectedStarRating = 0;

  document.title = restaurant.name + " — Explore Restaurants";

  const photoEl = document.getElementById("details-photo");
  const emojiEl = document.getElementById("details-emoji");
  const nameEl = document.getElementById("details-name");
  const metaEl = document.getElementById("details-meta");
  const locationEl = document.getElementById("details-location");
  const ratingEl = document.getElementById("details-rating");
  const menuEl = document.getElementById("details-menu");
  const reviewsEl = document.getElementById("details-reviews");

  if (photoEl && restaurant.image) {
    photoEl.style.backgroundImage = "url('" + restaurant.image + "')";
    photoEl.classList.remove("hidden");
  } else if (photoEl) {
    photoEl.classList.add("hidden");
  }

  if (emojiEl) emojiEl.textContent = restaurant.emoji || "🍽️";
  if (nameEl) nameEl.textContent = restaurant.name;
  if (metaEl) {
    metaEl.textContent = restaurant.cuisine + " | " + formatVibe(restaurant.vibe) + " Vibe";
  }
  if (locationEl) {
    const address = restaurant.location && restaurant.location.address
      ? restaurant.location.address
      : "Downtown";
    locationEl.textContent = "📍 " + address;
  }
  if (ratingEl) {
    ratingEl.innerHTML = "⭐ " + restaurant.rating + " / 5";
  }

  if (menuEl && restaurant.menu) {
    menuEl.innerHTML = "";
    restaurant.menu.forEach(function (item) {
      const li = document.createElement("li");
      li.className = "details-menu-item";
      li.innerHTML =
        '<span class="menu-item-name">' + item.name + '</span>' +
        '<span class="menu-item-price">₹' + item.price + '</span>';
      menuEl.appendChild(li);
    });
  }

  if (reviewsEl && restaurant.reviews) {
    reviewsEl.innerHTML = "";
    restaurant.reviews.forEach(function (review) {
      const card = document.createElement("div");
      card.className = "details-review-card";
      card.innerHTML =
        '<div class="review-stars">' + renderStars(review.rating) + '</div>' +
        '<p class="review-comment">"' + review.comment + '"</p>' +
        '<span class="review-author">— ' + review.user + '</span>';
      reviewsEl.appendChild(card);
    });
  }

  displaySavedUserRating(currentRestaurantId);
  updateStarPickerUI(0);

  const thankYouEl = document.getElementById("rating-thank-you");
  if (thankYouEl) thankYouEl.classList.add("hidden");
}

function displaySavedUserRating(restaurantId) {
  const savedEl = document.getElementById("user-saved-rating");
  const allRatings = getUserRatings();
  const savedRating = allRatings[String(restaurantId)];

  if (savedEl) {
    if (savedRating) {
      savedEl.textContent = "Your rating: " + renderStars(savedRating) + " (" + savedRating + "/5)";
      savedEl.classList.remove("hidden");
    } else {
      savedEl.classList.add("hidden");
    }
  }
}

function updateStarPickerUI(rating) {
  const starButtons = document.querySelectorAll(".star-btn");
  starButtons.forEach(function (btn) {
    const starValue = Number(btn.getAttribute("data-star"));
    if (starValue <= rating) {
      btn.textContent = "★";
      btn.classList.add("star-active");
    } else {
      btn.textContent = "☆";
      btn.classList.remove("star-active");
    }
  });

  const selectedText = document.getElementById("selected-rating-text");
  const submitBtn = document.getElementById("submit-rating-btn");

  if (selectedText) {
    selectedText.textContent = rating > 0
      ? "You selected: " + rating + " out of 5 stars"
      : "Select a rating above";
  }
  if (submitBtn) {
    submitBtn.disabled = rating === 0;
  }
}

function initRatingControls() {
  if (ratingControlsInitialized) return;
  ratingControlsInitialized = true;

  const starButtons = document.querySelectorAll(".star-btn");
  const submitBtn = document.getElementById("submit-rating-btn");
  const thankYouEl = document.getElementById("rating-thank-you");

  starButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      selectedStarRating = Number(btn.getAttribute("data-star"));
      updateStarPickerUI(selectedStarRating);
      if (thankYouEl) thankYouEl.classList.add("hidden");
    });
  });

  if (submitBtn) {
    submitBtn.addEventListener("click", function () {
      if (selectedStarRating === 0 || !currentRestaurantId) return;

      saveUserRating(currentRestaurantId, selectedStarRating);
      displaySavedUserRating(currentRestaurantId);

      if (thankYouEl) {
        thankYouEl.classList.remove("hidden");
        thankYouEl.textContent = "Thanks for rating! You gave " + selectedStarRating + " stars. 🎉";
      }
    });
  }
}

function showDetailPanel(restaurantId) {
  const detailSection = document.getElementById("explore-detail-section");
  const contentEl = document.getElementById("details-content");
  const errorEl = document.getElementById("details-error");

  if (!restaurantId) {
    if (detailSection) detailSection.classList.add("hidden");
    return;
  }

  if (detailSection) detailSection.classList.remove("hidden");

  const restaurant = getRestaurantById(restaurantId);

  if (!restaurant) {
    if (contentEl) contentEl.classList.add("hidden");
    if (errorEl) errorEl.classList.remove("hidden");
    return;
  }

  if (errorEl) errorEl.classList.add("hidden");
  if (contentEl) contentEl.classList.remove("hidden");

  renderRestaurantDetails(restaurant);
  initRatingControls();

  setTimeout(function () {
    if (detailSection) {
      detailSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, 100);
}

document.addEventListener("DOMContentLoaded", function () {
  const restaurantId = getQueryParam("id");

  renderExploreGrid(restaurantId);
  showDetailPanel(restaurantId);
});
