import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  ArrowRight,
  Backpack,
  Compass,
  ShieldCheck,
  ThermometerSnowflake
} from "lucide-react";
import { GEAR_CATEGORIES } from "../data/models.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function HomePage() {
  const expeditions = useSelector((state) => state.expeditions.items);
  const { isAuthenticated } = useAuth();

  const readyCount = expeditions.filter((e) => e.status === "Packed & Ready").length;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">
            <Compass size={15} /> Alpine &amp; Backcountry Loadout System
          </span>
          <h1 className="hero__title">
            Plan smarter mountain expeditions with real-time gear compatibility.
          </h1>
          <p className="hero__subtitle">
            Browse 112 technical outdoor gear items, create custom mountain trips with
            weather and weight limits, and run automated survival checks before you hit the
            trail.
          </p>
          <div className="hero__actions">
            <Link to="/gear" className="btn btn--primary">
              <span>Explore 112+ Gear Items</span>
              <ArrowRight size={16} />
            </Link>
            <Link to="/expeditions" className="btn btn--secondary">
              <Backpack size={16} />
              <span>Open Expedition Planner</span>
            </Link>
            {!isAuthenticated && (
              <Link to="/signup" className="btn btn--ghost">
                Create Account
              </Link>
            )}
          </div>
        </div>

        <div className="hero__stats">
          <div className="stat-card">
            <span className="stat-card__label">Catalog Records</span>
            <strong className="stat-card__value">112</strong>
            <span className="stat-card__hint">6 technical categories</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Your Expeditions</span>
            <strong className="stat-card__value">{expeditions.length}</strong>
            <span className="stat-card__hint">{readyCount} packed &amp; ready</span>
          </div>
          <div className="stat-card">
            <span className="stat-card__label">Offline Ready</span>
            <strong className="stat-card__value">PWA</strong>
            <span className="stat-card__hint">Service Worker cached</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section__head">
          <h2>Browse by Gear Category</h2>
          <Link to="/gear" className="link-accent">
            View full catalog &rarr;
          </Link>
        </div>
        <div className="category-grid">
          {GEAR_CATEGORIES.map((category) => (
            <Link
              key={category}
              to={`/gear?category=${encodeURIComponent(category)}`}
              className="category-tile"
            >
              <strong>{category}</strong>
              <span>Filter {category.toLowerCase()} gear &rarr;</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="feature-grid">
        <article className="panel">
          <ThermometerSnowflake size={22} className="panel__icon" />
          <h3>Weather &amp; Cold Rating Verification</h3>
          <p>
            Every expedition tracks expected temperature and storm conditions. NomadPack
            checks whether your packed sleeping bag, shelter, and waterproof shell actually
            match the forecast.
          </p>
        </article>
        <article className="panel">
          <Backpack size={22} className="panel__icon" />
          <h3>Live Backpack Weight &amp; Budget Guard</h3>
          <p>
            Pack or unpack items directly from the catalog or expedition workspace. Exceeding
            weight limits triggers instant overload alerts and drops readiness score.
          </p>
        </article>
        <article className="panel">
          <ShieldCheck size={22} className="panel__icon" />
          <h3>Cloud Sync &amp; Offline Resilience</h3>
          <p>
            Authenticated mountaineers sync expeditions and personal gear lockers via
            Firebase Firestore while keeping full offline access in the backcountry.
          </p>
        </article>
      </section>
    </div>
  );
}
