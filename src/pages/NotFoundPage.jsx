import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="page">
      <h1>404 — Trail Not Found</h1>
      <p>The route you requested does not exist on the map.</p>
      <Link to="/" className="btn btn--primary">
        Return Home
      </Link>
    </section>
  );
}
