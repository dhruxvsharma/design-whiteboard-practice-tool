"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny device-local store backed by localStorage. Each store is one JSON
 * value under one key. Replace with the backend when it exists.
 */
export function createStore<T>(key: string, empty: T) {
  let cacheRaw: string | null = null;
  let cacheVal: T = empty;
  const listeners = new Set<() => void>();

  function get(): T {
    if (typeof window === "undefined") return empty;
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(key);
    } catch {}
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      try {
        cacheVal = raw ? (JSON.parse(raw) as T) : empty;
      } catch {
        cacheVal = empty;
      }
    }
    return cacheVal;
  }

  function subscribe(cb: () => void) {
    listeners.add(cb);
    const onStorage = (e: StorageEvent) => e.key === key && cb();
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener("storage", onStorage);
    };
  }

  return {
    get,
    use: () => useSyncExternalStore(subscribe, get, () => empty),
    set(next: T | ((prev: T) => T)) {
      const value = typeof next === "function" ? (next as (p: T) => T)(get()) : next;
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        return false;
      }
      listeners.forEach((l) => l());
      return true;
    },
  };
}
