let currentRestaurantId = null;
let selectedStarRating = 0;
let ratingControlsInitialized = false;
let savedUserRating = null;

function getQueryParam(paramName) {
  return new URLSearchParams(window.location.search).get(paramName);
}

function formatVibe(vibe) {
  if (!vibe) return "";
  return vibe.charAt(0).toUpperCase() + vibe.slice(1);
}

function renderStars(rating) {
  const fullStars = Math.round(Number(rating) || 0);
  let stars = "";
  for (let index = 1; index <= 5; index++) stars += index <= fullStars ? "⭐" : "☆";
  return stars;
}

function renderExploreGrid(activeId) {
  const grid = document.getElementById("explore-grid");
  if (!grid) return;
  grid.replaceChildren();
  if (restaurantData.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No restaurants are available yet.";
    grid.appendChild(empty);
    return;
  }

  restaurantData.forEach(function (restaurant) {
    const id = String(restaurant.id);
    const active = activeId && String(activeId) === id;
    const card = document.createElement("article");
    card.className = `restaurant-card ${escapeHtml(restaurant.colorClass || "card-teal")} ${escapeHtml(restaurant.sizeClass || "")} ${active ? "explore-card-active" : ""}`;
    card.dataset.id = id;
    card.tabIndex = 0;
    card.setAttribute("role", "link");
    card.setAttribute("aria-label", `View details for ${restaurant.name}`);
    const imageUrl = typeof resolveRestaurantImageUrl === "function"
      ? resolveRestaurantImageUrl(restaurant.image)
      : restaurant.image;
    if (imageUrl) {
      card.classList.add("has-photo");
      card.style.backgroundImage = `linear-gradient(var(--card-overlay, rgba(0, 0, 0, 0.55)), var(--card-overlay, rgba(0, 0, 0, 0.55))), url('${String(imageUrl).replace(/[\\'"()\n\r]/g, "")}')`;
      card.style.backgroundSize = "cover";
      card.style.backgroundPosition = "center center";
    }
    card.innerHTML = `
      <div>
        <div class="card-header"><div class="card-emoji">${escapeHtml(restaurant.emoji || "🍽️")}</div><span class="card-vibe-tag">${escapeHtml(formatVibe(restaurant.vibe))}</span></div>
        <h3 class="card-title">${escapeHtml(restaurant.name)}</h3>
        <div class="card-meta"><span>🍴 ${escapeHtml(restaurant.cuisine)}</span><span>⭐ ${Number(restaurant.rating || 0).toFixed(1)}</span></div>
        <p class="card-desc">${escapeHtml(restaurant.description || "Discover this restaurant and its menu.")}</p>
      </div>
      <div class="card-footer"><span class="card-price">₹${Number(restaurant.budget || 0)} / meal</span>
        <a href="explore-restaurants.html?id=${encodeURIComponent(id)}" class="btn btn-sm card-detail-btn" style="background: rgba(255,255,255,0.92); color: var(--text-dark);">View Details ✨</a></div>`;
    card.addEventListener("click", function (event) {
      if (event.target.closest(".card-detail-btn")) return;
      window.location.href = `explore-restaurants.html?id=${encodeURIComponent(id)}`;
    });
    card.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        window.location.href = `explore-restaurants.html?id=${encodeURIComponent(id)}`;
      }
    });
    grid.appendChild(card);
  });
}

function renderRestaurantDetails(restaurant) {
  currentRestaurantId = String(restaurant.id);
  selectedStarRating = 0;
  document.title = `${restaurant.name} — Explore Restaurants`;
  const photo = document.getElementById("details-photo");
  if (photo) {
    const imageUrl = typeof resolveRestaurantImageUrl === "function"
      ? resolveRestaurantImageUrl(restaurant.image)
      : restaurant.image;
    photo.classList.toggle("hidden", !imageUrl);
    if (imageUrl) photo.style.backgroundImage = `url('${String(imageUrl).replace(/[\\'"()\n\r]/g, "")}')`;
  }
  document.getElementById("details-emoji").textContent = restaurant.emoji || "🍽️";
  document.getElementById("details-name").textContent = restaurant.name;
  document.getElementById("details-meta").textContent = `${restaurant.cuisine} | ${formatVibe(restaurant.vibe)} Vibe`;
  document.getElementById("details-location").textContent = `📍 ${restaurant.location?.address || "Downtown"}`;
  document.getElementById("details-rating").textContent = `⭐ ${Number(restaurant.rating || 0).toFixed(1)} / 5`;

  const menu = document.getElementById("details-menu");
  menu.replaceChildren();
  (restaurant.menu || restaurant.dishes || []).forEach(function (dish) {
    const item = document.createElement("li");
    item.className = "details-menu-item";
    item.innerHTML = `<span class="menu-item-name">${escapeHtml(dish.name)}</span><span class="menu-item-price">₹${Number(dish.price || 0)}</span>`;
    menu.appendChild(item);
  });

  const reviews = document.getElementById("details-reviews");
  reviews.replaceChildren();
  (restaurant.reviews || []).forEach(function (review) {
    const item = document.createElement("div");
    item.className = "details-review-card";
    item.innerHTML = `<div class="review-stars">${renderStars(review.rating)}</div><p class="review-comment">"${escapeHtml(review.comment)}"</p><span class="review-author">— ${escapeHtml(review.user)}</span>`;
    reviews.appendChild(item);
  });
  if ((restaurant.reviews || []).length === 0) {
    const empty = document.createElement("p");
    empty.className = "details-rating-hint";
    empty.textContent = "No customer reviews yet.";
    reviews.appendChild(empty);
  }
  updateStarPickerUI(0);
  displaySavedUserRating();
}

