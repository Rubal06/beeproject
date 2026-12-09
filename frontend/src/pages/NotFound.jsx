import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="explore-main">
      <div className="empty-state"><div className="empty-state-emoji">🗺️</div><h2>Page Not Found</h2><Link className="btn btn-primary" to="/">Go Home</Link></div>
    </main>
  );
}
