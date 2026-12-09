import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import { getApiError, resolveImageUrl } from "../services/api";
import { getRestaurant } from "../services/restaurantService";
import { getMyReview, saveMyReview } from "../services/reviewService";

export default function RestaurantDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [detailState, setDetailState] = useState({ id: null, restaurant: null, error: "" });
  const [rating, setRating] = useState(0);
  const [reviewState, setReviewState] = useState({ id: null, userId: null, review: null, error: "" });
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getRestaurant(id)
      .then((item) => { if (active) setDetailState({ id, restaurant: item, error: "" }); })
      .catch((err) => { if (active) setDetailState({ id, restaurant: null, error: getApiError(err) }); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!user || user.role !== "customer") return undefined;
    let active = true;
    getMyReview(id)
      .then((review) => { if (active) setReviewState({ id, userId: user.id, review, error: "" }); })
      .catch((err) => { if (active) setReviewState({ id, userId: user.id, review: null, error: getApiError(err) }); });
    return () => { active = false; };
  }, [id, user]);

  const loading = detailState.id !== id;
  const restaurant = detailState.id === id ? detailState.restaurant : null;
  const error = detailState.id === id ? detailState.error : "";
  const saved = user?.role === "customer" && reviewState.id === id && reviewState.userId === user.id
    ? reviewState.review
    : null;
  const reviewError = user?.role === "customer" && reviewState.id === id && reviewState.userId === user.id
    ? reviewState.error
    : "";

  const submitRating = async (event) => {
    event.preventDefault();
    if (!user || user.role !== "customer") return;
    if (comment.trim().length > 500) { setReviewState({ ...reviewState, error: "Review comments must be 500 characters or fewer." }); return; }
    setSaving(true);
    try {
      const updated = await saveMyReview(id, rating, comment.trim() || undefined);
      setDetailState({ id, restaurant: updated, error: "" });
      setReviewState({ id, userId: user.id, review: { rating, comment }, error: "" });
    } catch (err) {
      setReviewState({ id, userId: user.id, review: saved, error: getApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <main className="explore-main"><Loading text="Loading restaurant..." /></main>;
  if (error && !restaurant) return <main className="explore-main"><ErrorMessage message={error} /></main>;
  if (!restaurant) return <main className="explore-main"><p className="details-state-msg">Restaurant not found.</p></main>;

  const image = resolveImageUrl(restaurant.image);
  const dishes = restaurant.dishes?.length ? restaurant.dishes : restaurant.menu || [];

  return (
    <main className="explore-main">
      <Link to="/explore" className="details-back-link">← Back to All Restaurants</Link>
      <article className="details-card">
        <div className="details-hero details-hero-with-photo">
          {image && <div className="details-photo" style={{ backgroundImage: `url("${image}")` }} />}
          <div className="details-hero-text">
            <div className="details-emoji">{restaurant.emoji || "🍽️"}</div>
            <h2 className="details-title">{restaurant.name}</h2>
            <p className="details-meta">{restaurant.cuisine} | {restaurant.vibe}</p>
            <p className="details-location">📍 {restaurant.location?.address || "Downtown"}</p>
            <div className="details-rating-badge">⭐ {Number(restaurant.rating || 0).toFixed(1)} / 5</div>
          </div>
        </div>
        <section className="details-section">
          <h2 className="details-section-title">Menu</h2>
          <ul className="details-menu-list">
            {dishes.map((dish, index) => <li className="details-menu-item" key={`${dish.name}-${index}`}><span>{dish.name}</span><span>₹{dish.price}</span></li>)}
          </ul>
        </section>
        <section className="details-section">
          <h2 className="details-section-title">Customer Reviews</h2>
          <div className="details-reviews-list">
            {(restaurant.reviews || []).map((review, index) => (
              <div className="details-review-card" key={index}>
                <div>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                <p>"{review.comment}"</p><span>— {review.user}</span>
              </div>
            ))}
            {(restaurant.reviews || []).length === 0 && <p className="details-rating-hint">No customer reviews yet.</p>}
          </div>
        </section>
        <section className="details-section details-rating-section">
          <h2 className="details-section-title">Rate This Restaurant</h2>
          {saved && <p className="user-saved-rating">Your rating: {saved.rating}/5</p>}
          <ErrorMessage message={reviewError} />
          {user?.role === "customer" ? (
            <form onSubmit={submitRating}>
              <div className="star-rating-picker">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button key={value} type="button" className={`star-btn ${value <= rating ? "star-active" : ""}`} onClick={() => setRating(value)}>
                    {value <= rating ? "★" : "☆"}
                  </button>
                ))}
              </div>
              <textarea className="form-input" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Optional comment" rows="3" maxLength="500" />
              <button type="submit" className="btn btn-primary" disabled={rating === 0 || saving}>{saving ? "Saving..." : "⭐ Give Rating"}</button>
            </form>
          ) : user ? <p>Only customer accounts can submit a rating.</p> : <p><Link to="/login">Sign in</Link> to submit a rating.</p>}
        </section>
      </article>
    </main>
  );
}
