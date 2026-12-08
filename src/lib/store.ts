/**
 * A tiny persisted store for useSyncExternalStore. The server and the first client render use the
 * defaults; the stored values follow right after hydration, so nothing mismatches.
 */
export function createStore<T extends object>(key: string, defaults: T) {
  let value = defaults;
  let loaded = false;
  const listeners = new Set<() => void>();
  function load() {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) value = { ...defaults, ...JSON.parse(raw) };
    } catch { /* storage unavailable: keep defaults */ }
  }
  // Another tab changed the value: pick it up, so both tabs show the same.
  function onStorage(event: StorageEvent) {
    if (event.key !== key && event.key !== null) return;
    value = defaults;
    loaded = false;
    load();
    listeners.forEach(listener => listener());
  }
  return {
    subscribe(listener: () => void) {
      if (!listeners.size && typeof window !== "undefined") window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (!listeners.size) window.removeEventListener("storage", onStorage);
      };
    },
    get(): T { load(); return value; },
    getServer: (): T => defaults,
    set(next: T) {
      load();
      value = next;
      try { window.localStorage.setItem(key, JSON.stringify(next)); } catch { /* keep in memory only */ }
      listeners.forEach(listener => listener());
    },
    defaults,
  };
}
