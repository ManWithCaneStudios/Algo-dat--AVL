"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";
import { LEVEL_COUNT } from "./levels";
import { playSound } from "./audio";
import { CHALLENGES, EMPTY_ATTEMPT, challengePassed, type Attempt, type Tool } from "./challenges";

/**
 * Best result per finished level: 1 star = finished, 2 stars = finished with the level's challenge.
 * `unlockedAll` opens every level (for presentations), without handing out stars.
 */
export type Progress = { stars: Record<number, 1 | 2>; unlockedAll?: boolean };
const store = createStore<Progress>("avl-progress-v1", { stars: {} });

export function useProgress(): Progress {
  return useSyncExternalStore(store.subscribe, store.get, store.getServer);
}

// ── The current attempt (in memory only: a new attempt starts clean) ──
export type LevelResult = { level: number; earned: 1 | 2; passed: boolean };
let attempt: Attempt = EMPTY_ATTEMPT;
let active = false;
let toast: LevelResult | undefined;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

/** Counters of the running attempt for `level` (empty while another level's attempt is stored). */
export function useAttempt(level: number): Attempt {
  const current = useSyncExternalStore(subscribe, () => attempt, () => EMPTY_ATTEMPT);
  return current.level === level ? current : EMPTY_ATTEMPT;
}
/** The level that was just finished, for a few seconds. */
export function useLevelToast(): LevelResult | undefined {
  return useSyncExternalStore(subscribe, () => toast, () => undefined);
}

function change(level: number, update: (current: Attempt) => Partial<Attempt>) {
  const current = attempt.level === level ? attempt : { ...EMPTY_ATTEMPT, level };
  attempt = { ...current, ...update(current) };
  emit();
}

/** Called whenever a level screen shows: a different level than before starts a new attempt. */
export function enterLevel(level: number) {
  if (active && attempt.level === level) return;
  active = true;
  attempt = { ...EMPTY_ATTEMPT, level };
  emit();
}
/** Leaving the levels (menu, chapter selection, restart): the next visit is a fresh attempt. */
export function leaveLevel() { active = false; }

export function noteMistake(level: number) {
  change(level, current => ({ mistakes: current.mistakes + 1 }));
  playSound("error");
}
export function noteUndo(level: number) { change(level, current => ({ undos: current.undos + 1 })); }
export function noteSwap(level: number) { change(level, current => ({ swaps: current.swaps + 1 })); }
export function noteTool(level: number, tool: Tool) {
  change(level, current => current.tools.includes(tool) ? {} : { tools: [...current.tools, tool] });
}

export function completeLevel(level: number) {
  const current = attempt.level === level ? attempt : { ...EMPTY_ATTEMPT, level };
  const passed = challengePassed(CHALLENGES[level], current);
  const earned: 1 | 2 = passed ? 2 : 1;
  const saved = store.get();
  const best = Math.max(saved.stars[level] ?? 0, earned) as 1 | 2;
  if (saved.stars[level] !== best) store.set({ ...saved, stars: { ...saved.stars, [level]: best } });
  // Replaying the level ("wiederholen") starts the counters anew; tools used in Freies Spiel stay.
  attempt = { ...EMPTY_ATTEMPT, level, tools: current.tools };
  toast = { level, earned, passed };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast = undefined; emit(); }, 4500);
  emit();
  playSound("complete");
}

export function resetProgress() { store.set({ stars: {} }); attempt = EMPTY_ATTEMPT; emit(); }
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
