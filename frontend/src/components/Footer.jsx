import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-col footer-brand">
          <Link to="/" className="brand-logo"><span className="badge-emoji">🍔</span> Restaurant Finder</Link>
          <p className="footer-tagline">Good food is just a search away. Find curated local spots tailored to your mood, budget, and cravings.</p>
        </div>
        <div className="footer-col footer-links-grid">
          <div className="footer-links-group">
            <h4>Explore</h4>
            <ul className="footer-links-list">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/explore">Restaurants</Link></li>
              <li><Link to="/map">Find on Map</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="footer-bottom"><p>© 2026 Restaurant Finder. Good food is just a search away.</p></div>
    </footer>
  );
}
