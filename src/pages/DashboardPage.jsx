import { useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowUpRight,
  Backpack,
  BarChart3,
  DollarSign,
  Scale,
  Snowflake,
  Wrench
} from "lucide-react";
import StatusView from "../components/StatusView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { gearApi } from "../services/gearApi.js";
import { setSelectedExpeditionId } from "../store/expeditionsSlice.js";

export default function DashboardPage() {
  const { userId } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const expeditions = useSelector((state) => state.expeditions.items);

  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const { data, loading, error, refetch } = useFetch(
    (signal) => gearApi.getDashboardAnalytics({ userId, signal }),
    [userId, expeditions]
  );

  const { data: spotlightData, loading: spotlightLoading } = useFetch(
    (signal) =>
      gearApi.getGearList(
        {
          category: selectedCategory,
          sortBy: "durability",
          sortOrder: "desc",
          page: 1,
          pageSize: 5
        },
        { userId, signal }
      ),
    [selectedCategory, userId, expeditions]
  );

  const expeditionMetrics = useMemo(() => {
    if (expeditions.length === 0) {
      return { avgReadiness: 0, totalPackedItems: 0 };
    }
    const totalScore = expeditions.reduce(
      (sum, e) => sum + (e.evaluation?.readinessScore ?? 0),
      0
    );
    const totalPackedItems = expeditions.reduce(
      (sum, e) => sum + (e.packedItems?.length ?? 0),
      0
    );
    return {
      avgReadiness: Math.round(totalScore / expeditions.length),
      totalPackedItems
    };
  }, [expeditions]);

  if (loading && !data) {
    return (
      <div className="page">
        <StatusView type="loading" title="Calculating expedition analytics..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page">
        <StatusView
          type="error"
          title="Could not load dashboard metrics"
          message={error}
          onRetry={refetch}
        />
      </div>
    );
  }

  const { summary, byCategory, bySeason } = data;
  const maxCategoryCount = Math.max(...byCategory.map((c) => c.count), 1);
  const maxSeasonCount = Math.max(...bySeason.map((s) => s.count), 1);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Expedition Analytics Dashboard</h1>
          <p className="page-header__sub">
            Live metrics calculated from {summary.totalGear} gear records and{" "}
            {summary.expeditionsCount} active expeditions.
          </p>
        </div>
        <Link to="/gear" className="btn btn--secondary">
          <span>Open Full Catalog</span>
          <ArrowUpRight size={16} />
        </Link>
      </header>

      <section className="kpi-grid" aria-label="Calculated summary statistics">
        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Total Gear Inventory</span>
            <Backpack size={18} />
          </div>
          <strong>{summary.totalGear}</strong>
          <small>
            {summary.availableCount} available · {summary.packedCount} packed
          </small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Average Item Weight</span>
            <Scale size={18} />
          </div>
          <strong>{summary.avgWeightGrams} g</strong>
          <small>Across 6 technical categories</small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Total Gear Valuation</span>
            <DollarSign size={18} />
          </div>
          <strong>${summary.totalCatalogValue.toLocaleString()}</strong>
          <small>Combined catalog equipment value</small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Sub-Zero Rated (&le; -15°C)</span>
            <Snowflake size={18} />
          </div>
          <strong>{summary.alpineRatedCount}</strong>
          <small>Winter &amp; Alpine grade items</small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Avg Expedition Readiness</span>
            <Activity size={18} />
          </div>
          <strong>{expeditionMetrics.avgReadiness}%</strong>
          <small>
            {summary.readyExpeditionsCount} of {summary.expeditionsCount} ready
          </small>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__head">
            <span>Needs Maintenance</span>
            <Wrench size={18} />
          </div>
          <strong>{summary.maintenanceCount}</strong>
          <small>Items requiring repair check</small>
        </article>
      </section>

      <section className="breakdown-grid">
        <article className="panel">
          <div className="section__head">
            <h3>
              <BarChart3 size={17} /> Breakdown by Category
            </h3>
            <span className="text-muted">Click row to filter preview</span>
          </div>

          <div className="bar-list">
            {byCategory.map((cat) => {
              const widthPct = Math.round((cat.count / maxCategoryCount) * 100);
              const isSelected = selectedCategory === cat.name;
              return (
                <div
                  key={cat.name}
                  className={`bar-row ${isSelected ? "bar-row--active" : ""}`}
                >
                  <button
                    type="button"
                    className="bar-row__btn"
                    onClick={() =>
                      setSelectedCategory((prev) => (prev === cat.name ? "ALL" : cat.name))
                    }
                  >
                    <div className="bar-row__labels">
                      <strong>{cat.name}</strong>
                      <span>
                        {cat.count} items · avg {cat.avgWeightGrams}g
                      </span>
                    </div>
                    <div className="progress">
                      <div className="progress__bar" style={{ width: `${widthPct}%` }} />
                    </div>
                  </button>
                  <Link
                    to={`/gear?category=${encodeURIComponent(cat.name)}`}
                    className="btn btn--sm btn--ghost"
                    title={`Browse ${cat.name} in catalog`}
                  >
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              );
            })}
          </div>
        </article>

        <article className="panel">
          <div className="section__head">
            <h3>
              <Snowflake size={17} /> Breakdown by Season Rating
            </h3>
            <span className="text-muted">Click to open filtered catalog</span>
          </div>

          <div className="bar-list">
            {bySeason.map((season) => {
              const widthPct = Math.round((season.count / maxSeasonCount) * 100);
              return (
                <div key={season.name} className="bar-row">
                  <Link
                    to={`/gear?season=${encodeURIComponent(season.name)}`}
                    className="bar-row__btn"
                  >
                    <div className="bar-row__labels">
                      <strong>{season.name}</strong>
                      <span>{season.count} items</span>
                    </div>
                    <div className="progress">
                      <div
                        className="progress__bar progress__bar--info"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </article>
      </section>

      <section className="panel">
        <div className="section__head">
          <h3>
            Interactive Spotlight:{" "}
            {selectedCategory === "ALL" ? "Top Durable Gear" : `${selectedCategory} Leaders`}
          </h3>
          <div className="spotlight-actions">
            {selectedCategory !== "ALL" && (
              <button
                type="button"
                className="btn btn--sm btn--ghost"
                onClick={() => setSelectedCategory("ALL")}
              >
                Show All Categories
              </button>
            )}
            <Link
              to={
                selectedCategory === "ALL"
                  ? "/gear"
                  : `/gear?category=${encodeURIComponent(selectedCategory)}`
              }
              className="btn btn--sm btn--secondary"
            >
              Open in Catalog &rarr;
            </Link>
          </div>
        </div>

        {spotlightLoading ? (
          <p className="text-muted">Refreshing filtered records...</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Season</th>
                  <th>Weight</th>
                  <th>Temp</th>
                  <th>Durability</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(spotlightData?.items || []).map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link to={`/gear/${item.id}`} className="link-accent">
                        {item.name}
                      </Link>
                    </td>
                    <td>{item.category}</td>
                    <td>{item.season}</td>
                    <td>{item.weightGrams} g</td>
                    <td>{item.minTempC}°C</td>
                    <td>{item.durability}%</td>
                    <td>
                      <span className={`badge badge--status-${item.stockStatus}`}>
                        {item.stockStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="section__head">
          <h3>Expedition Readiness Overview</h3>
          <Link to="/expeditions" className="link-accent">
            Manage Expeditions &rarr;
          </Link>
        </div>

        {expeditions.length === 0 ? (
          <p className="text-muted">No expeditions created yet.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Expedition</th>
                  <th>Conditions</th>
                  <th>Weight Used</th>
                  <th>Readiness</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {expeditions.map((exp) => (
                  <tr key={exp.id}>
                    <td>
                      <strong>{exp.title}</strong>
                      <div className="text-muted">{exp.location}</div>
                    </td>
                    <td>
                      {exp.expectedTempC}°C · {exp.weatherCondition}
                    </td>
                    <td>
                      {(exp.evaluation.totalWeightGrams / 1000).toFixed(2)} /{" "}
                      {(exp.maxWeightGrams / 1000).toFixed(2)} kg
                    </td>
                    <td>{exp.evaluation.readinessScore}%</td>
                    <td>
                      <span
                        className={`badge badge--exp-${exp.status
                          .toLowerCase()
                          .replace(/[^a-z]/g, "-")}`}
                      >
                        {exp.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn--sm btn--secondary"
                        onClick={() => {
                          dispatch(setSelectedExpeditionId(exp.id));
                          navigate("/expeditions");
                        }}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
