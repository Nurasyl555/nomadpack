import {
  DEFAULT_GEAR_FILTERS,
  EXPEDITION_DIFFICULTIES,
  INITIAL_GUEST_EXPEDITIONS,
  WEATHER_CONDITIONS,
  evaluateExpeditionLoadout
} from "../data/models.js";
import { storageService } from "./storageService.js";
import { userDataService } from "./userDataService.js";

const BASE_URL = import.meta.env.BASE_URL || "/";

export class ApiError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function parseCacheMeta(response) {
  const isCached = response.headers.get("X-NomadPack-Cache") === "HIT";
  const cachedAtRaw = response.headers.get("X-NomadPack-Cached-At");
  return {
    isCached,
    cachedAt: cachedAtRaw ? Number(cachedAtRaw) : null
  };
}

async function fetchCatalogWithOverrides({ userId = null, signal } = {}) {
  const url = `${BASE_URL}api/gear.json`;
  let response;

  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new ApiError(
      "Network unavailable and no cached catalog data found.",
      503
    );
  }

  if (!response.ok) {
    throw new ApiError(`Failed to load gear catalog (${response.status})`, response.status);
  }

  const cacheMeta = parseCacheMeta(response);
  const rawItems = await response.json();
  const overrides = storageService.getGearOverrides(userId);

  const items = (Array.isArray(rawItems) ? rawItems : []).map((item) => {
    const patch = overrides[item.id];
    return patch ? { ...item, ...patch } : item;
  });

  return { items, cacheMeta };
}

function buildSeedExpeditions(userId) {
  const seed = INITIAL_GUEST_EXPEDITIONS.map((exp, idx) => ({
    ...exp,
    id: userId ? `exp-${userId.slice(0, 6)}-${idx + 1}` : exp.id
  }));

  const overrides = storageService.getGearOverrides(userId);
  for (const exp of seed) {
    for (const gearId of exp.packedItemIds || []) {
      overrides[gearId] = {
        ...(overrides[gearId] || {}),
        stockStatus: "packed",
        packedInExpeditionId: exp.id
      };
    }
  }
  storageService.saveGearOverrides(userId, overrides);
  storageService.saveExpeditions(userId, seed);
  return seed;
}

function ensureUserExpeditions(userId) {
  const existing = storageService.getExpeditions(userId);
  if (existing !== null) return existing;
  return buildSeedExpeditions(userId);
}

function persistExpeditions(userId, list) {
  storageService.saveExpeditions(userId, list);
  if (userId) {
    void userDataService.syncUserState(userId);
  }
}

function validateExpeditionPayload(payload) {
  const title = String(payload?.title || "").trim();
  const location = String(payload?.location || "").trim();
  const days = Number(payload?.days);
  const expectedTempC = Number(payload?.expectedTempC);
  const maxWeightGrams = Number(payload?.maxWeightGrams);
  const budgetUsd = Number(payload?.budgetUsd);
  const weatherCondition = payload?.weatherCondition;
  const difficulty = payload?.difficulty;

  if (title.length < 3) {
    throw new ApiError("Expedition title must be at least 3 characters.", 422);
  }
  if (location.length < 2) {
    throw new ApiError("Location is required.", 422);
  }
  if (!Number.isFinite(days) || days < 1 || days > 60) {
    throw new ApiError("Duration must be between 1 and 60 days.", 422);
  }
  if (!Number.isFinite(expectedTempC) || expectedTempC < -50 || expectedTempC > 45) {
    throw new ApiError("Expected temperature must be between -50°C and 45°C.", 422);
  }
  if (!Number.isFinite(maxWeightGrams) || maxWeightGrams < 1000 || maxWeightGrams > 40000) {
    throw new ApiError("Weight limit must be between 1000g and 40000g.", 422);
  }
  if (!Number.isFinite(budgetUsd) || budgetUsd < 100 || budgetUsd > 50000) {
    throw new ApiError("Budget must be between $100 and $50,000.", 422);
  }
  if (!WEATHER_CONDITIONS.includes(weatherCondition)) {
    throw new ApiError("Invalid weather condition selected.", 422);
  }
  if (!EXPEDITION_DIFFICULTIES.includes(difficulty)) {
    throw new ApiError("Invalid difficulty level selected.", 422);
  }

  return {
    title,
    location,
    days,
    expectedTempC,
    maxWeightGrams,
    budgetUsd,
    weatherCondition,
    difficulty
  };
}

