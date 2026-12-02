import { useCallback, useEffect, useMemo, useState } from "react";
import { gearApi } from "../services/gearApi.js";
import { userDataService } from "../services/userDataService.js";

export function useGearLocker(userId) {
  const [lockerIds, setLockerIds] = useState(() => userDataService.getLockerIds(userId));
  const [lockerItems, setLockerItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function sync() {
      if (userId) {
        await userDataService.hydrateUserState(userId);
      }
      if (active) {
        setLockerIds(userDataService.getLockerIds(userId));
      }
    }
    sync();
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadItems() {
      if (lockerIds.length === 0) {
        setLockerItems([]);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const items = await gearApi.getGearByIds(lockerIds, {
          userId,
          signal: controller.signal
        });
        if (active) {
          setLockerItems(items);
          setLoading(false);
        }
      } catch (err) {
        if (err?.name !== "AbortError" && active) {
          setError(err?.message || "Could not load gear locker.");
          setLoading(false);
        }
      }
    }

    loadItems();
    return () => {
      active = false;
      controller.abort();
    };
  }, [lockerIds, userId]);

  const isInLocker = useCallback(
    (gearId) => lockerIds.includes(gearId),
    [lockerIds]
  );

  const toggleLockerItem = useCallback(
    async (gearId) => {
      const nextIds = lockerIds.includes(gearId)
        ? lockerIds.filter((id) => id !== gearId)
        : [gearId, ...lockerIds];
      setLockerIds(nextIds);
      await userDataService.saveLockerIds(userId, nextIds);
      return nextIds;
    },
    [lockerIds, userId]
  );

  const removeLockerItem = useCallback(
    async (gearId) => {
      const nextIds = lockerIds.filter((id) => id !== gearId);
      setLockerIds(nextIds);
      await userDataService.saveLockerIds(userId, nextIds);
    },
    [lockerIds, userId]
  );

  const lockerStats = useMemo(() => {
    const totalWeightGrams = lockerItems.reduce((sum, item) => sum + item.weightGrams, 0);
    const totalValueUsd = lockerItems.reduce((sum, item) => sum + item.priceUsd, 0);
    return {
      count: lockerIds.length,
      totalWeightGrams,
      totalValueUsd
    };
  }, [lockerIds.length, lockerItems]);

  return {
    lockerIds,
    lockerItems,
    lockerStats,
    loading,
    error,
    isInLocker,
    toggleLockerItem,
    removeLockerItem
  };
}
