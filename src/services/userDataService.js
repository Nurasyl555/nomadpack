import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../firebase.js";
import { storageService } from "./storageService.js";

const COLLECTION = "nomadpack_users";

export const userDataService = {
  async hydrateUserState(userId) {
    if (!userId || !db) return null;

    try {
      const ref = doc(db, COLLECTION, userId);
      const snap = await getDoc(ref);
      if (!snap.exists()) return null;

      const data = snap.data();
      if (Array.isArray(data.lockerIds)) {
        storageService.saveLocker(userId, data.lockerIds);
      }
      if (Array.isArray(data.expeditions)) {
        storageService.saveExpeditions(userId, data.expeditions);
      }
      if (data.gearOverrides && typeof data.gearOverrides === "object") {
        storageService.saveGearOverrides(userId, data.gearOverrides);
      }
      return data;
    } catch {
      // Offline or Firestore rules restricted — keep local scoped cache
      return null;
    }
  },

  async syncUserState(userId) {
    if (!userId || !db) return false;

    const payload = {
      lockerIds: storageService.getLocker(userId),
      expeditions: storageService.getExpeditions(userId) || [],
      gearOverrides: storageService.getGearOverrides(userId),
      updatedAt: new Date().toISOString()
    };

    try {
      const ref = doc(db, COLLECTION, userId);
      await setDoc(ref, payload, { merge: true });
      return true;
    } catch {
      return false;
    }
  },

  getLockerIds(userId) {
    return storageService.getLocker(userId);
  },

  async saveLockerIds(userId, lockerIds) {
    storageService.saveLocker(userId, lockerIds);
    if (userId && db) {
      try {
        await setDoc(
          doc(db, COLLECTION, userId),
          { lockerIds, updatedAt: new Date().toISOString() },
          { merge: true }
        );
      } catch {
        // Preserved in user-scoped local cache when offline
      }
    }
    return lockerIds;
  }
};
