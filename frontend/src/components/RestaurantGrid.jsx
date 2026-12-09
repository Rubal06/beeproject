import RestaurantCard from "./RestaurantCard";

export default function RestaurantGrid({ restaurants }) {
  return (
    <div className="scattered-grid">
      {/* Each item is passed down as a prop to the reusable card component. */}
      {restaurants.map((restaurant) => (
        <RestaurantCard key={restaurant.id} restaurant={restaurant} />
      ))}
    </div>
  );
}
