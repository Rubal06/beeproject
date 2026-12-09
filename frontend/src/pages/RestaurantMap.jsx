import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Link } from "react-router-dom";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getApiError, resolveImageUrl } from "../services/api";
import { getRestaurants } from "../services/restaurantService";

const demoCoordinates = [
  [28.6315, 77.2167], [28.6129, 77.2295], [28.6003, 77.2270],
  [28.5494, 77.2001], [28.6506, 77.2303], [28.6514, 77.1907],
  [28.5733, 77.2312], [28.5892, 77.2215], [28.5244, 77.2177], [28.5480, 77.1200]
];

function getCoordinates(restaurant, index) {
  const lat = Number(restaurant.location?.lat);
  const lng = Number(restaurant.location?.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= 28 && lat <= 29.2 && lng >= 76.5 && lng <= 77.8) {
    return { lat, lng, illustrative: false };
  }
  const key = String(restaurant.id || index || 0);
  let hash = 0;
  for (let position = 0; position < key.length; position += 1) {
    hash = (hash * 31 + key.charCodeAt(position)) >>> 0;
  }
  const fallback = demoCoordinates[hash % demoCoordinates.length];
  return {
    lat: Number((fallback[0] + ((hash % 7) - 3) * 0.0012).toFixed(6)),
    lng: Number((fallback[1] + (((hash >> 3) % 7) - 3) * 0.0012).toFixed(6)),
    illustrative: true
  };
}

function createPopupContent(restaurant, coordinates) {
  const wrapper = document.createElement("div");
  wrapper.className = "map-popup-card";
  const image = resolveImageUrl(restaurant.image);
  if (image) {
    const photo = document.createElement("img");
    photo.src = image;
    photo.alt = `${restaurant.name} photo`;
    photo.className = "map-popup-photo";
    wrapper.appendChild(photo);
  }

  const body = document.createElement("div");
  body.className = "map-popup-body";
  const title = document.createElement("h3");
  title.className = "map-popup-title";
  title.textContent = `${restaurant.emoji || "🍽️"} ${restaurant.name || "Restaurant"}`;
  body.appendChild(title);

  [
    `${restaurant.cuisine || "Cuisine"} · ${restaurant.vibe || "Vibe"}`,
    `⭐ ${Number(restaurant.rating || 0).toFixed(1)} · ₹${Number(restaurant.budget || 0)} / meal`,
    `📍 ${restaurant.location?.address || "Downtown"}${coordinates.illustrative ? " (Illustrative pin)" : ""}`
  ].forEach((text) => {
    const line = document.createElement("p");
    line.textContent = text;
    body.appendChild(line);
  });

  const details = document.createElement("a");
  details.className = "btn btn-sm btn-primary";
  details.href = `/restaurant/${encodeURIComponent(restaurant.id)}`;
  details.textContent = "View Details ✨";
  body.appendChild(details);
  wrapper.appendChild(body);
  return wrapper;
}

export default function RestaurantMap() {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const [restaurants, setRestaurants] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const filteredRestaurants = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return restaurants;
    return restaurants.filter((restaurant) => {
      const text = [restaurant.name, restaurant.cuisine, restaurant.vibe, restaurant.description].join(" ").toLowerCase();
      return text.includes(search);
    });
  }, [restaurants, query]);

  useEffect(() => {
    getRestaurants()
      .then(setRestaurants)
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!mapElement.current || mapInstance.current) return;
    mapInstance.current = L.map(mapElement.current).setView([28.6139, 77.209], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(mapInstance.current);
    // Leaflet owns this map element, so release it when the route unmounts.
    return () => {
      mapInstance.current?.remove();
      mapInstance.current = null;
      markers.current = [];
    };
  }, []);

  useEffect(() => {
    if (!mapInstance.current) return;
    markers.current.forEach((marker) => marker.remove());
    markers.current = [];
    const bounds = [];
    filteredRestaurants.forEach((restaurant, index) => {
      const coords = getCoordinates(restaurant, index);
      const marker = L.marker([coords.lat, coords.lng])
        .addTo(mapInstance.current)
        .bindPopup(createPopupContent(restaurant, coords));
      markers.current.push(marker);
      bounds.push([coords.lat, coords.lng]);
    });
    if (bounds.length) mapInstance.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
  }, [filteredRestaurants]);

  const resetView = () => {
    if (!mapInstance.current) return;
    setQuery("");
  };

  return (
    <main className="map-main">
      <div className="map-container-outer">
        <div className="map-page-header">
          <Link to="/explore" className="details-back-link">← Back to All Restaurants</Link>
          <h1 className="map-page-title">Find Restaurants on the Map 🗺️</h1>
          <p className="map-page-subtitle">Explore restaurant locations, ratings and reviews.</p>
          <div className="map-search-bar-wrap">
            <input className="map-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search restaurants by name, cuisine, or vibe..." />
          </div>
          <div className="map-toolbar">
            <span className="map-pill">{loading ? "Loading restaurants..." : `Showing ${filteredRestaurants.length} restaurants`}</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={resetView}>📍 Reset View</button>
          </div>
        </div>
        <div className="map-viewport-wrapper">
          {loading && <Loading />}
          <ErrorMessage message={error} />
          <div ref={mapElement} id="map" className="restaurant-leaflet-map" />
        </div>
      </div>
    </main>
  );
}
