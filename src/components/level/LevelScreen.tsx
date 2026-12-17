"use client";

import { useCallback, useEffect, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";
import { DEV_PARTS } from "@/lib/dev-navigation";
import { CircleHelp, Code, House } from "lucide-react";
import { dismissLevelResult, leaveLevel, enterLevel, noteUndo, useLevelToast } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import LevelBackground from "./LevelBackground";
import LevelToast from "./LevelToast";
import PauseMenu from "./PauseMenu";
import TaskPanel from "./TaskPanel";
import PseudocodePanel from "./PseudocodePanel";
import { useCode, setCodeEnabled } from "@/lib/pseudocode";
import HintDialog from "./HintDialog";
import { hintsFor } from "@/lib/hints";
import TutorialDialog from "./TutorialDialog";
import { type TutorialAudioId } from "@/lib/tutorial-audio";

// Bleibt über Runden und Level hinweg erhalten, solange die App offen ist:
// Wer die Aufgabe einklappt, muss das nicht in jedem Level erneut tun.
let rememberedTaskOpen = true;
let rememberedCodeOpen = false;

type LevelScreenProps = {
  level: number;
  devPart?: string;
  title: string;
  /** Einführungstexte der Tutorialkatze; erscheinen beim Betreten des Levels */
  tutorialSteps?: string[];
  tutorialAudioId?: TutorialAudioId;
  pseudocodeEnabled?: boolean;
  onLevelContinue?: () => void;
  /** Inhalt des Aufgaben-Panels */
  task?: React.ReactNode;
  /** Steuerungskarte unter dem Aufgaben-Panel: Fortschritt, Auswahl, Rückmeldungen */
  controls?: React.ReactNode;
  /** Seitenleiste rechts unter Hilfe/Code, z. B. der Ablagestapel */
  side?: React.ReactNode;
  /** Blendet „Bestätigen“ aus, wenn die Karte diese Aktion selbst anbietet */
  hideConfirm?: boolean;
  /** Inhalt des zentralen Arbeitsbereichs (z. B. der AVL-Baum) */
  children?: React.ReactNode;
  onUndo?: () => void;
  onConfirm?: () => void;
  undoDisabled?: boolean;
  confirmDisabled?: boolean;
  wideWorkspace?: boolean;
  onDevSkip?: () => void;
  onDevBack?: () => void;
  devBackHref?: string;
  confirmLabel?: string;
  taskClassName?: string;
  showTutorialInitially?: boolean;
};

const squareButton =
  "flex items-center justify-center rounded-(--lvl-radius) border-[3px] border-line bg-cream-light text-ink " +
  "transition-[background-color,border-color,transform] duration-150 hover:border-[#d2c6a9] hover:bg-white active:scale-[0.97] " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";

const actionButton =
  "flex h-(--lvl-btn-h) w-(--lvl-action-w) items-center justify-center rounded-(--lvl-radius) text-(length:--lvl-text) font-medium " +
  "transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";

/**
 * Grundgerüst eines Tutorial-Levels: Topbar, Aufgaben-Panel mit der
 * Steuerungskarte darunter, Arbeitsbereich, Hilfe-/Code-Buttons, optional eine
 * Seitenleiste rechts und die Aktionen Rückgängig / Bestätigen.
 *
 * Ab `lg` liegt alles absolut nach der 1920x1080-Blaupause, darunter wird
 * der Inhalt untereinander gestapelt. Beim Betreten öffnet sich der
 * Einführungsdialog der Tutorialkatze (außer „Hinweise anzeigen“ ist aus);
 * der Hilfe-Button zeigt ihn erneut. „Menü“ und Escape öffnen das Pausenmenü.
 */
export default function LevelScreen({
  level,
  title,
  tutorialSteps = [],
  tutorialAudioId,
  pseudocodeEnabled = false,
  onLevelContinue,
  task,
  controls,
  side,
  hideConfirm = false,
  children,
  onUndo,
  onConfirm,
  undoDisabled = false,
  confirmDisabled = false,
  wideWorkspace = false,
  devPart,
  confirmLabel = "Bestätigen",
  taskClassName = "",
  showTutorialInitially = true,
}: LevelScreenProps) {
  const router = useRouter();
  const params = useSearchParams();
  const devJump = process.env.NODE_ENV === "development" && params.get("dev") === "1";
  const devIndex = DEV_PARTS.indexOf(devPart ?? (tutorialAudioId === "4" ? "4.1" : tutorialAudioId ?? String(level)));
  function jumpDev(delta: number) { const target=DEV_PARTS[devIndex+delta]; if(target){dismissLevelResult();leaveLevel();router.push(`/tutorial?part=${encodeURIComponent(target)}&dev=1&jump=${Date.now()}`);} }
  const [codeOpenState, setCodeOpenState] = useState(() => rememberedCodeOpen);
  const codeOpen = pseudocodeEnabled && codeOpenState;
  useEffect(() => { setCodeEnabled(pseudocodeEnabled); }, [pseudocodeEnabled]);
  function setCodeOpen(value: boolean | ((current: boolean) => boolean)) {
    const next = typeof value === "function" ? value(codeOpen) : value;
    rememberedCodeOpen = next;
    setCodeOpenState(next);
  }
  const codeEvents = useCode(level);
  const { hints, devNavigation } = useSettings();
  const result = useLevelToast();
  // "auto": opened on entering the level, only shown with hints on; "manual": opened with the help button.
  const [tutorial, setTutorial] = useState<"auto" | "manual" | false>(devJump && tutorialSteps.length > 0 ? "manual" : showTutorialInitially && tutorialSteps.length > 0 ? "auto" : false);
  const tutorialOpen = !result && (tutorial === "manual" || (tutorial === "auto" && hints));
  const setTutorialOpen = (open: boolean) => setTutorial(open ? "manual" : false);
  const [hintOpen, setHintOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const closePause = useCallback(() => setPauseOpen(false), []);

  // Every level screen belongs to an attempt; a new level starts a new one (for the stars).
  useEffect(() => { enterLevel(level); }, [level]);
  // Escape pauses the game, unless a dialog is open that Escape closes instead (result and error screens too).
  useEffect(() => {
    if (tutorialOpen || pauseOpen || hintOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) {
        if (codeOpen) { rememberedCodeOpen = false; setCodeOpenState(false); }
        else setPauseOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tutorialOpen, pauseOpen, codeOpen, hintOpen]);
  const [taskOpen, setTaskOpenState] = useState(() => rememberedTaskOpen);
  function setTaskOpen(open: boolean) {
    rememberedTaskOpen = open;
    setTaskOpenState(open);
  }

  return (
    <main className={`relative isolate flex flex-1 flex-col text-ink lg:h-dvh lg:overflow-hidden ${level === 12 ? "freeroam-workspace" : ""} ${codeOpen ? "code-dock-open" : ""} ${side ? "code-has-tools" : ""}`}>
      <LevelBackground className="absolute inset-0 -z-10 h-full w-full" />
      {/* Jumping between parts is a development aid; it is switched on in the settings. */}
      {process.env.NODE_ENV === "development" && devNavigation && devIndex >= 0 && <div className="fixed top-2 right-2 z-[60] flex gap-2">
        <button type="button" disabled={devIndex===0} onClick={()=>jumpDev(-1)} className="rounded-lg border border-forest/30 bg-cream-light px-3 py-1.5 text-xs font-bold text-forest disabled:opacity-40">← Dev: Zurück</button>
        <button type="button" disabled={devIndex===DEV_PARTS.length-1} onClick={()=>jumpDev(1)} className="rounded-lg border border-forest/30 bg-cream-light px-3 py-1.5 text-xs font-bold text-forest disabled:opacity-40">Dev: Weiter →</button>
      </div>}

      {/* Topbar */}
      <header className="relative flex min-h-[max(64px,calc(120*var(--u)))] shrink-0 items-center rounded-b-(--lvl-radius) bg-bar px-[max(16px,calc(35*var(--u)))] shadow-[0_10px_30px_-18px_rgba(20,20,20,0.4)]">
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setPauseOpen(true)}
          className="relative z-10 flex h-(--lvl-btn-h) w-(--lvl-action-w) items-center gap-[calc(var(--lvl-icon)*0.3)] rounded-(--lvl-radius) bg-forest px-[calc(var(--lvl-icon)*0.9)] text-(length:--lvl-text) font-medium text-cream-light transition-[background-color,transform] duration-150 hover:bg-forest-dark active:scale-[0.985] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest"
        >
          <House aria-hidden="true" strokeWidth={1.75} className="size-(--lvl-icon)" />
          Menü
        </button>
        <h1 className="pointer-events-none absolute inset-x-0 hidden text-center text-(length:--lvl-title) font-extrabold tracking-tight md:block">
          Tutorial Level {level}: {title}
        </h1>
      </header>
      <h1 className="px-4 pt-4 text-2xl font-extrabold tracking-tight md:hidden">
        Tutorial Level {level}: {title}
      </h1>

      {/* Aufgabe; mit Steuerungskarte bilden beide eine Spalte: Die Karte sitzt direkt unter der
          Aufgabe, rückt beim Einklappen nach oben und bekommt bei viel Inhalt Platz vom Aufgaben-Panel. */}
      {controls ? (
        <div className="flex flex-col gap-3 lg:absolute lg:top-(--lvl-panel-top) lg:bottom-[max(16px,calc(24*var(--u)))] lg:left-[calc(35*var(--u))] lg:w-(--lvl-panel-w) lg:gap-(--lvl-card-gap)">
          <TaskPanel open={taskOpen} onOpenChange={setTaskOpen} verticalCollapse={false}
            className={`mx-4 mt-4 lg:m-0 ${taskOpen ? "lg:min-h-(--lvl-panel-min) lg:flex-[0_1_var(--lvl-panel-h)]" : "lg:flex-none"} ${taskClassName}`}>
            {task}
          </TaskPanel>
          <section aria-label="Steuerung"
            className={`control-card mx-4 lg:m-0 lg:shrink-0 lg:overflow-y-auto ${taskOpen ? "lg:max-h-[calc(100%-var(--lvl-panel-min)-var(--lvl-card-gap))]" : "lg:max-h-[calc(100%-var(--lvl-panel-head)-var(--lvl-card-gap))]"}`}>
            {controls}
          </section>
        </div>
      ) : (
        <TaskPanel open={taskOpen} onOpenChange={setTaskOpen}
          className={`mx-4 mt-4 lg:absolute lg:left-[calc(35*var(--u))] lg:top-(--lvl-panel-top) lg:m-0 ${taskOpen ? "lg:h-(--lvl-panel-h) lg:w-(--lvl-panel-w)" : "lg:w-(--lvl-panel-head)"} ${taskClassName}`}>
          {task}
        </TaskPanel>
      )}

      {/* Arbeitsbereich */}
      <section
        aria-label="Arbeitsbereich"
        // Bei eingeklappter Aufgabe rückt der Arbeitsbereich nach links und bekommt den frei gewordenen Platz.
        // Mit Steuerungskarte bleibt die linke Spalte belegt; mit Seitenleiste endet der Bereich vor ihr.
        // Die Seitenleiste liegt darunter: Was die Szene dort zeichnet (der Ast auf der Ablage), bleibt sichtbar und greifbar.
        className={`relative z-10 mx-4 mt-4 min-h-[40vh] flex-1 lg:absolute lg:top-[max(84px,calc(150*var(--u)))] lg:bottom-[max(84px,calc(140*var(--u)))] lg:m-0 lg:min-h-0 lg:transition-[left] lg:duration-300 lg:ease-out motion-reduce:transition-none ${taskOpen || controls ? "lg:left-[calc(555*var(--u))]" : "lg:left-[calc(70*var(--u)+var(--lvl-panel-head))]"} ${side ? "lg:right-[calc(363*var(--u))]" : wideWorkspace ? "lg:right-[calc(200*var(--u))]" : "lg:right-[calc(555*var(--u))]"}`}
      >
        {children}
      </section>

      {/* Seitenleiste unter Hilfe/Code: Ablagestapel, Katzenkorb, Transportbox */}
      {side && <aside aria-label="Werkzeuge" className="mx-4 mt-4 flex flex-col gap-[max(8px,calc(12*var(--u)))] lg:absolute lg:top-(--lvl-side-top) lg:right-[calc(38*var(--u))] lg:bottom-[max(16px,calc(24*var(--u)))] lg:m-0 lg:w-[calc(295*var(--u))]">
        {side}
      </aside>}

      {/* Hilfe / Code */}
      <div className="level-help-tools mx-4 mt-4 flex gap-3 lg:absolute lg:right-[calc(96*var(--u))] lg:top-[max(84px,calc(200*var(--u)))] lg:m-0 lg:flex-col lg:gap-[calc(24*var(--u))]">
        <button
          type="button"
          aria-label="Hinweise anzeigen"
          onClick={() => setHintOpen(true)}
          className={`${squareButton} h-(--lvl-side-h) flex-1 disabled:cursor-not-allowed disabled:opacity-50 lg:w-(--lvl-side-w) lg:flex-none`}
        >
          <CircleHelp aria-hidden="true" strokeWidth={1.5} className="size-(--lvl-side-icon)" />
        </button>
        {pseudocodeEnabled && <button
          type="button"
          aria-label="Code anzeigen"
          aria-expanded={codeOpen}
          aria-controls="pseudocode-panel"
          onClick={() => setCodeOpen(value => !value)}
          className={`${squareButton} h-(--lvl-side-h) flex-1 lg:w-(--lvl-side-w) lg:flex-none`}
        >
          <Code aria-hidden="true" strokeWidth={1.5} className="size-(--lvl-side-icon)" />
        </button>}
      </div>

      {codeOpen && <PseudocodePanel events={codeEvents} onClose={() => setCodeOpen(false)} />}

      {/* Aktionen: auf großen Bildschirmen spannt die Zeile die ganze Breite; nur ihre Knöpfe fangen Klicks ab */}
      <div className="mx-4 my-5 flex justify-center gap-[max(12px,calc(38*var(--u)))] lg:pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-[calc(42*var(--u))] lg:m-0 *:pointer-events-auto">
        <button
          type="button"
          onClick={() => { noteUndo(level); onUndo?.(); }}
          disabled={undoDisabled}
          className={`${actionButton} border-[3px] border-line bg-cream-light hover:border-[#d2c6a9] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40`}
        >
          Rückgängig
        </button>
        {!hideConfirm && <button
          type="button"
          onClick={onConfirm}
          disabled={confirmDisabled}
          className={`${actionButton} bg-forest text-cream-light shadow-[0_6px_18px_-8px_rgba(47,74,59,0.6)] hover:bg-forest-dark disabled:cursor-not-allowed disabled:opacity-40`}
        >
          {confirmLabel}
        </button>}
      </div>

      {hintOpen && <HintDialog hints={hintsFor(tutorialAudioId)} onClose={() => setHintOpen(false)} onTutorial={tutorialSteps.length ? () => { setHintOpen(false); setTutorialOpen(true); } : undefined} />}
      <TutorialDialog
        steps={tutorialSteps}
        audioId={tutorialAudioId}
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
      />
      <PauseMenu level={level} open={pauseOpen} onClose={closePause} />
      <LevelToast level={level} onContinue={onLevelContinue} />
    </main>
  );
}
