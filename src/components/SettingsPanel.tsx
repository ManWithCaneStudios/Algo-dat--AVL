"use client";

import { useEffect, useId, useState } from "react";
import { Check, LockOpen, RotateCcw, Trash2, Volume2, VolumeX } from "lucide-react";
import PawIcon from "@/components/PawIcon";
import { playSound } from "@/lib/audio";
import { useHydrated } from "@/lib/hydrated";
import { LEVEL_COUNT } from "@/lib/levels";
import { resetProgress, starCount, unlockAll, useProgress } from "@/lib/progress";
import { resetSettings, updateSettings, useSettings } from "@/lib/settings";

/*
 * All sizes are in em: the settings page and the pause menu only set the font size of the panel,
 * and everything inside scales with it.
 */
const outlineButton =
  "inline-flex items-center justify-center gap-[0.45em] rounded-[0.7em] border-[3px] border-line bg-cream-light px-[1.1em] py-[0.55em] font-semibold text-ink " +
  "transition-[background-color,border-color,transform] duration-150 hover:border-[#d2c6a9] hover:bg-white active:scale-[0.985] " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line disabled:hover:bg-cream-light " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-[0.5em]">
      <h2 id={id} className="text-[1.15em] font-extrabold">{title}</h2>
      <div className="divide-y-2 divide-line rounded-[0.8em] border-2 border-line bg-cream-light px-[1em]">{children}</div>
    </section>
  );
}

function ToggleRow({ label, description, checked, onChange, animate }: { label: string; description?: string; checked: boolean; onChange: (value: boolean) => void; animate: boolean }) {
  const id = useId();
  return (
    <div className="flex items-center gap-[1em] py-[0.75em]">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <span className="block font-bold">{label}</span>
        {description && <span id={`${id}-description`} className="mt-[0.1em] block text-[0.8em] leading-snug text-ink/70">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? `${id}-description` : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-[1.75em] w-[3.1em] shrink-0 cursor-pointer rounded-full ${animate ? "transition-colors duration-200" : ""} ${checked ? "bg-forest" : "bg-[#d9d0bb]"} focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest`}
      >
        <span className="sr-only">{checked ? "An" : "Aus"}</span>
        <span
          aria-hidden="true"
          className={`absolute top-[0.2em] left-[0.2em] size-[1.35em] rounded-full bg-cream-light shadow-[0_2px_4px_rgba(20,20,20,0.25)] ${animate ? "transition-transform duration-200 ease-out" : ""} ${checked ? "translate-x-[1.35em]" : ""}`}
        />
      </button>
    </div>
  );
}

function VolumeRow({ volume }: { volume: number }) {
  const id = useId();
  const Icon = volume === 0 ? VolumeX : Volume2;
  return (
    <div className="flex flex-wrap items-center gap-x-[1em] gap-y-[0.4em] py-[0.75em]">
      <label htmlFor={id} className="flex items-center gap-[0.4em] font-bold">
        <Icon aria-hidden="true" strokeWidth={2} className="size-[1.1em]" />
        Lautstärke
      </label>
      <div className="flex min-w-[12em] flex-1 items-center gap-[0.8em]">
        <div className="relative h-[2em] flex-1">
          <input
            id={id}
            type="range"
            min={0}
            max={100}
            step={5}
            value={volume}
            aria-valuetext={`${volume} Prozent`}
            onChange={event => updateSettings({ volume: Number(event.target.value) })}
            onPointerUp={() => playSound("click")}
            onKeyUp={event => { if (event.key.startsWith("Arrow") || event.key === "Home" || event.key === "End") playSound("click"); }}
            className="paw-range peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
          />
          <div aria-hidden="true" className="absolute inset-x-[1em] top-1/2 h-[0.5em] -translate-y-1/2 overflow-hidden rounded-full bg-[#e3dac4]">
            <div className="h-full rounded-full bg-sage" style={{ width: `${volume}%` }} />
          </div>
          <span
            aria-hidden="true"
            style={{ left: `calc((100% - 2em) * ${volume / 100})` }}
            className="absolute top-0 size-[2em] rounded-full shadow-[0_3px_8px_-2px_rgba(20,20,20,0.45)] peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest"
          >
            <PawIcon className="size-full" background="#2f4a3b" stroke="#faf6ec" strokeWidth={16} />
          </span>
        </div>
        <output htmlFor={id} className="w-[3.4em] shrink-0 text-right font-bold tabular-nums">{volume} %</output>
      </div>
    </div>
  );
}

function ProgressSection() {
  const progress = useProgress();
  const [confirming, setConfirming] = useState(false);
  const done = Object.keys(progress.stars).length;
  return (
    <Section title="Fortschritt">
      <div className="flex flex-col gap-[0.75em] py-[0.85em]">
        <p className="text-[0.9em]">
          <strong>{done} von {LEVEL_COUNT}</strong> Leveln geschafft · <strong>{starCount(progress)} von {LEVEL_COUNT * 2}</strong> Sternen gesammelt.
          <span className="block text-[0.9em] text-ink/70">Ein Stern für jedes geschaffte Level, ein zweiter für die Challenge des Levels.</span>
        </p>
        {confirming ? (
          <div role="alertdialog" aria-label="Fortschritt wirklich löschen?" className="flex flex-wrap items-center gap-[0.6em] rounded-[0.7em] bg-[#fff0d6] p-[0.7em]">
            <p className="min-w-[10em] flex-1 text-[0.9em] font-semibold">Wirklich alle Sterne löschen? Das lässt sich nicht rückgängig machen.</p>
            <button type="button" autoFocus onClick={() => setConfirming(false)} className={outlineButton}>Abbrechen</button>
            <button type="button" onClick={() => { resetProgress(); setConfirming(false); }}
              className={`${outlineButton} border-[#b84d32] bg-[#b84d32] text-cream-light hover:border-[#9c3f28] hover:bg-[#9c3f28]`}>
              <Trash2 aria-hidden="true" strokeWidth={2} className="size-[1em]" />Löschen
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-[0.6em]">
            <button type="button" disabled={!!progress.unlockedAll} onClick={unlockAll} className={outlineButton}>
              {progress.unlockedAll ? <Check aria-hidden="true" strokeWidth={2.5} className="size-[1em]" /> : <LockOpen aria-hidden="true" strokeWidth={2} className="size-[1em]" />}
              {progress.unlockedAll ? "Alle Level freigeschaltet" : "Alle Level freischalten"}
            </button>
            <button type="button" disabled={done === 0 && !progress.unlockedAll} onClick={() => setConfirming(true)} className={outlineButton}>
              <Trash2 aria-hidden="true" strokeWidth={2} className="size-[1em]" />Fortschritt zurücksetzen
            </button>
          </div>
        )}
      </div>
    </Section>
  );
}

