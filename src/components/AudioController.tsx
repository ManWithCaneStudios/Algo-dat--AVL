"use client";

import { useEffect, useState } from "react";
import { applyVolume, playSound, setMusic, suspendAudio, unlockAudio } from "@/lib/audio";
import { useSettings } from "@/lib/settings";

/**
 * Starts the audio after the first user gesture (browsers block it before), follows the settings
 * and plays a soft click for every enabled button or link.
 */
export default function AudioController() {
  const { volume, music } = useSettings();
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    function unlock() { unlockAudio(); setUnlocked(true); }
    function click(event: MouseEvent) {
      const target = (event.target as Element | null)?.closest("button, a");
      if (target && !(target as HTMLButtonElement).disabled) playSound("click");
    }
    function visibility() { suspendAudio(document.hidden); }
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    window.addEventListener("click", click);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    applyVolume();
    setMusic(music && volume > 0);
  }, [unlocked, music, volume]);

  return null;
}
