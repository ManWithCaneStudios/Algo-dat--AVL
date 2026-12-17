"use client";

import { levelHref } from "./levels";
import { dismissLevelResult, leaveLevel } from "./progress";

/** A full new request also resets component state, reviews, code and decoration sessions. */
export function restartTutorialLevel(level: number) {
  leaveLevel();
  dismissLevelResult();
  // A hard navigation intentionally clears all module-level attempt and decoration state.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`${levelHref(level)}?attempt=${crypto.randomUUID()}`);
}
