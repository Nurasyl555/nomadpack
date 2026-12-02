import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Backpack,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Droplets,
  PackageMinus,
  Scale,
  ShieldAlert,
  Star,
  ThermometerSnowflake
} from "lucide-react";
import StatusView from "../components/StatusView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { useGearLocker } from "../hooks/useGearLocker.js";
import { gearApi } from "../services/gearApi.js";
import {
  clearExpeditionFeedback,
  packGearThunk,
  unpackGearThunk
} from "../store/expeditionsSlice.js";

export default function GearDetailPage() {
  const { id } = useParams();
  const { userId } = useAuth();
  const dispatch = useDispatch();
  const { isInLocker, toggleLockerItem } = useGearLocker(userId);
  const {
    items: expeditions,
    mutating,
    error: packError,
    actionMessage
  } = useSelector((state) => state.expeditions);

  const activeExpeditions = useMemo(
    () => expeditions.filter((e) => e.status !== "Completed"),
    [expeditions]
  );

  const [selectedExpId, setSelectedExpId] = useState("");

  useEffect(() => {
    dispatch(clearExpeditionFeedback());
  }, [dispatch, id]);

  useEffect(() => {
    if (!selectedExpId && activeExpeditions.length > 0) {
      setSelectedExpId(activeExpeditions[0].id);
    }
  }, [activeExpeditions, selectedExpId]);

  const { data, loading, error, refetch } = useFetch(
    (signal) => gearApi.getGearById(id, { userId, signal }),
    [id, userId]
  );

  const item = data?.item || null;

  const handlePack = async () => {
    if (!selectedExpId || !item) return;
    await dispatch(packGearThunk({ expeditionId: selectedExpId, gearId: item.id, userId }));
    refetch();
  };

  const handleUnpack = async () => {
    if (!item?.packedInExpeditionId) return;
    await dispatch(
      unpackGearThunk({
        expeditionId: item.packedInExpeditionId,
        gearId: item.id,
        userId
      })
    );
    refetch();
  };

  if (loading) {
    return (
      <div className="page">
        <StatusView type="loading" title="Loading gear specifications..." />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="page">
        <StatusView
          type="error"
          title="Gear Item Not Found"
          message={error || "The requested gear record does not exist."}
          action={
            <Link to="/gear" className="btn btn--primary">
              <ArrowLeft size={16} />
              <span>Back to Gear Catalog</span>
            </Link>
          }
        />
      </div>
    );
  }

  const saved = isInLocker(item.id);
  const packedExpedition = expeditions.find((e) => e.id === item.packedInExpeditionId);

  return (
    <div className="page">
      <div className="breadcrumb">
        <Link to="/gear" className="btn btn--sm btn--ghost">
          <ArrowLeft size={15} />
          <span>Back to Catalog</span>
        </Link>
      </div>

      <section className="detail-card">
        <div className="detail-card__header">
          <div>
            <div className="detail-card__badges">
              <span className="badge badge--category">{item.category}</span>
              <span className="badge badge--neutral">{item.season}</span>
              <span className={`badge badge--status-${item.stockStatus}`}>
                {item.stockStatus}
              </span>
            </div>
            <h1 className="detail-card__title">{item.name}</h1>
            <p className="detail-card__brand">
              Brand: <strong>{item.brand}</strong> · SKU: <code>{item.sku}</code>
            </p>
          </div>

          <div className="detail-card__price-box">
            <span className="detail-card__price">${item.priceUsd}</span>
            <button
              type="button"
              className={`btn btn--sm ${saved ? "btn--accent" : "btn--secondary"}`}
              onClick={() => toggleLockerItem(item.id)}
            >
              {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
              <span>{saved ? "In Personal Locker" : "Save to Locker"}</span>
            </button>
          </div>
        </div>

        <p className="detail-card__desc">{item.description}</p>

        <div className="specs-grid">
          <div className="spec-item">
            <span className="spec-item__label">
              <Scale size={14} /> Weight
            </span>
            <strong className="spec-item__val">{item.weightGrams} g</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">
              <ThermometerSnowflake size={14} /> Temp Rating
            </span>
            <strong className="spec-item__val">{item.minTempC} °C</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">
              <Droplets size={14} /> Waterproofing
            </span>
            <strong className="spec-item__val">{item.waterproofRating}</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">Packed Volume</span>
            <strong className="spec-item__val">{item.volumeLiters} L</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">Durability</span>
            <strong className="spec-item__val">{item.durability}%</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">
              <Star size={14} /> Field Rating
            </span>
            <strong className="spec-item__val">{item.rating} / 5.0</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">Survival Role</span>
            <strong className="spec-item__val">{item.essentialRole}</strong>
          </div>
          <div className="spec-item">
            <span className="spec-item__label">Materials</span>
            <strong className="spec-item__val">{item.materials}</strong>
          </div>
        </div>

        <div className="pack-panel">
          <h3>
            <Backpack size={18} /> Expedition Loadout Assignment
          </h3>

          {actionMessage && (
            <div className="alert alert--success">
              <CheckCircle2 size={16} />
              <span>{actionMessage}</span>
            </div>
          )}

          {packError && (
            <div className="alert alert--error">
              <ShieldAlert size={16} />
              <span>{packError}</span>
            </div>
          )}

          {item.stockStatus === "packed" ? (
            <div className="pack-panel__row">
              <p>
                Currently packed in{" "}
                <strong>{packedExpedition?.title || "an active expedition"}</strong>.
              </p>
              <div className="pack-panel__actions">
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={mutating}
                  onClick={handleUnpack}
                >
                  <PackageMinus size={16} />
                  <span>{mutating ? "Updating..." : "Unpack Item"}</span>
                </button>
                <Link to="/expeditions" className="btn btn--secondary">
                  View Expedition
                </Link>
              </div>
            </div>
          ) : item.stockStatus === "maintenance" ? (
            <p className="text-muted">
              This item is currently flagged for maintenance and cannot be packed until
              repaired.
            </p>
          ) : activeExpeditions.length === 0 ? (
            <div className="pack-panel__row">
              <p>No active expeditions yet. Create one to pack this gear.</p>
              <Link to="/expeditions" className="btn btn--primary">
                Create Expedition
              </Link>
            </div>
          ) : (
            <div className="pack-panel__row">
              <select
                className="input"
                aria-label="Select expedition"
                value={selectedExpId}
                onChange={(e) => setSelectedExpId(e.target.value)}
              >
                {activeExpeditions.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.title} ({exp.expectedTempC}°C · {exp.weatherCondition})
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn--primary"
                disabled={mutating || !selectedExpId}
                onClick={handlePack}
              >
                <Backpack size={16} />
                <span>{mutating ? "Packing..." : "Pack into Expedition"}</span>
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
