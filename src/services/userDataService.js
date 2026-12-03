import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase.js";
import { storageService } from "./storageService.js";

const COLLECTION = "nomadpack_users";
const CLOUD_TIMEOUT_MS = 1800;

const hydratedUsers = new Set();
const inFlightHydration = new Map();
let cloudCooldownUntil = 0;

function withTimeout(promise, ms = CLOUD_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Firestore request timed out")), ms)
    )
  ]);
}

function isCloudReady() {
  return Boolean(db) && Date.now() >= cloudCooldownUntil;
}

export const userDataService = {
  async hydrateUserState(userId, { force = false } = {}) {
    if (!userId || !isCloudReady()) return null;
    if (!force && hydratedUsers.has(userId)) return null;
    if (inFlightHydration.has(userId)) {
      return inFlightHydration.get(userId);
    }

    const task = (async () => {
      try {
        const ref = doc(db, COLLECTION, userId);
        const snap = await withTimeout(getDoc(ref));
        hydratedUsers.add(userId);
        if (!snap.exists()) return null;

        const data = snap.data();
        if (Array.isArray(data.lockerIds)) {
          storageService.saveLocker(userId, data.lockerIds);
        }
        if (
          Array.isArray(data.expeditions) &&
          (data.schemaVersion >= 2 || data.expeditions.length > 0)
        ) {
          storageService.saveExpeditions(userId, data.expeditions);
        }
        if (
          data.gearOverrides &&
          typeof data.gearOverrides === "object" &&
          data.schemaVersion >= 2
        ) {
          storageService.saveGearOverrides(userId, data.gearOverrides);
        }
        return data;
      } catch {
        cloudCooldownUntil = Date.now() + 60_000;
        return null;
      } finally {
        inFlightHydration.delete(userId);
      }
    })();

    inFlightHydration.set(userId, task);
    return task;
  },

  async syncUserState(userId) {
    if (!userId || !isCloudReady()) return false;

    const payload = {
      schemaVersion: 2,
      lockerIds: storageService.getLocker(userId),
      expeditions: storageService.getExpeditions(userId) || [],
      gearOverrides: storageService.getGearOverrides(userId),
      updatedAt: new Date().toISOString()
    };

    try {
      const ref = doc(db, COLLECTION, userId);
      await withTimeout(setDoc(ref, payload, { merge: true }), 2500);
      return true;
    } catch {
      cloudCooldownUntil = Date.now() + 60_000;
      return false;
    }
  },

  getLockerIds(userId) {
    return storageService.getLocker(userId);
  },

  async saveLockerIds(userId, lockerIds) {
    storageService.saveLocker(userId, lockerIds);
    if (userId && isCloudReady()) {
      try {
        await withTimeout(
          setDoc(
            doc(db, COLLECTION, userId),
            { lockerIds, updatedAt: new Date().toISOString() },
            { merge: true }
          ),
          2500
        );
      } catch {
        cloudCooldownUntil = Date.now() + 60_000;
      }
    }
    return lockerIds;
  }
};
