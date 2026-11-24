"use client";

import { useSyncExternalStore } from "react";

/**
 * The current time as an external store, so nothing reads the clock during
 * prerender (the server snapshot is 0). It ticks once a second only while at
 * least one component asked for `active`; otherwise it holds the time of the
 * first read, which is enough for "is this date past" checks.
 */
let current = 0;
let subscribers = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function getSnapshot() {
  if (!current) current = Date.now();
  return current;
}

function subscribeTicking(cb: () => void) {
  listeners.add(cb);
  subscribers++;
  if (!timer) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
  }
  return () => {
    listeners.delete(cb);
    subscribers--;
    if (subscribers === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const subscribeStatic = () => () => {};

export function useNow(active: boolean) {
  return useSyncExternalStore(active ? subscribeTicking : subscribeStatic, getSnapshot, () => 0);
}
