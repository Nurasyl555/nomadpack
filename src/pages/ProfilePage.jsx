import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  BookmarkMinus,
  CloudCheck,
  Compass,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  User
} from "lucide-react";
import StatusView from "../components/StatusView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { useGearLocker } from "../hooks/useGearLocker.js";
import { gearApi } from "../services/gearApi.js";
import { userDataService } from "../services/userDataService.js";

export default function ProfilePage() {
  const { user, userId, logout } = useAuth();
  const expeditions = useSelector((state) => state.expeditions.items);
  const {
    lockerItems,
    lockerStats,
    loading: lockerLoading,
    error: lockerError,
    isInLocker,
    toggleLockerItem,
    removeLockerItem
  } = useGearLocker(userId);

  const [selectedQuickGearId, setSelectedQuickGearId] = useState("");
  const [syncMessage, setSyncMessage] = useState("");
  const [syncing, setSyncing] = useState(false);

  const { data: quickCatalog } = useFetch(
    (signal) =>
      gearApi.getGearList({ page: 1, pageSize: 25, sortBy: "name" }, { userId, signal }),
    [userId]
  );

  const handleManualSync = async () => {
    if (!userId) return;
    setSyncing(true);
    setSyncMessage("");
    const ok = await userDataService.syncUserState(userId);
    setSyncing(false);
    setSyncMessage(
      ok
        ? "Account data synced to Firestore cloud."
        : "Saved locally (cloud sync unavailable offline)."
    );
  };

  const handleQuickAdd = async () => {
    if (!selectedQuickGearId || isInLocker(selectedQuickGearId)) return;
    await toggleLockerItem(selectedQuickGearId);
    setSelectedQuickGearId("");
  };

  const readyCount = expeditions.filter((e) => e.status === "Packed & Ready").length;
  const completedCount = expeditions.filter((e) => e.status === "Completed").length;
  const quickOptions = (quickCatalog?.items || []).filter((item) => !isInLocker(item.id));

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Mountaineer Profile &amp; Gear Locker</h1>
          <p className="page-header__sub">
            Private authenticated workspace synced to your Firebase account.
          </p>
        </div>

        <div className="panel__actions">
          <button
            type="button"
            className="btn btn--secondary"
            disabled={syncing}
            onClick={handleManualSync}
          >
            <RefreshCw size={15} className={syncing ? "spin" : ""} />
            <span>{syncing ? "Syncing..." : "Sync Cloud"}</span>
          </button>
          <button type="button" className="btn btn--danger" onClick={logout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {syncMessage && (
        <div className="alert alert--success" role="status">
          <CloudCheck size={16} />
          <span>{syncMessage}</span>
        </div>
      )}

      <section className="profile-grid">
        <article className="panel">
          <div className="profile-identity">
            <div className="profile-avatar">
              {(user?.displayName || user?.email || "N").charAt(0).toUpperCase()}
            </div>
            <div>
              <h2>{user?.displayName || "NomadPack Explorer"}</h2>
              <p className="text-muted">{user?.email}</p>
            </div>
          </div>

          <div className="profile-meta">
            <div>
              <span className="field__label">Account UID</span>
              <code>{user?.uid}</code>
            </div>
            <div>
              <span className="field__label">Authentication Provider</span>
              <span>
                <Shield size={14} />{" "}
                {user?.providerData?.[0]?.providerId || "firebase-auth"}
              </span>
            </div>
            <div>
              <span className="field__label">Member Since</span>
              <span>
                {user?.metadata?.creationTime
                  ? new Date(user.metadata.creationTime).toLocaleDateString()
                  : "Active"}
              </span>
            </div>
          </div>
        </article>

        <article className="panel">
          <h3>
            <User size={18} /> Personal Activity Summary
          </h3>
          <div className="kpi-grid kpi-grid--compact">
            <div className="telemetry-box">
              <span>Saved Locker Gear</span>
              <strong className="text-accent">{lockerStats.count}</strong>
              <small className="text-muted">
                {(lockerStats.totalWeightGrams / 1000).toFixed(2)} kg total
              </small>
            </div>
            <div className="telemetry-box">
              <span>Locker Value</span>
              <strong>${lockerStats.totalValueUsd.toLocaleString()}</strong>
              <small className="text-muted">Personal inventory</small>
            </div>
            <div className="telemetry-box">
              <span>Your Expeditions</span>
              <strong>{expeditions.length}</strong>
              <small className="text-muted">
                {readyCount} ready · {completedCount} completed
              </small>
            </div>
          </div>
          <div className="panel__actions">
            <Link to="/expeditions" className="btn btn--sm btn--primary">
              <Compass size={15} />
              <span>Manage Your Expeditions</span>
            </Link>
            <Link to="/gear" className="btn btn--sm btn--secondary">
              Browse Gear Catalog
            </Link>
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="picker-head">
          <div>
            <h3>Personal Gear Locker ({lockerItems.length})</h3>
            <p className="text-muted">
              Your private saved and owned outdoor gear list — persists across logout and
              login.
            </p>
          </div>

          <div className="picker-controls">
            <select
              className="input"
              aria-label="Quick add gear to locker"
              value={selectedQuickGearId}
              onChange={(e) => setSelectedQuickGearId(e.target.value)}
            >
              <option value="">Select gear to add...</option>
              {quickOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.weightGrams}g · ${item.priceUsd})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!selectedQuickGearId}
              onClick={handleQuickAdd}
            >
              <Plus size={15} />
              <span>Add to Locker</span>
            </button>
          </div>
        </div>

        {lockerLoading && (
          <StatusView type="loading" title="Loading your personal gear locker..." />
        )}

        {!lockerLoading && lockerError && (
          <StatusView type="error" title="Could not load locker" message={lockerError} />
        )}

        {!lockerLoading && !lockerError && lockerItems.length === 0 && (
          <StatusView
            type="empty"
            title="Your personal gear locker is empty"
            message="Save equipment from the Gear Catalog or use the quick selector above."
            action={
              <Link to="/gear" className="btn btn--primary">
                Explore Gear Catalog
              </Link>
            }
          />
        )}

        {!lockerLoading && !lockerError && lockerItems.length > 0 && (
          <div className="packed-list">
            {lockerItems.map((item) => (
              <div key={item.id} className="packed-row">
                <div>
                  <Link to={`/gear/${item.id}`} className="packed-row__name">
                    {item.name}
                  </Link>
                  <div className="packed-row__meta">
                    {item.brand} · {item.category} · {item.weightGrams}g · {item.minTempC}°C ·{" "}
                    ${item.priceUsd} ·{" "}
                    <span className={`badge badge--status-${item.stockStatus}`}>
                      {item.stockStatus}
                    </span>
                  </div>
                </div>

                <div className="gear-card__actions">
                  <Link to={`/gear/${item.id}`} className="btn btn--sm btn--secondary">
                    Details
                  </Link>
                  <button
                    type="button"
                    className="btn btn--sm btn--danger"
                    onClick={() => removeLockerItem(item.id)}
                  >
                    <BookmarkMinus size={14} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
