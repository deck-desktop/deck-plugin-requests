// State that outlives the Requests pane. Deck unmounts a tab that is not in view, so anything in
// useState is gone when the user comes back: responses, a send still running, the open sub-tab.
// useKept is useState backed by a module-level map instead, so a send that finishes while the tab
// is hidden still lands, and is there on return. Memory only: a Deck restart starts empty, and a
// plugin reload re-imports this module with a fresh map.
import { useCallback, useSyncExternalStore } from "react";

const values = new Map<string, unknown>();
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function useKept<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  if (!values.has(key)) values.set(key, initial);
  const value = useSyncExternalStore(subscribe, () => values.get(key) as T);
  const set = useCallback((next: T | ((prev: T) => T)) => {
    const prev = values.get(key) as T;
    const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
    if (v === prev) return;
    values.set(key, v);
    listeners.forEach((f) => f());
  }, [key]);
  return [value, set];
}
