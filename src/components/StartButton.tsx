"use client";

import { Play } from "lucide-react";
import MenuButton from "@/components/MenuButton";
import { levelHref } from "@/lib/levels";
import { currentLevel, useProgress } from "@/lib/progress";

/** "Starten" opens Level 1 the first time; afterwards it continues with the next unfinished level. */
export default function StartButton() {
  const progress = useProgress();
  const started = Object.keys(progress.stars).length > 0;
  const level = currentLevel(progress) ?? 12;
  return <MenuButton href={levelHref(level)} label={started ? "Weiterspielen" : "Starten"} icon={Play} primary />;
}
