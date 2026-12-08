"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";
import { LEVEL_COUNT } from "./levels";
import { playSound } from "./audio";

/**
 * Best result per finished level: 1 star = finished, 2 stars = finished without a mistake.
 * `unlockedAll` opens every level (for presentations), without handing out stars.
 */
export type Progress = { stars: Record<number, 1 | 2>; unlockedAll?: boolean };
const store = createStore<Progress>("avl-progress-v1", { stars: {} });

// Mistakes of the current attempt, per level. Kept in memory only: a new attempt starts clean.
const mistakes = new Map<number, number>();
let activeLevel: number | undefined;

export function useProgress(): Progress {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}

/** Called whenever a level screen shows: a different level than before starts a new attempt. */
export function enterLevel(level: number) {
  if (activeLevel === level) return;
  activeLevel = level;
  mistakes.set(level, 0);
}
/** Leaving the levels (menu, chapter selection, restart): the next visit is a fresh attempt. */
export function leaveLevel() { activeLevel = undefined; }

export function noteMistake(level: number) {
  mistakes.set(level, (mistakes.get(level) ?? 0) + 1);
  playSound("error");
}

export function completeLevel(level: number) {
  const earned: 1 | 2 = mistakes.get(level) ? 1 : 2;
  const current = store.get();
  const best = Math.max(current.stars[level] ?? 0, earned) as 1 | 2;
  if (current.stars[level] !== best) store.set({ ...current, stars: { ...current.stars, [level]: best } });
  mistakes.set(level, 0);
  playSound("complete");
}

export function resetProgress() { store.set({ stars: {} }); mistakes.clear(); }
export function unlockAll() { store.set({ ...store.get(), unlockedAll: true }); }

/** The first level without stars, or undefined when every level is finished. */
export function currentLevel(progress: Progress): number | undefined {
  for (let level = 1; level <= LEVEL_COUNT; level++) if (!progress.stars[level]) return level;
}
/** Finished levels, the next one and (after "alle freischalten") every level can be played. */
export function isUnlocked(progress: Progress, level: number): boolean {
  const current = currentLevel(progress);
  return !!progress.unlockedAll || !!progress.stars[level] || current === undefined || level <= current;
}
export function starCount(progress: Progress, levels?: number[]): number {
  return (levels ?? Object.keys(progress.stars).map(Number)).reduce((sum, level) => sum + (progress.stars[level] ?? 0), 0);
}
