"use client";

import { levelHref } from "@/lib/levels";
import { dismissLevelResult, leaveLevel } from "@/lib/progress";

/** Hand-in version: reloading the page clears attempt, reviews and decorations like a new visit. */
export function restartTutorialLevel(level: number) {
  leaveLevel();
  dismissLevelResult();
  window.location.hash = `${levelHref(level)}?attempt=${Date.now().toString(36)}`;
  window.location.reload();
}