function displaySavedUserRating() {
  const saved = document.getElementById("user-saved-rating");
  if (!saved) return;
  if (savedUserRating) {
    saved.textContent = `Your rating: ${renderStars(savedUserRating.rating)} (${savedUserRating.rating}/5)`;
    saved.classList.remove("hidden");
  } else {
    saved.classList.add("hidden");
  }
}

function updateStarPickerUI(rating) {
  document.querySelectorAll(".star-btn").forEach(function (button) {
    const active = Number(button.dataset.star) <= rating;
    button.textContent = active ? "★" : "☆";
    button.classList.toggle("star-active", active);
  });
  const selectedText = document.getElementById("selected-rating-text");
  const submit = document.getElementById("submit-rating-btn");
  if (selectedText) selectedText.textContent = rating > 0 ? `You selected: ${rating} out of 5 stars` : "Select a rating above";
  if (submit) submit.disabled = rating === 0;
}

function initRatingControls() {
  if (ratingControlsInitialized) return;
  ratingControlsInitialized = true;
  const thankYou = document.getElementById("rating-thank-you");
  document.querySelectorAll(".star-btn").forEach(function (button) {
    button.addEventListener("click", function () {
      selectedStarRating = Number(button.dataset.star);
      updateStarPickerUI(selectedStarRating);
      thankYou.classList.add("hidden");
    });
  });
  document.getElementById("submit-rating-btn").addEventListener("click", async function () {
    if (!selectedStarRating || !currentRestaurantId) return;
    if (!getAuthToken()) {
      const message = document.getElementById("rating-thank-you");
      message.textContent = "Sign in on the Home page to submit a rating.";
      message.classList.remove("hidden");
      return;
    }
    const submit = document.getElementById("submit-rating-btn");
    submit.disabled = true;
    submit.textContent = "Saving...";
    try {
      const response = await apiRequest(`/restaurants/${encodeURIComponent(currentRestaurantId)}/reviews/me`, {
        method: "PUT",
        body: JSON.stringify({ rating: selectedStarRating })
      });
      const restaurant = response.data;
      savedUserRating = { rating: selectedStarRating };
      displaySavedUserRating();
      document.getElementById("details-rating").textContent = `⭐ ${Number(restaurant.rating).toFixed(1)} / 5`;
      const message = document.getElementById("rating-thank-you");
      message.textContent = "Thanks for rating! Your review was saved.";
      message.classList.remove("hidden");
    } catch (error) {
      const message = document.getElementById("rating-thank-you");
      message.textContent = error.message || "Your rating could not be saved.";
      message.classList.remove("hidden");
    } finally {
      submit.textContent = "⭐ Give Rating";
      submit.disabled = selectedStarRating === 0;
    }
  });
}

async function showDetailPanel(restaurantId) {
  const section = document.getElementById("explore-detail-section");
  const content = document.getElementById("details-content");
  const errorPanel = document.getElementById("details-error");
  if (!restaurantId) {
    section.classList.add("hidden");
    return;
  }
  section.classList.remove("hidden");
  const restaurant = getRestaurantById(restaurantId);
  if (!restaurant) {
    content.classList.add("hidden");
    errorPanel.classList.remove("hidden");
    return;
  }
  errorPanel.classList.add("hidden");
  content.classList.remove("hidden");
  renderRestaurantDetails(restaurant);
  initRatingControls();

  savedUserRating = null;
  if (getAuthToken()) {
    try {
      const ratingResponse = await apiRequest(`/restaurants/${encodeURIComponent(restaurantId)}/reviews/me`);
      savedUserRating = ratingResponse.data;
      displaySavedUserRating();
    } catch (error) {
      if (error.status !== 404 && error.status !== 401) {
        const message = document.getElementById("rating-thank-you");
        message.textContent = error.message;
        message.classList.remove("hidden");
      }
    }
  }
  setTimeout(function () { section.scrollIntoView({ behavior: "smooth", block: "start" }); }, 100);
}

document.addEventListener("DOMContentLoaded", async function () {
  const status = document.getElementById("explore-status");
  const restaurantId = getQueryParam("id");
  try {
    await loadRestaurants();
    if (status) status.textContent = restaurantData.length ? "" : "No restaurants are available yet.";
    renderExploreGrid(restaurantId);
    await showDetailPanel(restaurantId);
  } catch (error) {
    if (status) status.textContent = error.message || "Restaurants could not be loaded.";
    if (restaurantId) {
      document.getElementById("explore-detail-section").classList.remove("hidden");
      document.getElementById("details-content").classList.add("hidden");
      const errorPanel = document.getElementById("details-error");
      errorPanel.querySelector("h3").textContent = "Restaurants Unavailable";
      errorPanel.querySelector("p").textContent = error.message || "Could not connect to the restaurant service.";
      errorPanel.classList.remove("hidden");
    }
  }
});