/**
 * Settings for the settings page and the pause menu. `compact` hides the descriptions and the
 * progress section, so the panel fits on the hanging board of the pause menu.
 */
export default function SettingsPanel({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const settings = useSettings();
  const ready = useHydrated();
  const [resetDone, setResetDone] = useState(false);
  useEffect(() => {
    if (!resetDone) return;
    const timer = window.setTimeout(() => setResetDone(false), 2200);
    return () => window.clearTimeout(timer);
  }, [resetDone]);

  return (
    <div className={`flex flex-col ${compact ? "gap-[0.9em]" : "gap-[1.4em]"} ${className}`}>
      <Section title="Audio">
        <VolumeRow volume={settings.volume} />
        <ToggleRow label="Musik" description={compact ? undefined : "Ruhige Hintergrundmusik in den Menüs und Leveln."}
          checked={settings.music} onChange={music => updateSettings({ music })} animate={ready} />
      </Section>
      <Section title="Tutorial">
        <ToggleRow label="Sprachausgabe" description={compact ? undefined : "Die Mentorkatze liest ihre Erklärungen vor. Die Lautstärke gilt auch für die Stimme."}
          checked={settings.voice} onChange={voice => updateSettings({ voice })} animate={ready} />
        <ToggleRow label="Balancefaktor anzeigen" description={compact ? undefined : "Der Balancefaktor wird ab Level 5 automatisch berechnet und angezeigt."}
          checked={settings.showBalance} onChange={showBalance => updateSettings({ showBalance })} animate={ready} />
        <ToggleRow label="Hinweise anzeigen" description={compact ? undefined : "Die Mentorkatze erklärt neue Aufgaben von selbst. Tipps gibt es jederzeit über den Hinweis-Button."}
          checked={settings.hints} onChange={hints => updateSettings({ hints })} animate={ready} />
      </Section>
      <div className="flex flex-col items-center gap-[0.4em]">
        <button type="button" onClick={() => { resetSettings(); setResetDone(true); }} className={outlineButton}>
          <RotateCcw aria-hidden="true" strokeWidth={2} className="size-[1em]" />
          Einstellungen zurücksetzen
        </button>
        <p role="status" className={compact ? "sr-only" : `text-[0.8em] text-forest transition-opacity duration-300 ${resetDone ? "opacity-100" : "opacity-0"}`}>
          {resetDone ? "Standardwerte wiederhergestellt." : "\u00a0"}
        </p>
      </div>
      {!compact && <ProgressSection />}
      {!compact && process.env.NODE_ENV === "development" && <Section title="Entwicklung">
        <ToggleRow label="Dev-Navigation" description="Nur in der Entwicklungsversion: In den Leveln erscheinen oben rechts „Dev: Zurück“ und „Dev: Weiter“, um zwischen allen Aufgabenteilen zu springen."
          checked={settings.devNavigation} onChange={devNavigation => updateSettings({ devNavigation })} animate={ready} />
      </Section>}
    </div>
  );
}