export const gearApi = {
  async getGearList(params = {}, { userId = null, signal } = {}) {
    const query = { ...DEFAULT_GEAR_FILTERS, ...params };
    await delay(140, signal);

    const { items: catalog, cacheMeta } = await fetchCatalogWithOverrides({ userId, signal });
    let filtered = [...catalog];

    const search = String(query.search || "").trim().toLowerCase();
    if (search) {
      filtered = filtered.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          item.brand.toLowerCase().includes(search) ||
          item.sku.toLowerCase().includes(search) ||
          item.materials.toLowerCase().includes(search) ||
          item.description.toLowerCase().includes(search)
      );
    }

    if (query.category !== "ALL") {
      filtered = filtered.filter((item) => item.category === query.category);
    }

    if (query.season !== "ALL") {
      filtered = filtered.filter((item) => item.season === query.season);
    }

    if (query.maxWeight !== "ALL") {
      const limit = Number(query.maxWeight);
      if (Number.isFinite(limit) && limit > 0) {
        filtered = filtered.filter((item) => item.weightGrams <= limit);
      }
    }

    if (query.waterproof !== "ALL") {
      if (query.waterproof === "WATERPROOF_ONLY") {
        filtered = filtered.filter(
          (item) => item.waterproofRating !== "None" && item.waterproofRating !== "DWR"
        );
      } else {
        filtered = filtered.filter((item) => item.waterproofRating === query.waterproof);
      }
    }

    if (query.tempTarget !== "ALL") {
      const targetTemp = Number(query.tempTarget);
      if (Number.isFinite(targetTemp)) {
        filtered = filtered.filter((item) => item.minTempC <= targetTemp);
      }
    }

    if (query.stockStatus !== "ALL") {
      filtered = filtered.filter((item) => item.stockStatus === query.stockStatus);
    }

    const sortDir = query.sortOrder === "desc" ? -1 : 1;
    const sortBy = query.sortBy || "name";
    filtered.sort((a, b) => {
      const valA = a[sortBy];
      const valB = b[sortBy];
      if (typeof valA === "number" && typeof valB === "number") {
        return (valA - valB) * sortDir;
      }
      return String(valA).localeCompare(String(valB)) * sortDir;
    });

    const pageSize = Math.max(1, Math.min(48, Number(query.pageSize) || 12));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.max(1, Math.min(totalPages, Number(query.page) || 1));
    const start = (page - 1) * pageSize;

    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      totalPages,
      cacheMeta
    };
  },

  async getGearById(id, { userId = null, signal } = {}) {
    await delay(100, signal);
    const { items, cacheMeta } = await fetchCatalogWithOverrides({ userId, signal });
    const found = items.find((item) => item.id === id);

    if (!found) {
      throw new ApiError(`Gear item "${id}" was not found.`, 404);
    }

    return { item: found, cacheMeta };
  },

  async getGearByIds(ids = [], { userId = null, signal } = {}) {
    const { items } = await fetchCatalogWithOverrides({ userId, signal });
    const idSet = new Set(ids);
    return items.filter((item) => idSet.has(item.id));
  },

  async getExpeditions({ userId = null, signal } = {}) {
    await delay(120, signal);
    if (userId) {
      await userDataService.hydrateUserState(userId);
    }
    const { items: catalog } = await fetchCatalogWithOverrides({ userId, signal });
    const expeditions = ensureUserExpeditions(userId);
    const catalogMap = new Map(catalog.map((item) => [item.id, item]));

    return expeditions.map((exp) => {
      const packedItems = (exp.packedItemIds || [])
        .map((id) => catalogMap.get(id))
        .filter(Boolean);
      return {
        ...exp,
        packedItems,
        evaluation: evaluateExpeditionLoadout(exp, packedItems)
      };
    });
  },

  async createExpedition(payload, { userId = null } = {}) {
    await delay(150);
    const clean = validateExpeditionPayload(payload);
    const expeditions = ensureUserExpeditions(userId);
    const now = new Date().toISOString();

    const newExpedition = {
      id: `exp-${Date.now()}`,
      ...clean,
      status: "Planning",
      packedItemIds: [],
      createdAt: now,
      updatedAt: now
    };

    const updated = [newExpedition, ...expeditions];
    persistExpeditions(userId, updated);
    return {
      ...newExpedition,
      packedItems: [],
      evaluation: evaluateExpeditionLoadout(newExpedition, [])
    };
  },

  async seedStarterExpeditions({ userId = null } = {}) {
    await delay(120);
    const seeded = buildSeedExpeditions(userId);
    if (userId) {
      void userDataService.syncUserState(userId);
    }
    const { items: catalog } = await fetchCatalogWithOverrides({ userId });
    const catalogMap = new Map(catalog.map((item) => [item.id, item]));
    return seeded.map((exp) => {
      const packedItems = (exp.packedItemIds || [])
        .map((id) => catalogMap.get(id))
        .filter(Boolean);
      return {
        ...exp,
        packedItems,
        evaluation: evaluateExpeditionLoadout(exp, packedItems)
      };
    });
  },

  async updateExpedition(id, payload, { userId = null } = {}) {
    await delay(150);
    const expeditions = ensureUserExpeditions(userId);
    const index = expeditions.findIndex((e) => e.id === id);
    if (index === -1) {
      throw new ApiError("Expedition not found.", 404);
    }

    const clean = validateExpeditionPayload({ ...expeditions[index], ...payload });
    const merged = {
      ...expeditions[index],
      ...clean,
      updatedAt: new Date().toISOString()
    };

    const { items: catalog } = await fetchCatalogWithOverrides({ userId });
    const packedItems = catalog.filter((i) => merged.packedItemIds.includes(i.id));
    const evaluation = evaluateExpeditionLoadout(merged, packedItems);

    if (merged.status !== "Completed") {
      merged.status = evaluation.passed ? "Packed & Ready" : "Planning";
    }

    const nextList = [...expeditions];
    nextList[index] = merged;
    persistExpeditions(userId, nextList);

    return { ...merged, packedItems, evaluation };
  },

  async deleteExpedition(id, { userId = null } = {}) {
    await delay(120);
    const expeditions = ensureUserExpeditions(userId);
    const target = expeditions.find((e) => e.id === id);
    if (!target) {
      throw new ApiError("Expedition not found.", 404);
    }

    const overrides = storageService.getGearOverrides(userId);
    for (const gearId of target.packedItemIds || []) {
      if (overrides[gearId]?.packedInExpeditionId === id) {
        overrides[gearId] = {
          ...overrides[gearId],
          stockStatus: "available",
          packedInExpeditionId: null
        };
      }
    }
    storageService.saveGearOverrides(userId, overrides);

    const remaining = expeditions.filter((e) => e.id !== id);
    persistExpeditions(userId, remaining);
    return { deletedId: id };
  },

  async packGearToExpedition({ expeditionId, gearId, userId = null }) {
    await delay(140);
    const expeditions = ensureUserExpeditions(userId);
    const expIndex = expeditions.findIndex((e) => e.id === expeditionId);
    if (expIndex === -1) throw new ApiError("Expedition not found.", 404);

    const targetExp = expeditions[expIndex];
    if (targetExp.status === "Completed") {
      throw new ApiError("Cannot modify a completed expedition.", 409);
    }

    const { items: catalog } = await fetchCatalogWithOverrides({ userId });
    const gear = catalog.find((g) => g.id === gearId);
    if (!gear) throw new ApiError("Gear item not found.", 404);

    if (gear.stockStatus === "maintenance") {
      throw new ApiError(`${gear.name} is currently under maintenance.`, 409);
    }
    if (targetExp.packedItemIds.includes(gearId)) {
      throw new ApiError(`${gear.name} is already packed in this expedition.`, 409);
    }
    if (gear.stockStatus === "packed" && gear.packedInExpeditionId !== expeditionId) {
      throw new ApiError(`${gear.name} is already packed in another expedition.`, 409);
    }

    const overrides = storageService.getGearOverrides(userId);
    overrides[gearId] = {
      ...(overrides[gearId] || {}),
      stockStatus: "packed",
      packedInExpeditionId: expeditionId
    };
    storageService.saveGearOverrides(userId, overrides);

    const updatedExp = {
      ...targetExp,
      packedItemIds: [...targetExp.packedItemIds, gearId],
      updatedAt: new Date().toISOString()
    };

    const updatedCatalog = catalog.map((item) =>
      item.id === gearId ? { ...item, ...overrides[gearId] } : item
    );
    const packedItems = updatedCatalog.filter((item) =>
      updatedExp.packedItemIds.includes(item.id)
    );
    const evaluation = evaluateExpeditionLoadout(updatedExp, packedItems);
    updatedExp.status = evaluation.passed ? "Packed & Ready" : "Planning";

    const nextList = [...expeditions];
    nextList[expIndex] = updatedExp;
    persistExpeditions(userId, nextList);

    return { ...updatedExp, packedItems, evaluation };
  },

  async unpackGearFromExpedition({ expeditionId, gearId, userId = null }) {
    await delay(120);
    const expeditions = ensureUserExpeditions(userId);
    const expIndex = expeditions.findIndex((e) => e.id === expeditionId);
    if (expIndex === -1) throw new ApiError("Expedition not found.", 404);

    const targetExp = expeditions[expIndex];
    if (targetExp.status === "Completed") {
      throw new ApiError("Cannot unpack a completed expedition.", 409);
    }

    const overrides = storageService.getGearOverrides(userId);
    overrides[gearId] = {
      ...(overrides[gearId] || {}),
      stockStatus: "available",
      packedInExpeditionId: null
    };
    storageService.saveGearOverrides(userId, overrides);

    const updatedExp = {
      ...targetExp,
      packedItemIds: targetExp.packedItemIds.filter((id) => id !== gearId),
      updatedAt: new Date().toISOString()
    };

    const { items: catalog } = await fetchCatalogWithOverrides({ userId });
    const packedItems = catalog.filter((item) =>
      updatedExp.packedItemIds.includes(item.id)
    );
    const evaluation = evaluateExpeditionLoadout(updatedExp, packedItems);
    updatedExp.status = evaluation.passed ? "Packed & Ready" : "Planning";

    const nextList = [...expeditions];
    nextList[expIndex] = updatedExp;
    persistExpeditions(userId, nextList);

    return { ...updatedExp, packedItems, evaluation };
  },

  async completeExpedition({ expeditionId, userId = null }) {
    await delay(160);
    const expeditions = ensureUserExpeditions(userId);
    const expIndex = expeditions.findIndex((e) => e.id === expeditionId);
    if (expIndex === -1) throw new ApiError("Expedition not found.", 404);

    const targetExp = expeditions[expIndex];
    if (targetExp.packedItemIds.length === 0) {
      throw new ApiError("Pack at least one item before completing an expedition.", 422);
    }

    const { items: catalog } = await fetchCatalogWithOverrides({ userId });
    const overrides = storageService.getGearOverrides(userId);
    const wearLoss = targetExp.difficulty === "Alpine Extreme" ? 4 : 2;

    for (const gearId of targetExp.packedItemIds) {
      const current = catalog.find((item) => item.id === gearId);
      if (!current) continue;
      const nextDurability = Math.max(10, current.durability - wearLoss);
      overrides[gearId] = {
        ...(overrides[gearId] || {}),
        durability: nextDurability,
        stockStatus: nextDurability < 30 ? "maintenance" : "available",
        packedInExpeditionId: null
      };
    }
    storageService.saveGearOverrides(userId, overrides);

    const completedExp = {
      ...targetExp,
      status: "Completed",
      updatedAt: new Date().toISOString()
    };
    const nextList = [...expeditions];
    nextList[expIndex] = completedExp;
    persistExpeditions(userId, nextList);

    const packedItems = catalog
      .map((i) => (overrides[i.id] ? { ...i, ...overrides[i.id] } : i))
      .filter((i) => completedExp.packedItemIds.includes(i.id));

    return {
      ...completedExp,
      packedItems,
      evaluation: evaluateExpeditionLoadout(completedExp, packedItems)
    };
  },

  async getDashboardAnalytics({ userId = null, signal } = {}) {
    await delay(120, signal);
    const { items: catalog, cacheMeta } = await fetchCatalogWithOverrides({ userId, signal });
    const expeditions = ensureUserExpeditions(userId);

    const totalGear = catalog.length;
    const availableCount = catalog.filter((i) => i.stockStatus === "available").length;
    const packedCount = catalog.filter((i) => i.stockStatus === "packed").length;
    const maintenanceCount = catalog.filter((i) => i.stockStatus === "maintenance").length;

    const avgWeightGrams = Math.round(
      catalog.reduce((sum, item) => sum + item.weightGrams, 0) / (totalGear || 1)
    );
    const totalCatalogValue = catalog.reduce((sum, item) => sum + item.priceUsd, 0);
    const alpineRatedCount = catalog.filter((item) => item.minTempC <= -15).length;

    const categoryMap = new Map();
    const seasonMap = new Map();

    for (const item of catalog) {
      const cat = categoryMap.get(item.category) || {
        name: item.category,
        count: 0,
        avgWeightGrams: 0,
        totalWeight: 0
      };
      cat.count += 1;
      cat.totalWeight += item.weightGrams;
      cat.avgWeightGrams = Math.round(cat.totalWeight / cat.count);
      categoryMap.set(item.category, cat);

      const sea = seasonMap.get(item.season) || { name: item.season, count: 0 };
      sea.count += 1;
      seasonMap.set(item.season, sea);
    }

    return {
      summary: {
        totalGear,
        availableCount,
        packedCount,
        maintenanceCount,
        avgWeightGrams,
        totalCatalogValue,
        alpineRatedCount,
        expeditionsCount: expeditions.length,
        readyExpeditionsCount: expeditions.filter((e) => e.status === "Packed & Ready").length
      },
      byCategory: Array.from(categoryMap.values()),
      bySeason: Array.from(seasonMap.values()),
      cacheMeta
    };
  }
};
