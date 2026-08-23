/* ==========================================================================
   js/map.js
   Topic Coverage:
   - Leaflet.js Map Initialization & Marker Plotting
   - Promise Pattern 1: Explicit .then().then().catch() Promise Chaining
   - Promise Pattern 2: async/await with try/catch
   - Basic Error Handling & Fallback UI
   ========================================================================== */

let leafletMapInstance = null;
let mapMarkersGroup = null;

/**
 * Initializes Leaflet.js Map centered on mock coordinates
 */
function initLeafletMap() {
  const mapElement = document.getElementById("map");
  if (!mapElement) return;

  // Prevent re-initialization error if map already exists
  if (leafletMapInstance !== null) {
    leafletMapInstance.remove();
  }

  // Leaflet Map Initialization centered on NYC area (40.718, -74.000)
  leafletMapInstance = L.map("map").setView([40.718, -74.000], 13);

  // Add OpenStreetMap tile layer (Free, no API key required)
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(leafletMapInstance);

  // Initialize marker group layer
  mapMarkersGroup = L.layerGroup().addTo(leafletMapInstance);

  // Demonstrate Map Data Fetch Pattern 1 (.then chaining)
  fetchMapMetadataWithPromises();

  // Demonstrate Map Data Fetch Pattern 2 (async/await)
  fetchMapGeocodeDataAsync();
}

/**
 * Plot markers on map from restaurant dataset
 * @param {Array} restaurants 
 */
function plotRestaurantMapMarkers(restaurants) {
  if (!leafletMapInstance || !mapMarkersGroup) return;

  // Clear existing markers
  mapMarkersGroup.clearLayers();

  if (!restaurants || restaurants.length === 0) return;

  // Loop through dataset and add Leaflet markers
  restaurants.forEach(function (spot) {
    if (spot.location && spot.location.lat && spot.location.lng) {
      const marker = L.marker([spot.location.lat, spot.location.lng]);

      // Bind popup window HTML
      const popupHTML = `
        <div style="font-family: 'Outfit', sans-serif; text-align: center;">
          <h3 style="font-family: 'Fredoka', cursive; font-size: 1.1rem; margin-bottom: 4px;">${spot.emoji} ${spot.name}</h3>
          <p style="margin: 0; font-size: 0.85rem; color: #5f7078;">${spot.cuisine} • $${spot.budget}</p>
          <p style="margin: 4px 0 0 0; font-size: 0.85rem; font-weight: bold; color: #2a9d8f;">⭐ ${spot.rating} / 5.0</p>
        </div>
      `;

      marker.bindPopup(popupHTML);
      mapMarkersGroup.addLayer(marker);
    }
  });

  // Automatically adjust map boundaries to fit visible markers
  if (restaurants.length > 0) {
    const coords = restaurants
      .filter(r => r.location && r.location.lat && r.location.lng)
      .map(r => [r.location.lat, r.location.lng]);

    if (coords.length > 0) {
      const bounds = L.latLngBounds(coords);
      leafletMapInstance.fitBounds(bounds, { padding: [40, 40] });
    }
  }
}

/**
 * FETCH PATTERN 1: Explicit .then().then().catch() Promise Chaining
 * Demonstrates: Standard Promise consumption & error handling
 */
function fetchMapMetadataWithPromises() {
  console.log("🌐 [Pattern 1] Fetching map tile info using .then().then().catch() Promise chain...");

  // Fetch OpenStreetMap tile server JSON metadata
  fetch("https://nominatim.openstreetmap.org/status.php?format=json")
    .then(function (response) {
      // Check HTTP response status
      if (!response.ok) {
        throw new Error("HTTP Status Error: " + response.status);
      }
      // Return JSON promise
      return response.json();
    })
    .then(function (data) {
      console.log("✅ [Pattern 1 Success] OpenStreetMap Tile Server Status:", data);
    })
    .catch(function (error) {
      console.warn("⚠️ [Pattern 1 Error Handling Catch]:", error.message);
    });
}

/**
 * FETCH PATTERN 2: async/await with try/catch
 * Demonstrates: Modern async function syntax & try-catch block
 */
async function fetchMapGeocodeDataAsync() {
  console.log("🌐 [Pattern 2] Fetching map geocode info using async/await...");

  try {
    const url = "https://nominatim.openstreetmap.org/search?format=json&q=New+York+City";
    
    // Await fetch response
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Geocoding HTTP error! Status: ${response.status}`);
    }

    // Await json parsing
    const data = await response.json();
    console.log("✅ [Pattern 2 Success] Async/Await Geocode Result Sample:", data[0] ? data[0].display_name : "No result");

  } catch (err) {
    // Basic Error Handling
    console.warn("⚠️ [Pattern 2 Error Handling try/catch]:", err.message);
  }
}
