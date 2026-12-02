import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff
} from "lucide-react";
import { usePwa } from "../context/PwaContext.jsx";

export default function OfflinePage() {
  const {
    isOnline,
    simulatedOffline,
    swReady,
    isInstalled,
    canInstall,
    promptInstall,
    clearPwaCaches,
    toggleSimulatedOffline
  } = usePwa();
  const [cacheStats, setCacheStats] = useState([]);
  const [statusNote, setStatusNote] = useState("");

  const inspectCaches = useCallback(async () => {
    if (!("caches" in window)) return;
    const keys = await caches.keys();
    const details = await Promise.all(
      keys.map(async (name) => {
        const cache = await caches.open(name);
        const entries = await cache.keys();
        return { name, count: entries.length };
      })
    );
    setCacheStats(details);
  }, []);

  useEffect(() => {
    inspectCaches();
  }, [inspectCaches]);

  const handleClearCaches = async () => {
    await clearPwaCaches();
    await inspectCaches();
    setStatusNote("All Service Worker caches cleared. Reload online to re-cache.");
  };

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Offline &amp; PWA Cache Status</h1>
          <p className="page-header__sub">
            Inspect Service Worker caching, install NomadPack, or invalidate cached assets.
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={inspectCaches}>
          <RefreshCw size={15} />
          <span>Refresh Cache Stats</span>
        </button>
      </header>

      {statusNote && (
        <div className="alert alert--success" role="status">
          <CheckCircle2 size={16} />
          <span>{statusNote}</span>
        </div>
      )}

      <section className="kpi-grid">
        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Network Connection</span>
            {isOnline ? <Wifi size={18} /> : <WifiOff size={18} />}
          </div>
          <strong>{isOnline ? "Online" : "Offline"}</strong>
          <small>
            {isOnline
              ? "Live network & Firestore sync active"
              : "Operating on cached catalog & local state"}
          </small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Service Worker</span>
            <Database size={18} />
          </div>
          <strong>{swReady ? "Active" : "Standby"}</strong>
          <small>
            {swReady
              ? "Shell precache & Network-First API active"
              : "Active in production build (vite preview / deploy)"}
          </small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>PWA Installation</span>
            <Download size={18} />
          </div>
          <strong>{isInstalled ? "Installed" : canInstall ? "Ready" : "Browser"}</strong>
          <small>
            {isInstalled
              ? "Running in standalone app mode"
              : "Install via browser address bar or button below"}
          </small>
        </article>
      </section>

      <section className="panel">
        <h3>Cache Buckets &amp; Invalidation</h3>
        {cacheStats.length === 0 ? (
          <p className="text-muted">
            No Service Worker caches stored yet (note: Service Worker registers in production
            builds).
          </p>
        ) : (
          <div className="packed-list">
            {cacheStats.map((c) => (
              <div key={c.name} className="packed-row">
                <strong>{c.name}</strong>
                <span className="badge badge--neutral">{c.count} cached entries</span>
              </div>
            ))}
          </div>
        )}

        <div className="panel__actions">
          <button
            type="button"
            className={`btn ${simulatedOffline ? "btn--primary" : "btn--accent"}`}
            onClick={toggleSimulatedOffline}
          >
            {simulatedOffline ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>
              {simulatedOffline ? "Restore Online Indicator" : "Simulate Offline Mode"}
            </span>
          </button>
          {canInstall && (
            <button type="button" className="btn btn--primary" onClick={promptInstall}>
              <Download size={15} />
              <span>Install NomadPack App</span>
            </button>
          )}
          <button type="button" className="btn btn--danger" onClick={handleClearCaches}>
            <Trash2 size={15} />
            <span>Invalidate / Clear Caches</span>
          </button>
          <Link to="/gear" className="btn btn--secondary">
            Open Cached Gear Catalog
          </Link>
          <Link to="/expeditions" className="btn btn--secondary">
            Open Expeditions
          </Link>
        </div>
      </section>
    </div>
  );
}
