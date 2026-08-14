import { useEffect, useRef, useState } from "react";

/**
 * Repeatedly invokes `fetcher` every `intervalMs` milliseconds and returns the latest
 * resolved value. Used to give users a near-real-time "occupied" status for bikes
 * without needing a WebSocket connection.
 */
export function usePolling<T>(fetcher: () => Promise<T>, intervalMs: number, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;

    const tick = async () => {
      try {
        const result = await fetcherRef.current();
        if (!cancelled) {
          setData(result);
        }
      } catch {
        // Silently ignore polling errors; next tick will retry.
      }
    };

    tick();
    const id = setInterval(tick, intervalMs);

    return () => {
      cancelled = true;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps]);

  return data;
}
