let leafletMapInstance = null;
let mapMarkersGroup = null;

function initLeafletMap() {
  const mapElement = document.getElementById("map");
  if (!mapElement) return;

  if (leafletMapInstance !== null) {
    leafletMapInstance.remove();
  }

  leafletMapInstance = L.map("map").setView([40.718, -74.000], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(leafletMapInstance);

  mapMarkersGroup = L.layerGroup().addTo(leafletMapInstance);

  fetchMapMetadataWithPromises();
  fetchMapGeocodeDataAsync();
}

function plotRestaurantMapMarkers(restaurants) {
  if (!leafletMapInstance || !mapMarkersGroup) return;

  mapMarkersGroup.clearLayers();

  if (!restaurants || restaurants.length === 0) return;

  restaurants.forEach(function (spot) {
    if (spot.location && spot.location.lat && spot.location.lng) {
      const marker = L.marker([spot.location.lat, spot.location.lng]);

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

function fetchMapMetadataWithPromises() {
  console.log("🌐 [Pattern 1] Fetching map tile info using .then().then().catch() Promise chain...");

  fetch("https://nominatim.openstreetmap.org/status.php?format=json")
    .then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP Status Error: " + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      console.log("✅ [Pattern 1 Success] OpenStreetMap Tile Server Status:", data);
    })
    .catch(function (error) {
      console.warn("⚠️ [Pattern 1 Error Handling Catch]:", error.message);
    });
}

async function fetchMapGeocodeDataAsync() {
  console.log("🌐 [Pattern 2] Fetching map geocode info using async/await...");

  try {
    const url = "https://nominatim.openstreetmap.org/search?format=json&q=New+York+City";
    
    const response = await fetch(url, {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`Geocoding HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    console.log("✅ [Pattern 2 Success] Async/Await Geocode Result Sample:", data[0] ? data[0].display_name : "No result");

  } catch (err) {
    console.warn("⚠️ [Pattern 2 Error Handling try/catch]:", err.message);
  }
}
