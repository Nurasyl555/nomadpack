const PREFIX = "nomadpack_v2";

function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function scopeKey(namespace, userId) {
  const scope = userId ? `user_${userId}` : "guest";
  return `${PREFIX}_${scope}_${namespace}`;
}

export const storageService = {
  getExpeditions(userId) {
    const raw = localStorage.getItem(scopeKey("expeditions", userId));
    const parsed = safeParse(raw, null);
    return Array.isArray(parsed) ? parsed : null;
  },

  saveExpeditions(userId, expeditions) {
    localStorage.setItem(scopeKey("expeditions", userId), JSON.stringify(expeditions));
  },

  getGearOverrides(userId) {
    const raw = localStorage.getItem(scopeKey("gear_overrides", userId));
    const parsed = safeParse(raw, {});
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  },

  saveGearOverrides(userId, overrides) {
    localStorage.setItem(scopeKey("gear_overrides", userId), JSON.stringify(overrides));
  },

  getLocker(userId) {
    const raw = localStorage.getItem(scopeKey("locker", userId));
    const parsed = safeParse(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  },

  saveLocker(userId, lockerIds) {
    localStorage.setItem(scopeKey("locker", userId), JSON.stringify(lockerIds));
  },

  getGuestPreferences() {
    const raw = localStorage.getItem(`${PREFIX}_guest_prefs`);
    const parsed = safeParse(raw, { preferredUnit: "metric" });
    return parsed && typeof parsed === "object" ? parsed : { preferredUnit: "metric" };
  },

  saveGuestPreferences(prefs) {
    localStorage.setItem(`${PREFIX}_guest_prefs`, JSON.stringify(prefs));
  }
};
