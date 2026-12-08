"use client";

import { Star } from "lucide-react";
import { CHALLENGES } from "@/lib/challenges";
import { useLevelToast } from "@/lib/progress";

/** Shows the stars of a level that was just finished, also after moving on to the next level. */
export default function LevelToast() {
  const result = useLevelToast();
  if (!result) return null;
  const challenge = CHALLENGES[result.level];
  return (
    <div role="status" className="pointer-events-none fixed top-[max(10px,calc(16*var(--u)))] left-1/2 z-[70] w-[min(92vw,460px)] -translate-x-1/2 animate-fade-up">
      <div className="flex items-center gap-3 rounded-2xl border-2 border-[#c4901d] bg-cream-light px-4 py-3 shadow-[0_18px_40px_-18px_rgba(20,20,20,0.55)]">
        <span className="flex shrink-0" role="img" aria-label={`${result.earned} von 2 Sternen`}>
          {[1, 2].map(star => <Star key={star} aria-hidden="true" strokeWidth={1.75} fill={star <= result.earned ? "#f5c542" : "#fffdf7"} stroke={star <= result.earned ? "#c4901d" : "#cfc4aa"} className="size-8" />)}
        </span>
        <div className="min-w-0 text-sm leading-snug">
          <p className="text-base font-extrabold">Level {result.level} geschafft!</p>
          <p>{result.passed ? `Challenge „${challenge.title}“ geschafft.` : `Challenge „${challenge.title}“ verpasst. Den zweiten Stern kannst du dir in der Levelauswahl noch holen.`}</p>
        </div>
      </div>
    </div>
  );
}
