import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Backpack,
  CheckCircle2,
  CloudSnow,
  Edit3,
  Flag,
  MapPin,
  PackageMinus,
  Plus,
  Search,
  ShieldCheck,
  Trash2
} from "lucide-react";
import ExpeditionForm from "../components/ExpeditionForm.jsx";
import StatusView from "../components/StatusView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { GEAR_CATEGORIES } from "../data/models.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { useFetch } from "../hooks/useFetch.js";
import { gearApi } from "../services/gearApi.js";
import {
  clearExpeditionFeedback,
  completeExpeditionThunk,
  createExpeditionThunk,
  deleteExpeditionThunk,
  fetchExpeditions,
  packGearThunk,
  seedExpeditionsThunk,
  setSelectedExpeditionId,
  unpackGearThunk,
  updateExpeditionThunk
} from "../store/expeditionsSlice.js";

export default function ExpeditionsPage() {
  const { userId, isAuthenticated } = useAuth();
  const dispatch = useDispatch();
  const {
    items: expeditions,
    loading,
    mutating,
    error,
    actionMessage,
    selectedExpeditionId
  } = useSelector((state) => state.expeditions);

  const [formMode, setFormMode] = useState(null); // null | "create" | expeditionObj
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerCategory, setPickerCategory] = useState("ALL");
  const debouncedPickerSearch = useDebounce(pickerSearch, 250);

  useEffect(() => {
    dispatch(clearExpeditionFeedback());
  }, [dispatch]);

  const selectedExpedition = useMemo(
    () => expeditions.find((e) => e.id === selectedExpeditionId) || expeditions[0] || null,
    [expeditions, selectedExpeditionId]
  );

  const {
    data: pickerData,
    loading: pickerLoading,
    refetch: refetchPicker
  } = useFetch(
    (signal) =>
      gearApi.getGearList(
        {
          search: debouncedPickerSearch,
          category: pickerCategory,
          stockStatus: "available",
          page: 1,
          pageSize: 8,
          sortBy: "weightGrams",
          sortOrder: "asc"
        },
        { userId, signal }
      ),
    [debouncedPickerSearch, pickerCategory, userId, expeditions.length]
  );

  const handleSaveExpedition = async (payload) => {
    if (formMode === "create") {
      const action = await dispatch(createExpeditionThunk({ payload, userId }));
      if (!action.error) setFormMode(null);
    } else if (formMode && formMode.id) {
      const action = await dispatch(
        updateExpeditionThunk({ id: formMode.id, payload, userId })
      );
      if (!action.error) setFormMode(null);
    }
  };

  const handleDelete = async (id) => {
    await dispatch(deleteExpeditionThunk({ id, userId }));
    setConfirmDeleteId(null);
    refetchPicker();
  };

  const handlePack = async (gearId) => {
    if (!selectedExpedition) return;
    await dispatch(
      packGearThunk({ expeditionId: selectedExpedition.id, gearId, userId })
    );
    refetchPicker();
  };

  const handleUnpack = async (gearId) => {
    if (!selectedExpedition) return;
    await dispatch(
      unpackGearThunk({ expeditionId: selectedExpedition.id, gearId, userId })
    );
    refetchPicker();
  };

  const handleComplete = async () => {
    if (!selectedExpedition) return;
    await dispatch(completeExpeditionThunk({ expeditionId: selectedExpedition.id, userId }));
    refetchPicker();
  };

  const evalData = selectedExpedition?.evaluation;
  const weightRatio = selectedExpedition
    ? Math.min(
        100,
        Math.round((evalData.totalWeightGrams / selectedExpedition.maxWeightGrams) * 100)
      )
    : 0;

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Expeditions &amp; Loadout Simulator</h1>
          <p className="page-header__sub">
            Create mountain expeditions, pack gear from the catalog, and verify weight and
            weather survival compatibility.
          </p>
        </div>

        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setFormMode("create")}
        >
          <Plus size={16} />
          <span>New Expedition</span>
        </button>
      </header>

      {!isAuthenticated && (
        <div className="alert alert--info">
          <span>
            Guest mode active: expeditions are saved locally in this browser.{" "}
            <Link to="/login" className="link-accent">
              Sign in
            </Link>{" "}
            to cloud-sync via Firestore.
          </span>
        </div>
      )}

      {actionMessage && (
        <div className="alert alert--success" role="status">
          <CheckCircle2 size={16} />
          <span>{actionMessage}</span>
        </div>
      )}

      {error && (
        <div className="alert alert--error" role="alert">
          <AlertTriangle size={16} />
          <span>{error}</span>
        </div>
      )}

      {formMode && (
        <ExpeditionForm
          initialData={formMode === "create" ? null : formMode}
          onSubmit={handleSaveExpedition}
          onCancel={() => setFormMode(null)}
          submitting={mutating}
        />
      )}

      {loading && (
        <StatusView type="loading" title="Loading expeditions..." />
      )}

      {!loading && expeditions.length === 0 && (
        <StatusView
          type="empty"
          title="No expeditions planned yet"
          message="Create your first expedition or load 2 ready-made mountain trips to test packing and survival checks."
          onRetry={() => dispatch(fetchExpeditions({ userId }))}
          action={
            <>
              <button
                type="button"
                className="btn btn--secondary"
                disabled={mutating}
                onClick={() => dispatch(seedExpeditionsThunk({ userId }))}
              >
                <span>Load Sample Expeditions</span>
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setFormMode("create")}
              >
                <Plus size={16} />
                <span>Create First Expedition</span>
              </button>
            </>
          }
        />
      )}

      {!loading && expeditions.length > 0 && (
        <div className="expeditions-workspace">
          <aside className="expedition-list" aria-label="Your expeditions">
            {expeditions.map((exp) => {
              const isSelected = selectedExpedition?.id === exp.id;
              return (
                <article
                  key={exp.id}
                  className={`exp-card ${isSelected ? "exp-card--active" : ""}`}
                >
                  <button
                    type="button"
                    className="exp-card__select"
                    onClick={() => dispatch(setSelectedExpeditionId(exp.id))}
                  >
                    <div className="exp-card__top">
                      <span
                        className={`badge badge--exp-${exp.status
                          .toLowerCase()
                          .replace(/[^a-z]/g, "-")}`}
                      >
                        {exp.status}
                      </span>
                      <span className="exp-card__score">
                        {exp.evaluation?.readinessScore ?? 0}% ready
                      </span>
                    </div>
                    <h3>{exp.title}</h3>
                    <p className="exp-card__meta">
                      <MapPin size={13} /> {exp.location} · {exp.days}d
                    </p>
                    <p className="exp-card__meta">
                      <CloudSnow size={13} /> {exp.expectedTempC}°C · {exp.weatherCondition}
                    </p>
                  </button>

                  <div className="exp-card__actions">
                    <button
                      type="button"
                      className="btn btn--sm btn--ghost"
                      onClick={() => setFormMode(exp)}
                      disabled={exp.status === "Completed"}
                    >
                      <Edit3 size={14} />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === exp.id ? (
                      <div className="exp-card__confirm">
                        <button
                          type="button"
                          className="btn btn--sm btn--danger"
                          disabled={mutating}
                          onClick={() => handleDelete(exp.id)}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm btn--ghost"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--sm btn--ghost"
                        onClick={() => setConfirmDeleteId(exp.id)}
                      >
                        <Trash2 size={14} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </aside>

          {selectedExpedition && (
            <section className="expedition-detail">
              <div className="panel">
                <div className="exp-detail__head">
                  <div>
                    <span className="badge badge--neutral">
                      {selectedExpedition.difficulty}
                    </span>
                    <h2>{selectedExpedition.title}</h2>
                    <p className="text-muted">
                      {selectedExpedition.location} · {selectedExpedition.days} days ·{" "}
                      {selectedExpedition.expectedTempC}°C ({selectedExpedition.weatherCondition})
                    </p>
                  </div>

                  {selectedExpedition.status !== "Completed" && (
                    <button
                      type="button"
                      className="btn btn--primary"
                      disabled={mutating || selectedExpedition.packedItems.length === 0}
                      onClick={handleComplete}
                    >
                      <Flag size={16} />
                      <span>Complete &amp; Log Wear</span>
                    </button>
                  )}
                </div>

                <div className="telemetry-grid">
                  <div className="telemetry-box">
                    <span>Backpack Weight</span>
                    <strong className={evalData.isOverweight ? "text-danger" : ""}>
                      {(evalData.totalWeightGrams / 1000).toFixed(2)} /{" "}
                      {(selectedExpedition.maxWeightGrams / 1000).toFixed(2)} kg
                    </strong>
                    <div className="progress">
                      <div
                        className={`progress__bar ${
                          evalData.isOverweight ? "progress__bar--danger" : ""
                        }`}
                        style={{ width: `${weightRatio}%` }}
                      />
                    </div>
                  </div>

                  <div className="telemetry-box">
                    <span>Loadout Cost</span>
                    <strong className={evalData.isOverBudget ? "text-danger" : ""}>
                      ${evalData.totalCostUsd} / ${selectedExpedition.budgetUsd}
                    </strong>
                    <small className="text-muted">
                      Volume: {evalData.totalVolumeLiters} L
                    </small>
                  </div>

                  <div className="telemetry-box">
                    <span>Survival Readiness</span>
                    <strong className="text-accent">{evalData.readinessScore}%</strong>
                    <small className="text-muted">
                      {selectedExpedition.packedItems.length} items packed
                    </small>
                  </div>
                </div>

                {evalData.passed ? (
                  <div className="alert alert--success">
                    <ShieldCheck size={17} />
                    <span>
                      All weight, shelter, temperature, and weather checks passed!
                      Expedition is Packed &amp; Ready.
                    </span>
                  </div>
                ) : (
                  <div className="warnings-box">
                    <h4>
                      <AlertTriangle size={16} /> Survival &amp; Loadout Warnings
                    </h4>
                    <ul>
                      {evalData.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="panel">
                <h3>
                  <Backpack size={18} /> Packed Backpack ({selectedExpedition.packedItems.length})
                </h3>

                {selectedExpedition.packedItems.length === 0 ? (
                  <p className="text-muted">
                    No gear packed yet. Add equipment from the available picker below.
                  </p>
                ) : (
                  <div className="packed-list">
                    {selectedExpedition.packedItems.map((gear) => (
                      <div key={gear.id} className="packed-row">
                        <div>
                          <Link to={`/gear/${gear.id}`} className="packed-row__name">
                            {gear.name}
                          </Link>
                          <div className="packed-row__meta">
                            {gear.category} · {gear.weightGrams}g · {gear.minTempC}°C ·{" "}
                            {gear.waterproofRating} · ${gear.priceUsd}
                          </div>
                        </div>
                        {selectedExpedition.status !== "Completed" && (
                          <button
                            type="button"
                            className="btn btn--sm btn--danger"
                            disabled={mutating}
                            onClick={() => handleUnpack(gear.id)}
                          >
                            <PackageMinus size={14} />
                            <span>Unpack</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {selectedExpedition.status !== "Completed" && (
                <div className="panel">
                  <div className="picker-head">
                    <h3>Add Available Gear to Backpack</h3>
                    <div className="picker-controls">
                      <div className="search-input-wrap">
                        <Search size={15} className="search-input-wrap__icon" />
                        <input
                          type="search"
                          className="input search-input"
                          placeholder="Quick search available gear..."
                          value={pickerSearch}
                          onChange={(e) => setPickerSearch(e.target.value)}
                        />
                      </div>
                      <select
                        className="input"
                        aria-label="Filter available gear by category"
                        value={pickerCategory}
                        onChange={(e) => setPickerCategory(e.target.value)}
                      >
                        <option value="ALL">All Categories</option>
                        {GEAR_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {pickerLoading ? (
                    <p className="text-muted">Loading available items...</p>
                  ) : (
                    <div className="picker-grid">
                      {(pickerData?.items || []).map((gear) => (
                        <div key={gear.id} className="picker-item">
                          <div>
                            <Link to={`/gear/${gear.id}`} className="packed-row__name">
                              {gear.name}
                            </Link>
                            <div className="packed-row__meta">
                              {gear.category} · {gear.weightGrams}g · {gear.minTempC}°C ·{" "}
                              {gear.waterproofRating} · ${gear.priceUsd}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="btn btn--sm btn--primary"
                            disabled={mutating}
                            onClick={() => handlePack(gear.id)}
                          >
                            <Plus size={14} />
                            <span>Pack</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
