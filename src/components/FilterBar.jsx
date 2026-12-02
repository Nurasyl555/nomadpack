import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import {
  GEAR_CATEGORIES,
  GEAR_SEASONS,
  STOCK_STATUSES,
  WATERPROOF_RATINGS
} from "../data/models.js";

export default function FilterBar({
  searchInput,
  onSearchChange,
  filters,
  onFilterChange,
  onResetFilters,
  totalCount
}) {
  const hasActiveFilters =
    searchInput.trim() !== "" ||
    filters.category !== "ALL" ||
    filters.season !== "ALL" ||
    filters.maxWeight !== "ALL" ||
    filters.waterproof !== "ALL" ||
    filters.tempTarget !== "ALL" ||
    filters.stockStatus !== "ALL";

  return (
    <section className="filter-bar" aria-label="Gear filters and search">
      <div className="filter-bar__header">
        <div className="search-input-wrap">
          <Search size={17} className="search-input-wrap__icon" />
          <input
            type="search"
            className="input search-input"
            placeholder="Search by gear name, brand, SKU, or material..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search gear"
          />
        </div>

        <div className="filter-bar__meta">
          <span className="filter-bar__count">
            <SlidersHorizontal size={15} /> {totalCount} items matched
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn--sm btn--ghost"
              onClick={onResetFilters}
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      <div className="filter-bar__grid">
        <label className="field">
          <span className="field__label">Category</span>
          <select
            className="input"
            value={filters.category}
            onChange={(e) => onFilterChange("category", e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {GEAR_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Season</span>
          <select
            className="input"
            value={filters.season}
            onChange={(e) => onFilterChange("season", e.target.value)}
          >
            <option value="ALL">All Seasons</option>
            {GEAR_SEASONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Max Weight</span>
          <select
            className="input"
            value={filters.maxWeight}
            onChange={(e) => onFilterChange("maxWeight", e.target.value)}
          >
            <option value="ALL">Any Weight</option>
            <option value="250">Ultralight (&le; 250g)</option>
            <option value="500">Light (&le; 500g)</option>
            <option value="1000">Midweight (&le; 1 kg)</option>
            <option value="2000">Heavy (&le; 2 kg)</option>
          </select>
        </label>

        <label className="field">
          <span className="field__label">Waterproofing</span>
          <select
            className="input"
            value={filters.waterproof}
            onChange={(e) => onFilterChange("waterproof", e.target.value)}
          >
            <option value="ALL">Any Protection</option>
            <option value="WATERPROOF_ONLY">Waterproof Only (10k+ / IPX7)</option>
            {WATERPROOF_RATINGS.map((wp) => (
              <option key={wp} value={wp}>
                {wp}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Temp Rating</span>
          <select
            className="input"
            value={filters.tempTarget}
            onChange={(e) => onFilterChange("tempTarget", e.target.value)}
          >
            <option value="ALL">Any Temperature</option>
            <option value="0">Freezing (&le; 0°C)</option>
            <option value="-10">Winter (&le; -10°C)</option>
            <option value="-20">Severe Alpine (&le; -20°C)</option>
            <option value="-30">Extreme (&le; -30°C)</option>
          </select>
        </label>

        <label className="field">
          <span className="field__label">Stock Status</span>
          <select
            className="input"
            value={filters.stockStatus}
            onChange={(e) => onFilterChange("stockStatus", e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            {STOCK_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Sort By</span>
          <select
            className="input"
            value={filters.sortBy}
            onChange={(e) => onFilterChange("sortBy", e.target.value)}
          >
            <option value="name">Name</option>
            <option value="weightGrams">Weight (g)</option>
            <option value="priceUsd">Price (USD)</option>
            <option value="minTempC">Temp Rating (°C)</option>
            <option value="durability">Durability (%)</option>
          </select>
        </label>

        <label className="field">
          <span className="field__label">Order &amp; Size</span>
          <div className="field__row">
            <select
              className="input"
              aria-label="Sort order"
              value={filters.sortOrder}
              onChange={(e) => onFilterChange("sortOrder", e.target.value)}
            >
              <option value="asc">Asc</option>
              <option value="desc">Desc</option>
            </select>
            <select
              className="input"
              aria-label="Items per page"
              value={String(filters.pageSize)}
              onChange={(e) => onFilterChange("pageSize", e.target.value)}
            >
              <option value="12">12 / page</option>
              <option value="24">24 / page</option>
              <option value="36">36 / page</option>
            </select>
          </div>
        </label>
      </div>
    </section>
  );
}
