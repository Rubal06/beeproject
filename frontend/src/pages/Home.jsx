import { useEffect, useState } from "react";
import { useAuth } from "../context/useAuth";
import { useFavorites } from "../context/useFavorites";
import RestaurantGrid from "../components/RestaurantGrid";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getApiError } from "../services/api";
import { getRestaurants, getOwnedRestaurants, createRestaurant, updateRestaurant, uploadRestaurantImage } from "../services/restaurantService";

const vibes = [
  ["all", "🌈 All Vibes"], ["spicy", "🌶️ Spicy"], ["chill", "🍵 Chill"],
  ["party", "🎉 Party"], ["romantic", "🍝 Romantic"], ["quick", "⚡ Quick"], ["fancy", "✨ Fancy"]
];

export default function Home() {
  const { user } = useAuth();
  const { favorites, error: favoritesError, loading: favoritesLoading } = useFavorites();
  const [restaurants, setRestaurants] = useState([]);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("200");
  const [vibe, setVibe] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("rating");
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [owned, setOwned] = useState([]);
  const [ownerDrafts, setOwnerDrafts] = useState({});
  const [dishDrafts, setDishDrafts] = useState({});
  const [ownerMessage, setOwnerMessage] = useState("");
  const [newRestaurant, setNewRestaurant] = useState({ name: "", cuisine: "", vibe: "chill", budget: "" });
  const [showFavorites, setShowFavorites] = useState(false);

  useEffect(() => {
    let active = true;
    getRestaurants()
      .then((items) => { if (active) setRestaurants(items); })
      .catch((err) => { if (active) setError(getApiError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (user?.role !== "owner") return;
    getOwnedRestaurants()
      .then((items) => { if (active) setOwned(items); })
      .catch((err) => { if (active) setError(getApiError(err)); });
    return () => { active = false; };
  }, [user]);

  const findMatches = (event) => {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Name must contain at least 2 characters."); return; }
    const value = Number(budget);
    if (!Number.isFinite(value) || value < 10 || value > 5000) { setError("Budget must be between ₹10 and ₹5,000."); return; }
    setError("");
    setStarted(true);
  };

  let matches = restaurants.filter((restaurant) =>
    (vibe === "all" || restaurant.vibe === vibe) &&
    Number(restaurant.budget || 0) <= Number(budget || 5000)
  );
  if (search.trim()) {
    const query = search.toLowerCase();
    matches = matches.filter((restaurant) => [restaurant.name, restaurant.cuisine, restaurant.vibe, restaurant.description]
      .some((value) => String(value || "").toLowerCase().includes(query)));
  }
  matches = [...matches].sort((a, b) => sort === "budget-asc"
    ? a.budget - b.budget
    : sort === "budget-desc"
      ? b.budget - a.budget
      : b.rating - a.rating);

  const saveOwnerRestaurant = async (restaurant, event) => {
    event.preventDefault();
    try {
      const draft = ownerDrafts[restaurant.id] || { description: restaurant.description || "", budget: String(restaurant.budget) };
      await updateRestaurant(restaurant.id, { description: draft.description, budget: Number(draft.budget) });
      setRestaurants(await getRestaurants());
      setOwned(await getOwnedRestaurants());
      setOwnerMessage(`${restaurant.name} was updated.`);
    } catch (err) {
      setOwnerMessage(getApiError(err));
    }
  };

  const uploadImage = async (restaurant, event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.image.files[0];
    if (!file) return;
    try {
      await uploadRestaurantImage(restaurant.id, file);
      setOwned(await getOwnedRestaurants());
      setOwnerMessage(`Image uploaded for ${restaurant.name}.`);
    } catch (err) {
      setOwnerMessage(getApiError(err));
    }
  };

  const addDish = async (restaurant, event) => {
    event.preventDefault();
    const draft = dishDrafts[restaurant.id] || { name: "", price: "" };
    if (!draft.name.trim() || !Number.isFinite(Number(draft.price)) || Number(draft.price) < 0) {
      setOwnerMessage("Enter a dish name and a valid non-negative price.");
      return;
    }
    const existing = restaurant.dishes?.length ? restaurant.dishes : restaurant.menu || [];
    const dishes = [...existing, { name: draft.name.trim(), price: Number(draft.price) }];
    try {
      await updateRestaurant(restaurant.id, { dishes, menu: dishes });
      setOwned(await getOwnedRestaurants());
      setOwnerDrafts((current) => ({ ...current }));
      setDishDrafts((current) => ({ ...current, [restaurant.id]: { name: "", price: "" } }));
      setOwnerMessage(`Dish added to ${restaurant.name}.`);
    } catch (err) {
      setOwnerMessage(getApiError(err));
    }
  };

  const createOwnerRestaurant = async (event) => {
    event.preventDefault();
    const budgetValue = Number(newRestaurant.budget);
    if (!Number.isFinite(budgetValue) || budgetValue < 0) {
      setOwnerMessage("Enter a valid non-negative restaurant budget.");
      return;
    }
    try {
      await createRestaurant({
        name: newRestaurant.name.trim(),
        cuisine: newRestaurant.cuisine.trim(),
        vibe: newRestaurant.vibe,
        budget: budgetValue,
        rating: 0,
        location: { lat: 0, lng: 0, address: "" },
        dishes: [],
        menu: []
      });
      setOwned(await getOwnedRestaurants());
      setNewRestaurant({ name: "", cuisine: "", vibe: "chill", budget: "" });
      setOwnerMessage("Restaurant created.");
    } catch (err) {
      setOwnerMessage(getApiError(err));
    }
  };

  return (
    <>
      <section className="hero-banner">
        <div className="hero-content">
          <div className="hero-headline-wrap">
            <h1 className="hero-headline">
              <span className="hero-line hero-line-1">Good food is</span>
              <span className="hero-line hero-line-2">just a search away</span>
            </h1>
          </div>
        </div>
      </section>

      <section id="filter-section" className="filter-section">
        <div className="login-container">
          <h2 className="login-title">Find Your Food Vibe 🎯</h2>
          <p className="login-subtitle">Set your mood and budget to discover amazing spots nearby.</p>
          <ErrorMessage message={error} />
          <form onSubmit={findMatches}>
            <div className="form-group">
              <label className="form-label" htmlFor="username">Your Name / Handle</label>
              <input id="username" className="form-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. AlexFoodie" required />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="budget">Max Budget per Meal (₹)</label>
              <input id="budget" className="form-input" type="number" min="10" max="5000" value={budget} onChange={(event) => setBudget(event.target.value)} required />
            </div>
            <div className="form-group">
              <label className="form-label">Choose Initial Food Vibe</label>
              <div className="vibe-pills-container">
                {vibes.map(([value, label]) => (
                  <label key={value}>
                    <input type="radio" name="vibe" value={value} checked={vibe === value} onChange={(event) => setVibe(event.target.value)} className="vibe-pill-radio" />
                    <span className="vibe-pill-label">{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Start Exploring Matches 🚀</button>
          </form>
        </div>
      </section>

      <section className="results-section">
        <ErrorMessage message={favoritesError} />
        {user && (
          <div className="favorites-toolbar">
            <button type="button" className="btn btn-secondary" onClick={() => setShowFavorites(!showFavorites)}>
              {showFavorites ? "Browse Matches" : favoritesLoading ? "Loading Saved Restaurants..." : `Saved Restaurants (${favorites.length})`}
            </button>
          </div>
        )}
        {loading ? <Loading text="Loading restaurants..." /> : (
          showFavorites ? (
            favoritesLoading
              ? <Loading text="Loading saved restaurants..." />
              : favorites.length
                ? <RestaurantGrid restaurants={favorites} />
                : <div className="results-empty-state"><h3>No saved restaurants yet.</h3><p>Use the heart on a restaurant card to save it.</p></div>
          ) : started ? (
            <>
              <div className="form-group" style={{ maxWidth: 800, margin: "0 auto 24px" }}>
                <input className="form-input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search restaurants, cuisine, or vibe..." />
                <select className="form-select" value={sort} onChange={(event) => setSort(event.target.value)} style={{ marginTop: 10 }}>
                  <option value="rating">Sort by rating</option>
                  <option value="budget-asc">Budget: low to high</option>
                  <option value="budget-desc">Budget: high to low</option>
                </select>
              </div>
              {matches.length ? (
                <RestaurantGrid restaurants={matches} />
              ) : (
                <div className="results-empty-state"><div className="empty-state-emoji">🙈</div><h3>No Matches Found!</h3><p>Try adjusting the vibe or budget.</p></div>
              )}
            </>
          ) : (
            <div className="results-empty-state"><div className="empty-state-emoji">🍽️</div><h3>Discover Your Food Matches</h3><p>Set your vibe and budget above to see matches.</p></div>
          )
        )}
      </section>

      {user?.role === "owner" && (
        <section className="owner-dashboard-section">
          <div className="owner-dashboard-container">
            <div className="owner-dashboard-header">
              <h2 className="owner-dashboard-title">Owner Management Dashboard</h2>
              <p className="owner-dashboard-subtitle">Manage your restaurants and dishes.</p>
            </div>
            <ErrorMessage message={ownerMessage} />
            <form className="owner-restaurant-card owner-panel" onSubmit={createOwnerRestaurant}>
              <h3 className="owner-panel-title">Add a Restaurant</h3>
              <div className="form-group">
                <label className="form-label" htmlFor="new-restaurant-name">Restaurant name</label>
                <input id="new-restaurant-name" className="form-input" value={newRestaurant.name} onChange={(event) => setNewRestaurant({ ...newRestaurant, name: event.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="new-restaurant-cuisine">Cuisine</label>
                <input id="new-restaurant-cuisine" className="form-input" value={newRestaurant.cuisine} onChange={(event) => setNewRestaurant({ ...newRestaurant, cuisine: event.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="new-restaurant-vibe">Vibe</label>
                <select id="new-restaurant-vibe" className="form-select" value={newRestaurant.vibe} onChange={(event) => setNewRestaurant({ ...newRestaurant, vibe: event.target.value })}>
                  {vibes.filter(([value]) => value !== "all").map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="new-restaurant-budget">Average budget (₹)</label>
                <input id="new-restaurant-budget" className="form-input" type="number" min="0" value={newRestaurant.budget} onChange={(event) => setNewRestaurant({ ...newRestaurant, budget: event.target.value })} required />
              </div>
              <button className="btn btn-primary" type="submit">Create Restaurant</button>
            </form>
            {owned.map((restaurant) => (
              <article key={restaurant.id} className="owner-restaurant-card">
                <div className="owner-card-header">
                  <div><h3 className="owner-rest-name">{restaurant.name}</h3><p>{restaurant.cuisine} · {restaurant.vibe}</p></div>
                  <div className="owner-rating-score">⭐ {Number(restaurant.rating || 0).toFixed(1)} / 5</div>
                </div>
                <div className="owner-card-body">
                  <form className="owner-panel" onSubmit={(event) => saveOwnerRestaurant(restaurant, event)}>
                    <h4 className="owner-panel-title">Edit Restaurant</h4>
                    <textarea name="description" className="form-input owner-textarea" value={(ownerDrafts[restaurant.id] || { description: restaurant.description || "" }).description} onChange={(event) => setOwnerDrafts({ ...ownerDrafts, [restaurant.id]: { description: event.target.value, budget: (ownerDrafts[restaurant.id] || { budget: String(restaurant.budget) }).budget } })} />
                    <input name="budget" className="form-input" type="number" min="0" max="5000" value={(ownerDrafts[restaurant.id] || { budget: String(restaurant.budget) }).budget} onChange={(event) => setOwnerDrafts({ ...ownerDrafts, [restaurant.id]: { description: (ownerDrafts[restaurant.id] || { description: restaurant.description || "" }).description, budget: event.target.value } })} />
                    <button className="btn btn-secondary" type="submit">Save Changes</button>
                  </form>
                  <form className="owner-panel" onSubmit={(event) => uploadImage(restaurant, event)}>
                    <h4 className="owner-panel-title">Restaurant Image</h4>
                    <input name="image" className="form-input" type="file" accept="image/jpeg,image/png,image/webp,image/gif" />
                    <button className="btn btn-secondary" type="submit">Upload Image</button>
                  </form>
                  <form className="owner-panel" onSubmit={(event) => addDish(restaurant, event)}>
                    <h4 className="owner-panel-title">Dishes &amp; Menu</h4>
                    <input className="form-input" placeholder="Dish name" value={(dishDrafts[restaurant.id] || { name: "", price: "" }).name} onChange={(event) => setDishDrafts({ ...dishDrafts, [restaurant.id]: { ...(dishDrafts[restaurant.id] || { name: "", price: "" }), name: event.target.value } })} required />
                    <input className="form-input" type="number" min="0" placeholder="Price (₹)" value={(dishDrafts[restaurant.id] || { name: "", price: "" }).price} onChange={(event) => setDishDrafts({ ...dishDrafts, [restaurant.id]: { ...(dishDrafts[restaurant.id] || { name: "", price: "" }), price: event.target.value } })} required />
                    <button className="btn btn-primary" type="submit">Add Dish</button>
                    <ul className="owner-dishes-list">
                      {(restaurant.dishes?.length ? restaurant.dishes : restaurant.menu || []).map((dish, index) => <li className="owner-dish-item" key={`${dish.name}-${index}`}><span>{dish.name}</span><span>₹{dish.price}</span></li>)}
                    </ul>
                  </form>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
