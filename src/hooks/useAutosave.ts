import { useEffect, useRef } from 'react';

/**
 * Calls `save(value)` 800 ms after `value` stops changing, skipping the first render (nothing has changed yet).
 * Used by the cost planner, the claim wizard and the private note (plan 5.3).
 */
export function useAutosave<T>(value: T, save: (value: T) => void, { delay = 800, enabled = true }: { delay?: number; enabled?: boolean } = {}): void {
  const latest = useRef(save);
  latest.current = save;
  const first = useRef(true);
  const serialized = JSON.stringify(value);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!enabled) return;
    const id = setTimeout(() => latest.current(JSON.parse(serialized) as T), delay);
    return () => clearTimeout(id);
  }, [serialized, delay, enabled]);
}
