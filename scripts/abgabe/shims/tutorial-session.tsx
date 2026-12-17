"use client";

import { useState, type ReactNode } from "react";
import { TutorialExercises } from "@/components/level/TutorialExercises";

/** Hand-in version of TutorialSession: every visit of a level draws new numbers in the browser. */
export default function TutorialSession({ children }: { children: ReactNode }) {
  const [seed] = useState(() => window.crypto.getRandomValues(new Uint32Array(1))[0] % 2147483647);
  return <TutorialExercises key={seed} seed={seed}>{children}</TutorialExercises>;
}
