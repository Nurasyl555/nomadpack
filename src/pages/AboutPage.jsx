import { Link } from "react-router-dom";
import { CheckCircle2, Database, Layers, Shield, WifiOff } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>About NomadPack</h1>
          <p className="page-header__sub">
            Architecture, 3-resource workflow, and offline-first outdoor planning system.
          </p>
        </div>
      </header>

      <section className="feature-grid">
        <article className="panel">
          <Database size={22} className="panel__icon" />
          <h3>1. Primary Resource: Technical Gear Catalog</h3>
          <p>
            112 curated outdoor items across Shelter, Sleep, Apparel, Footwear, Cooking,
            and Safety. Supports debounced search, 6 server-level filters, multi-field
            sorting, URL-synced pagination, and separate detail endpoints.
          </p>
        </article>

        <article className="panel">
          <Layers size={22} className="panel__icon" />
          <h3>2. Secondary Resource: Expeditions (Full CRUD)</h3>
          <p>
            Create, inspect, edit, and delete mountain expeditions with target location,
            duration, temperature forecast, weather severity, weight limit, and budget.
          </p>
        </article>

        <article className="panel">
          <CheckCircle2 size={22} className="panel__icon" />
          <h3>3. Business Engine: Loadout Packing &amp; Survival Check</h3>
          <p>
            Packing gear connects both entities: item stock status shifts from available to
            packed, backpack weight and cost update dynamically, and completing trips records
            gear durability wear.
          </p>
        </article>
      </section>

      <section className="panel panel--wide">
        <h3>Security, Persistence &amp; Offline Architecture</h3>
        <ul className="checklist">
          <li>
            <Shield size={16} />
            <span>
              <strong>Firebase Authentication &amp; Firestore:</strong> Each account has
              isolated expeditions, gear overrides, and personal locker items that survive
              logout and login across devices.
            </span>
          </li>
          <li>
            <WifiOff size={16} />
            <span>
              <strong>Progressive Web App:</strong> Service Worker caches the application
              shell and uses Network-First caching for catalog API responses so cached
              data remains readable without signal.
            </span>
          </li>
        </ul>
        <div className="panel__actions">
          <Link to="/gear" className="btn btn--primary">
            Explore Catalog
          </Link>
          <Link to="/dashboard" className="btn btn--secondary">
            View Analytics Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
