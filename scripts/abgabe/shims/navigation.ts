"use client";

import { useMemo, useSyncExternalStore } from "react";

/*
 * Hand-in version: the pages live behind the "#" of index.html (index.html#/kapitel), so the game
 * also runs when the file is opened with a double-click. This replaces next/navigation.
 */

/** The current route, e.g. "/tutorial/level-3?attempt=…" ("/" for the start page). */
export function currentRoute(): string {
  return typeof window === "undefined" ? "/" : decodeURI(window.location.hash.slice(1)) || "/";
}
export function subscribeRoute(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}
export function splitRoute(route: string): { path: string; query: string } {
  const index = route.indexOf("?");
  return index < 0 ? { path: route, query: "" } : { path: route.slice(0, index), query: route.slice(index + 1) };
}
/** "/kapitel" becomes "#/kapitel"; anything else (external links, "#…") stays as it is. */
export function toHash(href: string): string {
  return href.startsWith("/") ? `#${href}` : href;
}

const router = {
  push(href: string) { window.location.hash = toHash(href).slice(1); },
  replace(href: string) { window.location.replace(toHash(href)); },
  back() { window.history.back(); },
  forward() { window.history.forward(); },
  refresh() { /* nothing to refresh without a server */ },
  prefetch() { /* everything is already loaded */ },
};
export function useRouter() { return router; }

export function usePathname(): string {
  return useSyncExternalStore(subscribeRoute, () => splitRoute(currentRoute()).path, () => "/");
}
export function useSearchParams(): URLSearchParams {
  const query = useSyncExternalStore(subscribeRoute, () => splitRoute(currentRoute()).query, () => "");
  return useMemo(() => new URLSearchParams(query), [query]);
}
