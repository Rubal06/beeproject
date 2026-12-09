import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import RestaurantGrid from "../components/RestaurantGrid";
import { getApiError } from "../services/api";
import { getRestaurants } from "../services/restaurantService";

export default function ExploreRestaurants() {
  const [params] = useSearchParams();
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const search = params.get("search") || "";
    getRestaurants(search ? { search } : {})
      .then((items) => { if (active) setRestaurants(items); })
      .catch((err) => { if (active) setError(getApiError(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params]);

  return (
    <main className="explore-main">
      <section className="explore-browse-section">
        <div className="explore-page-header">
          <h1 className="explore-page-title">Explore Restaurants 🍽️</h1>
          <p className="explore-page-subtitle">Browse every spot, then open it for menu, reviews, and ratings.</p>
        </div>
        {loading && <Loading />}
        <ErrorMessage message={error} />
        {!loading && !error && (
          restaurants.length ? (
            <RestaurantGrid restaurants={restaurants} />
          ) : <p className="empty-state">No restaurants are available yet.</p>
        )}
      </section>
    </main>
  );
}
