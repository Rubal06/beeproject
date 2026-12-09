import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/useAuth";
import { useFavorites } from "../context/useFavorites";
import { resolveImageUrl } from "../services/api";
import ErrorMessage from "./ErrorMessage";

export default function RestaurantCard({ restaurant }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favorites, toggleFavorite, error: favoritesError } = useFavorites();
  const [actionError, setActionError] = useState("");
  const id = String(restaurant.id);
  const isFavorite = favorites.some((item) => String(item.id) === id);
  const image = resolveImageUrl(restaurant.image);

  const openDetails = () => navigate(`/restaurant/${encodeURIComponent(id)}`);

  const onFavorite = async (event) => {
    event.stopPropagation();
    setActionError("");
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      await toggleFavorite(id);
    } catch (error) {
      setActionError(error.response?.data?.error?.message || error.message);
    }
  };

  const style = image ? {
    backgroundImage: `linear-gradient(rgba(38,70,83,.48), rgba(38,70,83,.48)), url("${image}")`,
    backgroundSize: "cover",
    backgroundPosition: "center"
  } : undefined;

  return (
    <article
      className={`restaurant-card ${restaurant.colorClass || "card-teal"} ${restaurant.sizeClass || ""} ${image ? "has-photo" : ""}`}
      style={style}
      onClick={openDetails}
      role="link"
      tabIndex={0}
      onKeyDown={(event) => { if (event.key === "Enter") openDetails(); }}
    >
      <div>
        <div className="card-header">
          <div className="card-emoji">{restaurant.emoji || "🍽️"}</div>
          <button type="button" className={`fav-btn ${isFavorite ? "is-fav" : ""}`} onClick={onFavorite} aria-label="Toggle favorite">
            {isFavorite ? "❤️" : "🤍"}
          </button>
        </div>
        <span className="card-vibe-tag">{restaurant.vibe}</span>
        <h3 className="card-title">{restaurant.name}</h3>
        <div className="card-meta"><span>🍴 {restaurant.cuisine}</span><span>⭐ {Number(restaurant.rating || 0).toFixed(1)}</span></div>
        <p className="card-desc">{restaurant.description}</p>
      </div>
      <div className="card-footer">
        <span className="card-price">₹{Number(restaurant.budget || 0)} / meal</span>
        <button type="button" className="btn btn-sm" onClick={(event) => { event.stopPropagation(); openDetails(); }}>View Details ✨</button>
      </div>
      <ErrorMessage message={actionError || favoritesError} />
    </article>
  );
}
