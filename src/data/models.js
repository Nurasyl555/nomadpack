export const GEAR_CATEGORIES = [
  "Shelter",
  "Sleep",
  "Apparel",
  "Footwear",
  "Cooking",
  "Safety"
];

export const GEAR_SEASONS = ["Summer", "3-Season", "Winter", "Alpine"];

export const WATERPROOF_RATINGS = ["None", "DWR", "10000mm", "20000mm", "IPX7"];

export const STOCK_STATUSES = ["available", "packed", "maintenance"];

export const WEATHER_CONDITIONS = ["Clear", "Rain", "High Wind", "Snowstorm"];

export const EXPEDITION_DIFFICULTIES = ["Moderate", "Hard", "Alpine Extreme"];

export const DEFAULT_GEAR_FILTERS = {
  search: "",
  category: "ALL",
  season: "ALL",
  maxWeight: "ALL",
  waterproof: "ALL",
  tempTarget: "ALL",
  stockStatus: "ALL",
  sortBy: "name",
  sortOrder: "asc",
  page: 1,
  pageSize: 12
};

export const INITIAL_GUEST_EXPEDITIONS = [
  {
    id: "exp-101",
    title: "Big Almaty Peak Winter Traverse",
    location: "Ile-Alatau, 3680m",
    days: 2,
    expectedTempC: -14,
    weatherCondition: "Snowstorm",
    maxWeightGrams: 9500,
    budgetUsd: 2400,
    difficulty: "Alpine Extreme",
    status: "Planning",
    packedItemIds: ["gear-003", "gear-020", "gear-038", "gear-095"],
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z"
  },
  {
    id: "exp-102",
    title: "Kolsai & Kaindy Ridge Trek",
    location: "Kungey Alatau, 2600m",
    days: 3,
    expectedTempC: 2,
    weatherCondition: "Rain",
    maxWeightGrams: 11000,
    budgetUsd: 1600,
    difficulty: "Moderate",
    status: "Planning",
    packedItemIds: ["gear-001", "gear-019", "gear-039"],
    createdAt: "2026-11-22T14:30:00.000Z",
    updatedAt: "2026-11-22T14:30:00.000Z"
  }
];

export function evaluateExpeditionLoadout(expedition, packedItems) {
  const totalWeightGrams = packedItems.reduce((sum, item) => sum + item.weightGrams, 0);
  const totalCostUsd = packedItems.reduce((sum, item) => sum + item.priceUsd, 0);
  const totalVolumeLiters = Number(
    packedItems.reduce((sum, item) => sum + (item.volumeLiters || 0), 0).toFixed(1)
  );

  const isOverweight = totalWeightGrams > expedition.maxWeightGrams;
  const isOverBudget = totalCostUsd > expedition.budgetUsd;

  const warnings = [];
  const roles = new Set(packedItems.map((item) => item.essentialRole));

  if (packedItems.length === 0) {
    warnings.push("Backpack is empty. Add essential shelter, sleep, and safety gear.");
  }

  if (isOverweight) {
    const excessKg = ((totalWeightGrams - expedition.maxWeightGrams) / 1000).toFixed(2);
    warnings.push(`Weight limit exceeded by ${excessKg} kg.`);
  }

  if (isOverBudget) {
    const overUsd = totalCostUsd - expedition.budgetUsd;
    warnings.push(`Loadout exceeds expedition budget by $${overUsd}.`);
  }

  if (expedition.days >= 2 && !roles.has("shelter")) {
    warnings.push("Multi-day trip missing Shelter (tent or bivy).");
  }

  if (expedition.days >= 2 && !roles.has("sleep_system")) {
    warnings.push("Multi-day trip missing Sleep System (bag or pad).");
  }

  if (!roles.has("first_aid")) {
    warnings.push("No First Aid or emergency survival kit packed.");
  }

  if (!roles.has("hydration_cook")) {
    warnings.push("No hydration filter or cooking stove packed.");
  }

  if (expedition.expectedTempC <= 0) {
    const coldRated = packedItems.some((item) => item.minTempC <= expedition.expectedTempC);
    if (!coldRated) {
      warnings.push(
        `No gear rated for ${expedition.expectedTempC}°C or colder has been packed.`
      );
    }
  }

  if (
    expedition.weatherCondition === "Rain" ||
    expedition.weatherCondition === "Snowstorm"
  ) {
    const hasWaterproofShell = packedItems.some(
      (item) =>
        (item.essentialRole === "shell" || item.essentialRole === "shelter") &&
        (item.waterproofRating === "10000mm" || item.waterproofRating === "20000mm")
    );
    if (!hasWaterproofShell) {
      warnings.push(
        `Weather is ${expedition.weatherCondition}: add 10000mm+ waterproof shell or shelter.`
      );
    }
  }

  let score = 100;
  if (packedItems.length === 0) {
    score = 0;
  } else {
    if (isOverweight) score -= 25;
    if (isOverBudget) score -= 10;
    if (expedition.days >= 2 && !roles.has("shelter")) score -= 20;
    if (expedition.days >= 2 && !roles.has("sleep_system")) score -= 20;
    if (!roles.has("first_aid")) score -= 15;
    if (!roles.has("hydration_cook")) score -= 10;
    if (
      expedition.expectedTempC <= 0 &&
      !packedItems.some((item) => item.minTempC <= expedition.expectedTempC)
    ) {
      score -= 20;
    }
    if (
      (expedition.weatherCondition === "Rain" ||
        expedition.weatherCondition === "Snowstorm") &&
      !packedItems.some(
        (item) =>
          (item.essentialRole === "shell" || item.essentialRole === "shelter") &&
          (item.waterproofRating === "10000mm" || item.waterproofRating === "20000mm")
      )
    ) {
      score -= 15;
    }
  }

  const readinessScore = Math.max(0, Math.min(100, score));
  const passed = packedItems.length > 0 && warnings.length === 0;

  return {
    totalWeightGrams,
    totalCostUsd,
    totalVolumeLiters,
    isOverweight,
    isOverBudget,
    readinessScore,
    warnings,
    passed
  };
}
