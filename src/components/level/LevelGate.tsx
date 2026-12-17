"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/lib/hydrated";
import { isUnlocked, useProgress } from "@/lib/progress";

/** A level that is still locked cannot be opened through its address: it leads to the level selection. */
export default function LevelGate({ level, children }: { level: number; children: ReactNode }) {
  const hydrated = useHydrated();
  const progress = useProgress();
  const router = useRouter();
  const locked = hydrated && !isUnlocked(progress, level);
  useEffect(() => { if (locked) router.replace("/kapitel"); }, [locked, router]);
  return locked ? null : <>{children}</>;
}
