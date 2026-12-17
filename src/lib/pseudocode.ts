"use client";

import { useSyncExternalStore } from "react";
import { automaticVisitLines, rotationLines } from "./pseudocode-steps";
import type { TreeNode } from "./search-tree";
import type { BranchSide, LeftRotation } from "./rotation";

export type CodeKind = "event" | "compare" | "calculate" | "change" | "check";
export type CodeBlock = { text: string; depth?: number };
export type CodeEvent = { id: number; title: string; kind: CodeKind; blocks: CodeBlock[] };
const EMPTY: CodeEvent[] = [];
const animatedEvents = new Set<number>();
export function hasCodeEntrancePlayed(id: number) { return animatedEvents.has(id); }
export function markCodeEntrancePlayed(id: number) { animatedEvents.add(id); }
let levelId = 0;
let enabled = false;
export function setCodeEnabled(value: boolean) {
  enabled = value;
  if (!value && events.length) { events = []; animatedEvents.clear(); emit(); }
}
let events = EMPTY;
let serial = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach(fn => fn());
export function resetCode(level: number) { levelId = level; events = []; animatedEvents.clear(); emit(); }
export function recordCode(level: number, title: string, lines: string[], kind: CodeKind = "event") {
  if (!enabled) return;
  if (levelId !== level) { levelId = level; events = []; animatedEvents.clear(); }
  events = [...events, { id: ++serial, title, kind, blocks: lines.map(line => ({ text: line.trimStart(), depth: (line.length - line.trimStart().length) / 2 })) }];
  emit();
}
function subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }
export function useCode(level: number) {
  const all = useSyncExternalStore(subscribe, () => events, () => EMPTY);
  return levelId === level ? all : EMPTY;
}
export function codeVisit(level: number, value: number, target: number) {
  recordCode(level, `Katze ${value} besuchen`, automaticVisitLines(value,target), "compare");
}
export function codeSwap(level: number, a: number, b: number) {
  recordCode(level, `${a} und ${b} tauschen`, [`a ← Platz von Katze ${a}`, `b ← Platz von Katze ${b}`, "hilfswert ← a.wert", "a.wert ← b.wert", "b.wert ← hilfswert", "Kindverbindungen, Höhen und BF bleiben unverändert"], "change");
}
export function codeRotation(level: number, plan: Pick<LeftRotation, "pivot" | "lifted" | "shelf" | "direction">, before: TreeNode) {
  recordCode(level,`${plan.direction==="left"?"Links":"Rechts"}rotation um ${plan.pivot}`,rotationLines(plan,before),"change");
}
export function codeAttach(level: number, root: number | undefined, parent?: number, side?: BranchSide) {
  recordCode(level, "Ast einsetzen", [
    `ast ← Ast auf Ablage${root === undefined ? "" : ` ab ${root}`}`,
    parent === undefined ? "Wurzel ← ast" : `Knoten(${parent}).${side === "left" ? "links" : "rechts"} ← ast`,
    "Ablage.entfernen(ast)", "Höhen und BF von unten nach oben neu berechnen",
    "// Ob der Platz richtig ist, entscheidet die Aufgabenprüfung.",
  ], "change");
}
export const ORDER_CODE = [
  "Ordnung(k, untereGrenze, obereGrenze):",
  "  falls k = LEER: gib wahr zurück",
  "  falls k.wert ≤ untereGrenze oder k.wert ≥ obereGrenze:",
  "    gib falsch zurück",
  "  gib Ordnung(k.links, untereGrenze, k.wert)",
  "    UND Ordnung(k.rechts, k.wert, obereGrenze) zurück",
  "ordnung ← Ordnung(Wurzel, −∞, +∞)",
];
export const BALANCE_CODE = [
  "Höhe(LEER) = 0",
  "Höhe(k) = 1 + max(Höhe(k.links), Höhe(k.rechts))",
  "BF(k) = Höhe(k.rechts) − Höhe(k.links)",
  "balanciert ← für alle k gilt: |BF(k)| ≤ 1",
];
