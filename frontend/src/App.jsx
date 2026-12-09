import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { FavoritesProvider } from "./context/FavoritesContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import ExploreRestaurants from "./pages/ExploreRestaurants";
import RestaurantDetails from "./pages/RestaurantDetails";
import RestaurantMap from "./pages/RestaurantMap";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <BrowserRouter>
      {/* These providers make account and saved-restaurant state available to every route. */}
      <AuthProvider>
        <FavoritesProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/explore" element={<ExploreRestaurants />} />
            <Route path="/restaurant/:id" element={<RestaurantDetails />} />
            <Route path="/map" element={<RestaurantMap />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
