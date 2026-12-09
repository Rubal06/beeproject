import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "../context/useAuth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const isHome = pathname === "/";

  const submitSearch = (event) => {
    event.preventDefault();
    navigate(`/explore${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ""}`);
  };

  return (
    <header className={isHome ? "hero-topbar home-navbar-overlay" : "details-topbar"}>
      <div className={isHome ? "hero-navbar" : "hero-navbar details-navbar"}>
        <Link to="/" className="hero-logo-simple"><span className="badge-emoji">🍔</span> Restaurant Finder</Link>
        <nav className="nav-links">
          <NavLink to="/" className="nav-link">Home</NavLink>
          <NavLink to="/explore" className="nav-link">Explore Restaurants</NavLink>
          <NavLink to="/map" className="nav-link">Find on Map</NavLink>
          <form className="nav-search" onSubmit={submitSearch}>
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cuisine..." aria-label="Search cuisine" />
          </form>
          {user ? (
            <button type="button" className="nav-link nav-link-login" onClick={logout}>
              Logout ({user.name})
            </button>
          ) : (
            <Link to="/login" className="nav-link nav-link-login">Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
