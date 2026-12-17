"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { createExerciseSet, createFreshExerciseSet, type ExerciseSet } from "@/lib/tutorial-exercises";

const Context = createContext<ExerciseSet | null>(null);
const RerollContext = createContext<(() => void) | null>(null);
export function TutorialExercises({ seed, children }: { seed: number; children: ReactNode }) {
  const [exercises, setExercises] = useState(() => createExerciseSet(seed));
  function reroll() {
    const nextSeed = crypto.getRandomValues(new Uint32Array(1))[0];
    setExercises(previous => createFreshExerciseSet(previous, nextSeed));
  }
  return <RerollContext.Provider value={reroll}><Context.Provider value={exercises}>{children}</Context.Provider></RerollContext.Provider>;
}
export function useRerollTutorialExercises() {
  const reroll = useContext(RerollContext);
  if (!reroll) throw new Error("TutorialExercises provider is missing");
  return reroll;
}
export function useTutorialExercises() {
  const exercises = useContext(Context);
  if (!exercises) throw new Error("TutorialExercises provider is missing");
  return exercises;
}
