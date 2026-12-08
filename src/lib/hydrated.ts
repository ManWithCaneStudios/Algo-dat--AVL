"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
/** False during server rendering and hydration, true afterwards: for content that depends on localStorage. */
export function useHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
