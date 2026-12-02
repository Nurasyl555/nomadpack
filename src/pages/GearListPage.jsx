import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HardDriveDownload } from "lucide-react";
import FilterBar from "../components/FilterBar.jsx";
import GearCard from "../components/GearCard.jsx";
import Pagination from "../components/Pagination.jsx";
import StatusView from "../components/StatusView.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { DEFAULT_GEAR_FILTERS } from "../data/models.js";
import { useDebounce } from "../hooks/useDebounce.js";
import { useFetch } from "../hooks/useFetch.js";
import { useGearLocker } from "../hooks/useGearLocker.js";
import { gearApi } from "../services/gearApi.js";

function readFiltersFromParams(searchParams) {
  return {
    search: searchParams.get("search") || DEFAULT_GEAR_FILTERS.search,
    category: searchParams.get("category") || DEFAULT_GEAR_FILTERS.category,
    season: searchParams.get("season") || DEFAULT_GEAR_FILTERS.season,
    maxWeight: searchParams.get("maxWeight") || DEFAULT_GEAR_FILTERS.maxWeight,
    waterproof: searchParams.get("waterproof") || DEFAULT_GEAR_FILTERS.waterproof,
    tempTarget: searchParams.get("tempTarget") || DEFAULT_GEAR_FILTERS.tempTarget,
    stockStatus: searchParams.get("stockStatus") || DEFAULT_GEAR_FILTERS.stockStatus,
    sortBy: searchParams.get("sortBy") || DEFAULT_GEAR_FILTERS.sortBy,
    sortOrder: searchParams.get("sortOrder") || DEFAULT_GEAR_FILTERS.sortOrder,
    page: Math.max(1, Number(searchParams.get("page")) || DEFAULT_GEAR_FILTERS.page),
    pageSize: Math.max(
      1,
      Number(searchParams.get("pageSize")) || DEFAULT_GEAR_FILTERS.pageSize
    )
  };
}

function buildSearchParams(filters) {
  const next = new URLSearchParams();
  for (const [key, defaultVal] of Object.entries(DEFAULT_GEAR_FILTERS)) {
    const val = filters[key];
    if (val !== undefined && val !== "" && String(val) !== String(defaultVal)) {
      next.set(key, String(val));
    }
  }
  return next;
}

export default function GearListPage() {
  const { userId } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isInLocker, toggleLockerItem } = useGearLocker(userId);

  const filters = useMemo(() => readFiltersFromParams(searchParams), [searchParams]);
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 350);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  useEffect(() => {
    if (debouncedSearch === filters.search) return;
    const nextFilters = { ...filters, search: debouncedSearch, page: 1 };
    setSearchParams(buildSearchParams(nextFilters), { replace: true });
  }, [debouncedSearch, filters, setSearchParams]);

  const querySignature = useMemo(() => JSON.stringify(filters), [filters]);

  const { data, loading, error, refetch } = useFetch(
    (signal) => gearApi.getGearList(filters, { userId, signal }),
    [querySignature, userId]
  );

  const handleFilterChange = useCallback(
    (key, value) => {
      const nextFilters = {
        ...filters,
        [key]: key === "pageSize" ? Number(value) : value,
        page: 1
      };
      setSearchParams(buildSearchParams(nextFilters));
    },
    [filters, setSearchParams]
  );

  const handlePageChange = useCallback(
    (nextPage) => {
      const nextFilters = { ...filters, page: nextPage };
      setSearchParams(buildSearchParams(nextFilters));
    },
    [filters, setSearchParams]
  );

  const handleResetFilters = useCallback(() => {
    setSearchInput("");
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const items = data?.items || [];
  const total = data?.total || 0;
  const totalPages = data?.totalPages || 1;
  const currentPage = data?.page || filters.page;
  const isCached = Boolean(data?.cacheMeta?.isCached);

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <h1>Technical Gear Catalog</h1>
          <p className="page-header__sub">
            112 expedition-grade items with server-simulated filtering, sorting, and URL
            persistence.
          </p>
        </div>

        {isCached && (
          <span className="badge badge--cached" title="Loaded from offline Service Worker cache">
            <HardDriveDownload size={14} />
            <span>Cached Offline Data</span>
          </span>
        )}
      </header>

      <FilterBar
        searchInput={searchInput}
        onSearchChange={setSearchInput}
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        totalCount={total}
      />

      {loading && (
        <StatusView
          type="loading"
          title="Fetching outdoor gear..."
          message="Applying filters and checking inventory availability."
        />
      )}

      {!loading && error && (
        <StatusView
          type="error"
          title="Could not load catalog"
          message={error}
          onRetry={refetch}
        />
      )}

      {!loading && !error && items.length === 0 && (
        <StatusView
          type="empty"
          title="No matching gear found"
          message="Try relaxing your temperature, weight, or waterproof filters."
          action={
            <button type="button" className="btn btn--secondary" onClick={handleResetFilters}>
              Clear All Filters
            </button>
          }
        />
      )}

      {!loading && !error && items.length > 0 && (
        <>
          <div className="gear-grid">
            {items.map((item) => (
              <GearCard
                key={item.id}
                item={item}
                inLocker={isInLocker(item.id)}
                onToggleLocker={toggleLockerItem}
              />
            ))}
          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            total={total}
            pageSize={filters.pageSize}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
}
