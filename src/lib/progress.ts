"use client";

import { useSyncExternalStore } from "react";
import { createStore } from "./store";
import { clearReviews, getReviews, saveSubmission } from "./reviews";
import type { ReviewCase } from "@/components/level/ErrorReview";
import { LEVEL_COUNT } from "./levels";
import { resetCode, recordCode } from "./pseudocode";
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
/** `part`: only one part (a tree, a phase) was wrong; the player corrects it and the level goes on. */
export type LevelResult = { level: number; earned: 1 | 2; passed: boolean; errors?: ReviewCase[]; failed?: boolean; part?: boolean; id?: number };
let attempt: Attempt = EMPTY_ATTEMPT;
let results = 0;
let active = false;
let toast: LevelResult | undefined;
export function dismissLevelResult() { toast = undefined; emit(); }
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(listener => listener());
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

/** Counters of the running attempt for `level` (empty while another level's attempt is stored). */
export function useAttempt(level: number): Attempt {
  const current = useSyncExternalStore(subscribe, () => attempt, () => EMPTY_ATTEMPT);
  return current.level === level ? current : EMPTY_ATTEMPT;
}
/** The level that was just finished, until its result screen is continued. */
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
  resetCode(level);
  clearReviews(level);
  active = true;
  attempt = { ...EMPTY_ATTEMPT, level };
  emit();
}
/** Leaving the levels (menu, chapter selection, restart): the next visit is a fresh attempt. */
export function leaveLevel() { active = false; }

export function noteMistake(level: number) {
  recordCode(level, "Prüfung: noch nicht richtig", ["Ergebnis ← falsch", "Fehler wird für die Auswertung berücksichtigt"], "check");
  change(level, current => ({ mistakes: current.mistakes + 1 }));
  playSound("error");
}
export function noteUndo(level: number) { recordCode(level, "Rückgängig", ["Zustand ← vorheriger gespeicherter Zustand", "// Baum, Ablage und Auswahl werden entsprechend der Aufgabe wiederhergestellt."], "event"); change(level, current => ({ undos: current.undos + 1 })); }
export function noteSwap(level: number) { change(level, current => ({ swaps: current.swaps + 1 })); }
export function noteTool(level: number, tool: Tool) {
  change(level, current => current.tools.includes(tool) ? {} : { tools: [...current.tools, tool] });
}

/**
 * Checks a finished part (a tree, a phase) right away. A wrong part counts as a mistake and opens its error
 * screen at once; afterwards the player corrects it in place. A right part closes a review still left open.
 */
export function checkPart(level: number, key: string, cases: ReviewCase[]): boolean {
  const errors = saveSubmission(level, key, cases);
  if (!errors.length) {
    if (toast?.part) { toast = undefined; emit(); }
    return true;
  }
  noteMistake(level);
  toast = { level, earned: 1, passed: false, failed: true, part: true, errors, id: ++results };
  emit();
  return false;
}

export function completeLevel(level: number) {
  const errors = getReviews(level);
  const series = [1,4,5,6,7,8,9,10,11].includes(level);
  recordCode(level,"Level auswerten",[...(series ? ["prüfe alle gespeicherten Versuche", `AnzahlFehler ← ${errors.length}`, `AnzahlFehler = 0 → ${errors.length===0?"wahr":"falsch"}`] : ["Die aktuelle Aufgabenprüfung wurde bestanden"]),errors.length ? "Zeige Losescreen und gesammelte Fehlerauswertung" : "Vergib Abschlussstern und prüfe die Zusatzchallenge"],"check");
  if (errors.length) {
    noteMistake(level);
    toast = { level, earned: 1, passed: false, failed: true, errors };
    emit();
    return false;
  }
  const current = attempt.level === level ? attempt : { ...EMPTY_ATTEMPT, level };
  const passed = challengePassed(CHALLENGES[level], current);
  const earned: 1 | 2 = passed ? 2 : 1;
  const saved = store.get();
  const best = Math.max(saved.stars[level] ?? 0, earned) as 1 | 2;
  if (saved.stars[level] !== best) store.set({ ...saved, stars: { ...saved.stars, [level]: best } });
  // Replaying the level ("wiederholen") starts the counters anew; tools used in Freies Spiel stay.
  attempt = { ...EMPTY_ATTEMPT, level, tools: current.tools };
  toast = { level, earned, passed, errors: getReviews(level) };
  emit();
  playSound("complete");
  return true;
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
