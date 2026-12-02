import { useCallback, useEffect, useRef, useState } from "react";

export function useFetch(fetcher, deps = [], { enabled = true, initialData = null } = {}) {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(Boolean(enabled));
  const [error, setError] = useState(null);
  const requestSeqRef = useRef(0);
  const fetcherRef = useRef(fetcher);

  fetcherRef.current = fetcher;

  const execute = useCallback(
    async (signal) => {
      const seq = ++requestSeqRef.current;
      setLoading(true);
      setError(null);

      try {
        const result = await fetcherRef.current(signal);
        if (seq === requestSeqRef.current && !signal?.aborted) {
          setData(result);
          setLoading(false);
        }
        return result;
      } catch (err) {
        if (err?.name === "AbortError") {
          return undefined;
        }
        if (seq === requestSeqRef.current) {
          setError(err?.message || "Failed to load data.");
          setLoading(false);
        }
        return undefined;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    execute(controller.signal);

    return () => {
      controller.abort();
    };
  }, [enabled, execute]);

  const refetch = useCallback(() => {
    const controller = new AbortController();
    return execute(controller.signal);
  }, [execute]);

  return { data, loading, error, refetch, setData };
}
