/**
 * js/map.js
 * Interactive Restaurant Discovery Map for Restaurant Vibe Picker
 * Powered by Leaflet & OpenStreetMap tiles
 */

(function (window, document) {
  "use strict";

  // Global map state references
  let leafletMapInstance = null;
  let mapMarkersGroup = null;
  let activeMarkersMap = new Map(); // restaurant.id -> { marker, restaurant, coords }
  let selectedMarkerId = null;
  let initialBounds = null;

  const escapeHtml = typeof window.escapeHtml === "function"
    ? window.escapeHtml
    : function (str) {
        return String(str === undefined || str === null ? "" : str).replace(/[&<>"']/g, function (m) {
          return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m];
        });
      };

  function getLoadedRestaurants() {
    if (typeof restaurantData !== "undefined" && Array.isArray(restaurantData)) {
      return restaurantData;
    }
    if (Array.isArray(window.restaurantData)) {
      return window.restaurantData;
    }
    return [];
  }

  // Stable, frontend-only demo coordinates pool centered in and around New Delhi, India
  // Used only when a restaurant record lacks valid coordinates or uses legacy demo coordinates.
  // Never saved to database or claimed as verified addresses.
  const DEMO_COORDINATES_MAP = [
    { lat: 28.6315, lng: 77.2167 }, // Connaught Place
    { lat: 28.6129, lng: 77.2295 }, // India Gate
    { lat: 28.6003, lng: 77.2270 }, // Khan Market
    { lat: 28.5494, lng: 77.2001 }, // Hauz Khas
    { lat: 28.6506, lng: 77.2303 }, // Chandni Chowk
    { lat: 28.6514, lng: 77.1907 }, // Karol Bagh
    { lat: 28.5733, lng: 77.2312 }, // Defence Colony
    { lat: 28.5892, lng: 77.2215 }, // Lodhi Colony
    { lat: 28.5244, lng: 77.2177 }, // Saket
    { lat: 28.5480, lng: 77.1200 }  // Vasant Kunj / Aerocity
  ];

  /**
   * Deterministically calculates coordinates for a restaurant.
   * If real coordinates in the Delhi area exist in location.lat & location.lng, they are used.
   * Otherwise, a deterministic demo coordinate in and around Delhi is assigned.
   */
  function getRestaurantCoordinates(restaurant, index) {
    const loc = restaurant && restaurant.location;
    const lat = loc ? Number(loc.lat) : NaN;
    const lng = loc ? Number(loc.lng) : NaN;

    const hasValidCoords =
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= 28.0 &&
      lat <= 29.2 &&
      lng >= 76.5 &&
      lng <= 77.8;

    if (hasValidCoords) {
      return {
        lat: lat,
        lng: lng,
        isIllustrative: false
      };
    }

    // Deterministic fallback based on stable restaurant ID string
    const idStr = String((restaurant && restaurant.id) || index || 0);
    let hash = 0;
    for (let i = 0; i < idStr.length; i++) {
      hash = (hash * 31 + idStr.charCodeAt(i)) >>> 0;
    }

    const demoCoord = DEMO_COORDINATES_MAP[hash % DEMO_COORDINATES_MAP.length];
    const jitterLat = ((hash % 7) - 3) * 0.0012;
    const jitterLng = (((hash >> 3) % 7) - 3) * 0.0012;

    return {
      lat: Number((demoCoord.lat + jitterLat).toFixed(6)),
      lng: Number((demoCoord.lng + jitterLng).toFixed(6)),
      isIllustrative: true
    };
  }

  /**
   * Formats a vibe string with capital first letter
   */
  function formatVibeText(vibe) {
    if (!vibe) return "";
    return vibe.charAt(0).toUpperCase() + vibe.slice(1);
  }

  /**
   * Creates a custom Leaflet DivIcon matching the website theme
   */
  function createCustomMarkerIcon(restaurant, isSelected) {
    const rating = Number(restaurant.rating || 0).toFixed(1);
    const emoji = restaurant.emoji || "🍽️";
    const selectedClass = isSelected ? "is-selected" : "";

    const html = `
      <div class="restaurant-map-pin ${selectedClass}" role="button" tabindex="0" aria-label="${escapeHtml(restaurant.name)}, rated ${rating} out of 5 stars">
        <span class="pin-emoji">${escapeHtml(emoji)}</span>
        <span class="pin-rating">★ ${rating}</span>
      </div>
      <div class="pin-pointer ${selectedClass}"></div>
    `;

    return L.divIcon({
      className: "restaurant-map-pin-container",
      html: html,
      iconSize: [64, 46],
      iconAnchor: [32, 46],
      popupAnchor: [0, -46]
    });
  }

  /**
   * Builds the popup card DOM safely using textContent to prevent XSS.
   */
  function createRestaurantPopupElement(restaurant, isIllustrative) {
    const card = document.createElement("div");
    card.className = "map-popup-card";

    // Prevent map dragging / zoom clicks when interacting with the popup
    L.DomEvent.disableClickPropagation(card);

    // Restaurant photo header (if usable image URL exists)
    const imageUrl = typeof window.resolveRestaurantImageUrl === "function"
      ? window.resolveRestaurantImageUrl(restaurant.image)
      : restaurant.image;

    if (imageUrl && typeof imageUrl === "string" && imageUrl.trim()) {
      const photoContainer = document.createElement("div");
      photoContainer.className = "map-popup-photo";

      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = restaurant.name ? `${restaurant.name} photo` : "Restaurant photo";
      img.loading = "lazy";
      img.onerror = function () {
        photoContainer.remove();
      };

      photoContainer.appendChild(img);
      card.appendChild(photoContainer);
    }

    const body = document.createElement("div");
    body.className = "map-popup-body";

    // Title & Emoji
    const headerRow = document.createElement("div");
    headerRow.className = "map-popup-header";

    const emojiSpan = document.createElement("span");
    emojiSpan.className = "map-popup-emoji";
    emojiSpan.textContent = restaurant.emoji || "🍽️";

    const titleEl = document.createElement("h3");
    titleEl.className = "map-popup-title";
    titleEl.textContent = restaurant.name || "Restaurant";

    headerRow.append(emojiSpan, titleEl);
    body.appendChild(headerRow);

    // Badges / Meta row (Cuisine, Vibe, Budget)
    const metaRow = document.createElement("div");
    metaRow.className = "map-popup-meta";

    if (restaurant.cuisine) {
      const cuisineBadge = document.createElement("span");
      cuisineBadge.className = "map-popup-pill";
      cuisineBadge.textContent = restaurant.cuisine;
      metaRow.appendChild(cuisineBadge);
    }

    if (restaurant.vibe) {
      const vibeBadge = document.createElement("span");
      vibeBadge.className = "map-popup-pill map-popup-vibe-pill";
      vibeBadge.textContent = `${formatVibeText(restaurant.vibe)} Vibe`;
      metaRow.appendChild(vibeBadge);
    }

    const priceBadge = document.createElement("span");
    priceBadge.className = "map-popup-price";
    priceBadge.textContent = `₹${Number(restaurant.budget || 0)} / meal`;
    metaRow.appendChild(priceBadge);

    body.appendChild(metaRow);

    // Rating & Review count row
    const ratingRow = document.createElement("div");
    ratingRow.className = "map-popup-rating-row";

    const starsBadge = document.createElement("span");
    starsBadge.className = "map-popup-stars";
    const ratingVal = Number(restaurant.rating || 0).toFixed(1);
    starsBadge.textContent = `⭐ ${ratingVal} / 5.0`;

    const reviews = Array.isArray(restaurant.reviews) ? restaurant.reviews : [];
    const reviewCountSpan = document.createElement("span");
    reviewCountSpan.className = "map-popup-review-count";
    reviewCountSpan.textContent = reviews.length === 1 ? "(1 review)" : `(${reviews.length} reviews)`;

    ratingRow.append(starsBadge, reviewCountSpan);
    body.appendChild(ratingRow);

    // Review Excerpt
    if (reviews.length > 0 && reviews[0] && reviews[0].comment) {
      const excerptBox = document.createElement("blockquote");
      excerptBox.className = "map-popup-review-excerpt";

      const excerptText = document.createElement("p");
      excerptText.className = "map-excerpt-text";
      excerptText.textContent = `“${reviews[0].comment}”`;

      const excerptAuthor = document.createElement("cite");
      excerptAuthor.className = "map-excerpt-author";
      excerptAuthor.textContent = `— ${reviews[0].user || "Verified Customer"}`;

      excerptBox.append(excerptText, excerptAuthor);
      body.appendChild(excerptBox);
    } else {
      const noReviews = document.createElement("p");
      noReviews.className = "map-popup-no-reviews";
      noReviews.textContent = "No customer reviews yet.";
      body.appendChild(noReviews);
    }

    // Address & location note
    const addressRow = document.createElement("p");
    addressRow.className = "map-popup-address";
    const addr = (restaurant.location && restaurant.location.address) || "Downtown Neighborhood";
    addressRow.textContent = `📍 ${addr}`;

    if (isIllustrative) {
      const illustrativeNote = document.createElement("span");
      illustrativeNote.className = "map-popup-illustrative-tag";
      illustrativeNote.textContent = " (Illustrative pin)";
      illustrativeNote.title = "Sample map coordinate used for demonstration";
      addressRow.appendChild(illustrativeNote);
    }

    body.appendChild(addressRow);

    // Action button: View Details (opens existing restaurant details view)
    const actionRow = document.createElement("div");
    actionRow.className = "map-popup-actions";

    const detailsBtn = document.createElement("a");
    detailsBtn.className = "btn btn-sm btn-primary map-popup-detail-btn";
    detailsBtn.href = `explore-restaurants.html?id=${encodeURIComponent(restaurant.id)}`;
    detailsBtn.textContent = "View Details ✨";
    detailsBtn.setAttribute("role", "button");
    detailsBtn.setAttribute("aria-label", `View complete details and menu for ${restaurant.name}`);

    actionRow.appendChild(detailsBtn);
    body.appendChild(actionRow);

    card.appendChild(body);
    return card;
  }

  /**
   * Initializes the Leaflet Map instance
   */
  function initLeafletMap() {
    const mapElement = document.getElementById("map");
    if (!mapElement || typeof L === "undefined") return;

    if (leafletMapInstance !== null) {
      leafletMapInstance.remove();
      leafletMapInstance = null;
      mapMarkersGroup = null;
      activeMarkersMap.clear();
    }

    // Centered around New Delhi, India (approx. 28.6139, 77.2090)
    leafletMapInstance = L.map("map", {
      center: [28.6139, 77.2090],
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: true
    });

    // Standard OpenStreetMap street tiles with required attribution
    const tileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
    });

    tileLayer.on("tileerror", function () {
      showOfflineBanner(true);
    });

    tileLayer.addTo(leafletMapInstance);

    mapMarkersGroup = L.layerGroup().addTo(leafletMapInstance);

    // Watch for window resize and container visibility changes
    window.addEventListener("resize", function () {
      if (leafletMapInstance) {
        leafletMapInstance.invalidateSize();
      }
    });

    if (window.ResizeObserver) {
      const observer = new ResizeObserver(function () {
        if (leafletMapInstance) {
          leafletMapInstance.invalidateSize();
        }
      });
      observer.observe(mapElement);
    }
  }

  /**
   * Plots custom markers for all provided restaurants
   */
  function plotRestaurantMapMarkers(restaurants) {
    if (!leafletMapInstance || !mapMarkersGroup) return;

    mapMarkersGroup.clearLayers();
    activeMarkersMap.clear();

    if (!restaurants || restaurants.length === 0) {
      updateStatusPill("No restaurants to display");
      return;
    }

    const latLngList = [];

    restaurants.forEach(function (restaurant, index) {
      const coords = getRestaurantCoordinates(restaurant, index);
      const latLng = [coords.lat, coords.lng];
      latLngList.push(latLng);

      const icon = createCustomMarkerIcon(restaurant, false);

      const marker = L.marker(latLng, {
        icon: icon,
        title: restaurant.name || "Restaurant",
        alt: `${restaurant.name || "Restaurant"} marker`,
        keyboard: true
      });

      const popupContent = createRestaurantPopupElement(restaurant, coords.isIllustrative);

      marker.bindPopup(popupContent, {
        minWidth: 260,
        maxWidth: 300,
        className: "restaurant-leaflet-popup"
      });

      marker.on("click", function () {
        highlightMarker(restaurant.id);
      });

      marker.on("popupclose", function () {
        if (selectedMarkerId === String(restaurant.id)) {
          unhighlightAllMarkers();
        }
      });

      mapMarkersGroup.addLayer(marker);

      activeMarkersMap.set(String(restaurant.id), {
        marker: marker,
        restaurant: restaurant,
        coords: coords
      });
    });

    if (latLngList.length > 0) {
      initialBounds = L.latLngBounds(latLngList);
      leafletMapInstance.fitBounds(initialBounds, {
        padding: [50, 50],
        maxZoom: 15
      });
    }

    updateStatusPill(`Showing all ${restaurants.length} restaurants`);
  }

  /**
   * Highlights a marker visually and opens its popup
   */
  function highlightMarker(restaurantId) {
    const id = String(restaurantId);
    selectedMarkerId = id;

    activeMarkersMap.forEach(function (item, key) {
      const isSelected = key === id;
      item.marker.setIcon(createCustomMarkerIcon(item.restaurant, isSelected));
      if (isSelected) {
        item.marker.setZIndexOffset(1000);
      } else {
        item.marker.setZIndexOffset(0);
      }
    });
  }

  /**
   * Unhighlights all markers back to normal state
   */
  function unhighlightAllMarkers() {
    selectedMarkerId = null;
    activeMarkersMap.forEach(function (item) {
      item.marker.setIcon(createCustomMarkerIcon(item.restaurant, false));
      item.marker.setZIndexOffset(0);
    });
  }

  /**
   * Centers the map on a given restaurant, highlights it, and opens its popup
   */
  function focusRestaurantOnMap(restaurantId) {
    const item = activeMarkersMap.get(String(restaurantId));
    if (!item || !leafletMapInstance) return;

    highlightMarker(restaurantId);
    leafletMapInstance.setView([item.coords.lat, item.coords.lng], 16, {
      animate: true,
      duration: 0.5
    });

    setTimeout(function () {
      item.marker.openPopup();
    }, 250);
  }

  /**
   * UI Helpers
   */
  function updateStatusPill(text) {
    const pill = document.getElementById("map-status-pill");
    if (pill) pill.textContent = text;
  }

  function showLoading(show) {
    const overlay = document.getElementById("map-loading-overlay");
    if (overlay) overlay.classList.toggle("hidden", !show);
  }

  function showError(message) {
    const overlay = document.getElementById("map-error-overlay");
    const msgEl = document.getElementById("map-error-msg");
    if (msgEl && message) msgEl.textContent = message;
    if (overlay) overlay.classList.remove("hidden");
  }

  function hideError() {
    const overlay = document.getElementById("map-error-overlay");
    if (overlay) overlay.classList.add("hidden");
  }

  function showOfflineBanner(show) {
    const banner = document.getElementById("map-offline-banner");
    if (banner) banner.classList.toggle("hidden", !show);
  }

  /**
   * Search functionality within the map page
   */
  function setupMapSearch() {
    const input = document.getElementById("map-search-input");
    const resultsContainer = document.getElementById("map-search-results");
    const clearBtn = document.getElementById("map-search-clear");
    const resetBtn = document.getElementById("map-reset-view-btn");

    if (!input || !resultsContainer) return;

    function handleSearch() {
      const query = input.value.trim().toLowerCase();
      clearBtn.classList.toggle("hidden", !query);

      resultsContainer.replaceChildren();

      if (!query) {
        resultsContainer.classList.add("hidden");
        // Show all markers in group
        activeMarkersMap.forEach(function (item) {
          if (!mapMarkersGroup.hasLayer(item.marker)) {
            mapMarkersGroup.addLayer(item.marker);
          }
        });
        unhighlightAllMarkers();
        const allList = getLoadedRestaurants();
        updateStatusPill(`Showing all ${allList.length} restaurants`);
        return;
      }

      // Filter locally on the already-loaded restaurant dataset
      const allList = getLoadedRestaurants();
      const matches = allList.filter(function (spot) {
        const searchable = [
          spot.name,
          spot.cuisine,
          spot.vibe,
          spot.description,
          spot.location && spot.location.address
        ].concat(spot.tags || [], (spot.menu || []).map(function (d) { return d.name; }));

        return searchable.some(function (val) {
          return typeof val === "string" && val.toLowerCase().includes(query);
        });
      });

      // Update visible map markers to reflect matches
      const matchingIds = new Set(matches.map(function (m) { return String(m.id); }));
      const matchingCoords = [];

      activeMarkersMap.forEach(function (item, key) {
        if (matchingIds.has(key)) {
          if (!mapMarkersGroup.hasLayer(item.marker)) {
            mapMarkersGroup.addLayer(item.marker);
          }
          matchingCoords.push([item.coords.lat, item.coords.lng]);
        } else {
          if (mapMarkersGroup.hasLayer(item.marker)) {
            mapMarkersGroup.removeLayer(item.marker);
          }
        }
      });

      if (matches.length === 0) {
        const noResult = document.createElement("div");
        noResult.className = "map-search-no-results";
        noResult.textContent = `No restaurants found matching “${input.value.trim()}”`;
        resultsContainer.appendChild(noResult);
        updateStatusPill(`No restaurants match “${input.value.trim()}”`);
      } else {
        updateStatusPill(`Found ${matches.length} matching restaurant${matches.length === 1 ? "" : "s"}`);

        matches.slice(0, 7).forEach(function (spot) {
          const itemBtn = document.createElement("button");
          itemBtn.type = "button";
          itemBtn.className = "map-search-result-item";
          itemBtn.setAttribute("role", "option");

          const emojiSpan = document.createElement("span");
          emojiSpan.className = "search-item-emoji";
          emojiSpan.textContent = spot.emoji || "🍽️";

          const infoDiv = document.createElement("div");
          infoDiv.className = "search-item-info";

          const titleSpan = document.createElement("span");
          titleSpan.className = "search-item-name";
          titleSpan.textContent = spot.name;

          const metaSpan = document.createElement("span");
          metaSpan.className = "search-item-meta";
          metaSpan.textContent = `${spot.cuisine || "Cuisine"} • ⭐ ${Number(spot.rating || 0).toFixed(1)}`;

          infoDiv.append(titleSpan, metaSpan);
          itemBtn.append(emojiSpan, infoDiv);

          itemBtn.addEventListener("click", function () {
            input.value = spot.name;
            resultsContainer.classList.add("hidden");
            clearBtn.classList.remove("hidden");
            // Ensure this marker is present in the group
            const item = activeMarkersMap.get(String(spot.id));
            if (item && !mapMarkersGroup.hasLayer(item.marker)) {
              mapMarkersGroup.addLayer(item.marker);
            }
            focusRestaurantOnMap(spot.id);
          });

          resultsContainer.appendChild(itemBtn);
        });

        // Fit bounds to matching results
        if (matchingCoords.length > 0 && leafletMapInstance) {
          const matchBounds = L.latLngBounds(matchingCoords);
          leafletMapInstance.fitBounds(matchBounds, {
            padding: [40, 40],
            maxZoom: 15
          });
        }
      }

      resultsContainer.classList.remove("hidden");
    }

    input.addEventListener("input", handleSearch);

    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        resultsContainer.classList.add("hidden");
      }
    });

    clearBtn.addEventListener("click", function () {
      input.value = "";
      clearBtn.classList.add("hidden");
      resultsContainer.classList.add("hidden");
      resultsContainer.replaceChildren();

      // Restore all markers
      activeMarkersMap.forEach(function (item) {
        if (!mapMarkersGroup.hasLayer(item.marker)) {
          mapMarkersGroup.addLayer(item.marker);
        }
      });
      unhighlightAllMarkers();

      if (initialBounds && leafletMapInstance) {
        leafletMapInstance.fitBounds(initialBounds, {
          padding: [50, 50],
          maxZoom: 15
        });
      }
      updateStatusPill(`Showing all ${getLoadedRestaurants().length} restaurants`);
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        input.value = "";
        clearBtn.classList.add("hidden");
        resultsContainer.classList.add("hidden");

        activeMarkersMap.forEach(function (item) {
          if (!mapMarkersGroup.hasLayer(item.marker)) {
            mapMarkersGroup.addLayer(item.marker);
          }
        });
        unhighlightAllMarkers();

        if (initialBounds && leafletMapInstance) {
          leafletMapInstance.fitBounds(initialBounds, {
            padding: [50, 50],
            maxZoom: 15
          });
        }
        updateStatusPill(`Showing all ${getLoadedRestaurants().length} restaurants`);
      });
    }

    // Dismiss search dropdown when clicking outside
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".map-search-bar-wrap")) {
        resultsContainer.classList.add("hidden");
      }
    });
  }

  /**
   * Main loader for the Map Page
   */
  async function initRestaurantMapPage() {
    initLeafletMap();
    setupMapSearch();

    const offlineDismiss = document.getElementById("map-offline-dismiss");
    if (offlineDismiss) {
      offlineDismiss.addEventListener("click", function () {
        showOfflineBanner(false);
      });
    }

    window.addEventListener("offline", function () {
      showOfflineBanner(true);
    });

    window.addEventListener("online", function () {
      showOfflineBanner(false);
    });

    const retryBtn = document.getElementById("map-retry-btn");
    if (retryBtn) {
      retryBtn.addEventListener("click", function () {
        loadAndDisplayMapData();
      });
    }

    await loadAndDisplayMapData();
  }

  /**
   * Loads restaurant data via existing loadRestaurants() and plots them
   */
  async function loadAndDisplayMapData() {
    showLoading(true);
    hideError();

    try {
      let data = [];
      if (typeof loadRestaurants === "function") {
        data = await loadRestaurants();
      } else if (typeof window.loadRestaurants === "function") {
        data = await window.loadRestaurants();
      } else {
        throw new Error("Restaurant data helper is unavailable.");
      }

      const listToPlot = Array.isArray(data) && data.length > 0 ? data : getLoadedRestaurants();
      plotRestaurantMapMarkers(listToPlot);

      if (leafletMapInstance) {
        leafletMapInstance.invalidateSize();
      }

      // Check if URL specifies a target restaurant ID: map.html?id=...
      const urlParams = new URLSearchParams(window.location.search);
      const targetId = urlParams.get("id");
      if (targetId && activeMarkersMap.has(String(targetId))) {
        focusRestaurantOnMap(targetId);
      }
    } catch (err) {
      showError(err.message || "Could not connect to the restaurant service. Check that the backend is running.");
      updateStatusPill("Error loading restaurants");
    } finally {
      showLoading(false);
    }
  }

  // Self-boot if on the map page
  document.addEventListener("DOMContentLoaded", function () {
    const mapElement = document.getElementById("map");
    // Only execute on pages containing the #map element and where Leaflet is loaded
    if (mapElement && typeof L !== "undefined") {
      initRestaurantMapPage();
    }
  });

  // Expose key helpers globally for flexibility and backward compatibility
  window.initLeafletMap = initLeafletMap;
  window.plotRestaurantMapMarkers = plotRestaurantMapMarkers;
  window.focusRestaurantOnMap = focusRestaurantOnMap;
  window.getRestaurantCoordinates = getRestaurantCoordinates;

})(window, document);
