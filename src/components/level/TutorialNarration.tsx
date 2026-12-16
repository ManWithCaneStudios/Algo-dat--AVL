"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Volume2, VolumeX } from "lucide-react";
import { getSettings, updateSettings, useSettings } from "@/lib/settings";
import { setNarrationActive } from "@/lib/audio";
import type { TutorialRecording } from "@/lib/tutorial-audio";

export default function TutorialNarration({ recording }: { recording?: TutorialRecording }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [notice, setNotice] = useState("");
  const { volume, voice } = useSettings();
  const source = recording?.src;

  function replay() {
    const element = audio.current;
    const settings = getSettings();
    if (!element || !settings.voice || settings.volume === 0 || document.hidden) return;
    element.currentTime = 0;
    element.volume = settings.volume / 100;
    setNotice("");
    void element.play().catch(error => {
      if (error.name === "AbortError" || error.name === "NotAllowedError") return;
      setNotice("Aufnahme gerade nicht verfügbar.");
    });
  }

  useEffect(() => {
    const element = audio.current;
    replay();
    function hide() { if (document.hidden) element?.pause(); }
    document.addEventListener("visibilitychange", hide);
    return () => {
      element?.pause();
      setNarrationActive(false);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [source, voice]);

  useEffect(() => {
    if (!audio.current) return;
    audio.current.volume = volume / 100;
    if (!voice || volume === 0) audio.current.pause();
  }, [voice, volume]);

  const button = "inline-flex size-10 items-center justify-center rounded-xl border border-line bg-cream-light hover:border-forest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-40";
  return <div className="flex flex-col items-center gap-2" aria-label="Sprachausgabe der Mentorkatze">
    {recording && <audio ref={audio} src={source} preload="metadata"
      onPlay={() => setNarrationActive(true)}
      onPause={() => setNarrationActive(false)}
      onEnded={() => setNarrationActive(false)}
      onError={() => { setNarrationActive(false); setNotice("Aufnahme gerade nicht verfügbar."); }} />}
    <div className="flex gap-2">
      <button type="button" className={button} aria-label={voice ? "Sprachausgabe stummschalten" : "Sprachausgabe einschalten"}
        aria-pressed={!voice} onClick={() => updateSettings({ voice: !voice })}>
        {voice ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
      </button>
      <button type="button" disabled={!recording || !voice || volume === 0} className={button} aria-label="Voiceover erneut abspielen" onClick={replay}>
        <RotateCcw size={18} aria-hidden="true" />
      </button>
    </div>
    {notice && <p role="status" className="max-w-40 text-center text-xs">{notice}</p>}
  </div>;
}
