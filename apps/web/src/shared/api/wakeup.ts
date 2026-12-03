import { useSyncExternalStore } from "react";

// Render's free plan puts the API to sleep; the first request can take ~50 s.
// A request that stays pending longer than this shows a friendly "waking up" notice.
export const WAKE_DELAY_MS = 4000;

let pending = 0;
let waking = false;
const timers = new Set<ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function setWaking(value: boolean) {
  if (waking === value) return;
  waking = value;
  emit();
}

/** Wrap a backend request so slow responses switch the app into the waking state. */
export async function trackBackendRequest<T>(request: Promise<T>): Promise<T> {
  pending += 1;
  const timer = setTimeout(() => {
    timers.delete(timer);
    if (pending > 0) setWaking(true);
  }, WAKE_DELAY_MS);
  timers.add(timer);
  try {
    return await request;
  } finally {
    clearTimeout(timer);
    timers.delete(timer);
    pending -= 1;
    if (pending <= 0) {
      pending = 0;
      setWaking(false);
    }
  }
}

export function useServerWaking() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => waking,
    () => false,
  );
}
