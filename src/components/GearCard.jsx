import { Link } from "react-router-dom";
import { Bookmark, BookmarkCheck, Droplets, Scale, ThermometerSnowflake } from "lucide-react";

export default function GearCard({ item, inLocker, onToggleLocker }) {
  const statusLabels = {
    available: "Available",
    packed: "Packed",
    maintenance: "Maintenance"
  };

  return (
    <article className="gear-card">
      <div className="gear-card__top">
        <span className="badge badge--category">{item.category}</span>
        <span className={`badge badge--status-${item.stockStatus}`}>
          {statusLabels[item.stockStatus] || item.stockStatus}
        </span>
      </div>

      <div className="gear-card__body">
        <p className="gear-card__brand">
          {item.brand} · {item.season}
        </p>
        <h3 className="gear-card__title">
          <Link to={`/gear/${item.id}`}>{item.name}</Link>
        </h3>
        <p className="gear-card__desc">{item.description}</p>
      </div>

      <div className="gear-card__specs">
        <span title="Weight">
          <Scale size={14} /> {item.weightGrams}g
        </span>
        <span title="Minimum temperature rating">
          <ThermometerSnowflake size={14} /> {item.minTempC}°C
        </span>
        <span title="Waterproof rating">
          <Droplets size={14} /> {item.waterproofRating}
        </span>
      </div>

      <div className="gear-card__footer">
        <span className="gear-card__price">${item.priceUsd}</span>
        <div className="gear-card__actions">
          {onToggleLocker && (
            <button
              type="button"
              className={`btn btn--sm ${inLocker ? "btn--accent" : "btn--ghost"}`}
              onClick={() => onToggleLocker(item.id)}
              title={inLocker ? "Remove from Personal Locker" : "Save to Personal Locker"}
            >
              {inLocker ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
              <span>{inLocker ? "Saved" : "Locker"}</span>
            </button>
          )}
          <Link to={`/gear/${item.id}`} className="btn btn--sm btn--secondary">
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
