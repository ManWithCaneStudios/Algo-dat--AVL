"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, House, LayoutList, Play, RotateCcw, Settings } from "lucide-react";
import PawIcon from "@/components/PawIcon";
import SettingsPanel from "@/components/SettingsPanel";
import { levelHref } from "@/lib/levels";
import { leaveLevel } from "@/lib/progress";

type PauseMenuProps = {
  level: number;
  open: boolean;
  onClose: () => void;
};

const OUTLINE = "#2b2521";

/** A sisal post like on the start screen. */
function Post({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const stripes: number[] = [];
  for (let sy = y + 16; sy < y + h; sy += 24) stripes.push(sy);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} className="fill-wood" />
      <g fill="none" strokeWidth={3} className="stroke-wood-dark">
        {stripes.map(sy => <path key={sy} d={`M${x + 1.5} ${sy} Q${x + w / 2} ${sy + w * 0.4} ${x + w - 1.5} ${sy}`} />)}
      </g>
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={OUTLINE} strokeWidth={3} />
    </g>
  );
}

/**
 * The mentor cat, curled up and fast asleep (asset 864x693). Origin: middle of the seat. Her paws rest
 * on the seat; the round belly below them disappears behind its front edge.
 */
function SleepingMentor() {
  return (
    <g>
      <image href="/assets/cat-sleeping.png" x={-150} y={-222} width={300} height={241} className="pause-breathe" />
      <g className="pause-zzz" fill="#faf6ec" stroke={OUTLINE} strokeWidth={1.5} fontWeight={800} fontFamily="var(--font-nunito), sans-serif">
        <text x={34} y={-166} fontSize={24}>z</text>
        <text x={56} y={-196} fontSize={30}>z</text>
        <text x={84} y={-230} fontSize={38}>Z</text>
      </g>
    </g>
  );
}

/** A green paw cushion and a ball of wool. Origin: middle of the seat. */
function Toys() {
  return (
    <g>
      <path d="M -128 0 C -136 -32 -112 -46 -50 -46 C 12 -46 34 -32 26 0 Z" fill="#49684e" stroke={OUTLINE} strokeWidth={3} />
      <path d="M -108 -30 C -90 -38 -20 -40 6 -30" fill="none" stroke="#6f8f72" strokeWidth={4} strokeLinecap="round" />
      <g fill="#86a487" transform="translate(-52 -20)">
        <ellipse cx={0} cy={4} rx={11} ry={8} /><ellipse cx={-13} cy={-6} rx={4} ry={5} /><ellipse cx={-4} cy={-11} rx={4} ry={5} /><ellipse cx={5} cy={-11} rx={4} ry={5} /><ellipse cx={14} cy={-6} rx={4} ry={5} />
      </g>
      <g className="pause-thread">
        <path d="M 112 -18 C 150 -6 146 26 150 56 C 154 86 136 104 148 136" fill="none" stroke="#c96f5c" strokeWidth={5} strokeLinecap="round" />
      </g>
      <circle cx={80} cy={-40} r={40} fill="#de8a76" stroke={OUTLINE} strokeWidth={3} />
      <g fill="none" stroke="#b8604f" strokeWidth={3} strokeLinecap="round">
        <path d="M 46 -58 C 70 -46 92 -46 114 -56" />
        <path d="M 42 -38 C 66 -22 98 -24 118 -38" />
        <path d="M 54 -10 C 66 -40 72 -64 64 -78" />
        <path d="M 86 -2 C 98 -30 104 -56 98 -78" />
      </g>
    </g>
  );
}

/** Beam, posts, ropes and seats of the pause scene (coordinates of a 1200x900 stage). */
function PauseScene() {
  return (
    <svg viewBox="0 0 1200 900" aria-hidden="true" focusable="false" className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible md:block">
      <Post x={135} y={80} w={60} h={800} />
      <Post x={1005} y={80} w={60} h={800} />
      {[165, 1035].map(cx => <rect key={cx} x={cx - 85} y={872} width={170} height={28} rx={10} className="fill-wood-dark" stroke={OUTLINE} strokeWidth={3} />)}
      {/* Ropes of the board */}
      {[420, 780].map(x => (
        <g key={x}>
          <path d={`M${x} 90 L${x} 262`} stroke={OUTLINE} strokeWidth={13} />
          <path d={`M${x} 90 L${x} 262`} stroke="#d8a36c" strokeWidth={8} />
          <path d={`M${x - 4} 90 L${x + 4} 262`} stroke="#a8743f" strokeWidth={8} strokeDasharray="3 7" />
        </g>
      ))}
      {/* Beam */}
      <rect x={92} y={46} width={1016} height={46} rx={14} className="fill-wood" stroke={OUTLINE} strokeWidth={3} />
      <g fill="none" className="stroke-wood-dark" strokeWidth={3} strokeLinecap="round">
        <path d="M150 62 C 260 56 330 70 440 62" /><path d="M560 76 C 660 70 760 82 880 74" /><path d="M930 60 C 980 56 1020 64 1060 60" />
      </g>
      {[115, 1085].map(cx => <circle key={cx} cx={cx} cy={69} r={11} fill="#c89267" stroke={OUTLINE} strokeWidth={2.5} />)}
      {/* Potted plant standing on the beam, its tendrils hang down in front of it (asset 372x785) */}
      <image href="/assets/plant.png" x={222} y={-20} width={136} height={287} />
      <g stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round">
        <path d="M 269 22 L 311 22 L 305 47 L 275 47 Z" fill="#cf8a63" />
        <path d="M 279 31 Q 290 34 301 31" fill="none" stroke="#b86e4b" strokeWidth={2.5} strokeLinecap="round" />
        <rect x={264} y={11} width={52} height={13} rx={3} fill="#b86e4b" />
      </g>
      {/* Seats */}
      <g transform="translate(165 640)">
        <SleepingMentor />
        <rect x={-155} y={0} width={310} height={34} rx={10} className="fill-wood" stroke={OUTLINE} strokeWidth={3} />
      </g>
      <g transform="translate(1035 610)">
        <Toys />
        <rect x={-142} y={0} width={284} height={34} rx={10} className="fill-wood" stroke={OUTLINE} strokeWidth={3} />
      </g>
    </svg>
  );
}

const boardButton =
  "relative flex h-[3.4em] w-full shrink-0 items-center justify-center rounded-[0.7em] font-semibold tracking-wide select-none " +
  "transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";
const primaryButton = `${boardButton} bg-forest text-cream-light shadow-[0_6px_18px_-8px_rgba(47,74,59,0.6)] hover:bg-forest-dark`;
const secondaryButton = `${boardButton} border-[3px] border-line bg-cream-light text-ink hover:border-[#d2c6a9] hover:bg-white`;
const buttonIcon = "absolute left-[1.1em] top-1/2 size-[1.3em] -translate-y-1/2";

/**
 * Pause menu of the levels: a board hanging from a beam between two scratching posts. The mentor cat
 * sleeps on the left seat, the toys wait on the right one. Below `md` only the board is shown.
 */
export default function PauseMenu({ level, open, onClose }: PauseMenuProps) {
  const router = useRouter();
  const [view, setView] = useState<"menu" | "settings">("menu");
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstButtonRef = useRef<HTMLButtonElement>(null);

  function close() { setView("menu"); onClose(); }

  // Give the focus back to the "Menü" button (or wherever it was) when the menu closes.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (view === "settings") setView("menu"); else onClose();
      } else if (event.key === "Tab" && dialogRef.current) {
        // Keep the focus inside the menu.
        const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled])")];
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, view, onClose]);

  // Focus the first control whenever the board shows a new view.
  useEffect(() => {
    if (!open) return;
    if (view === "menu") firstButtonRef.current?.focus();
    else dialogRef.current?.querySelector<HTMLElement>("[data-settings-back]")?.focus();
  }, [open, view]);

  if (!open) return null;

  function restart() {
    leaveLevel();
    const href = levelHref(level);
    // On the level's own page a refresh renders it anew with fresh exercises; otherwise go there.
    if (window.location.pathname === href) router.refresh(); else router.push(href);
    close();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-[3px]" onClick={close}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="pause-stage relative flex w-full max-w-sm animate-fade-up flex-col items-center @container md:block md:aspect-[4/3] md:w-[min(94vw,calc(90dvh*4/3))] md:max-w-none"
      >
        <PauseScene />

        {/* Cloud with the title */}
        <h2 id={titleId} onClick={event => event.stopPropagation()}
          className="relative z-20 -mb-6 flex h-24 w-60 items-center justify-center gap-2 text-3xl font-extrabold md:absolute md:top-[16%] md:left-1/2 md:mb-0 md:h-[13.5%] md:w-[27%] md:-translate-x-1/2 md:gap-[0.3em] md:text-[3.3cqw]">
          <svg viewBox="0 0 300 130" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
            <path d="M 62 118 C 20 120 4 88 28 70 C 14 40 48 16 80 30 C 96 4 142 0 162 24 C 184 2 230 10 236 40 C 272 34 294 62 278 88 C 296 110 270 126 246 118 Z" fill="#faf6ec" stroke={OUTLINE} strokeWidth={3} strokeLinejoin="round" />
          </svg>
          <PawIcon className="relative size-[1em]" strokeWidth={22} />
          <span className="relative">Pause</span>
        </h2>

        {/* The board */}
        <div onClick={event => event.stopPropagation()}
          className="relative z-10 w-full rounded-[22px] border-[8px] border-wood bg-cream px-5 pt-10 pb-5 shadow-[0_0_0_3px_#2b2521,0_30px_60px_-30px_rgba(0,0,0,0.6)] md:absolute md:top-[27%] md:left-[30%] md:max-h-[71%] md:w-[40%] md:overflow-y-auto md:rounded-[2cqw] md:border-[0.8cqw] md:px-[2.6cqw] md:pt-[4.6cqw] md:pb-[2.6cqw]">
          {view === "menu" ? (
            <nav aria-label="Pausenmenü" className="flex flex-col gap-3 text-lg md:gap-[1.5cqw] md:text-[2.05cqw]">
              <button ref={firstButtonRef} type="button" onClick={close} className={primaryButton}>
                <Play aria-hidden="true" strokeWidth={1.75} fill="currentColor" className={buttonIcon} />Fortsetzen
              </button>
              <button type="button" onClick={restart} className={secondaryButton}>
                <RotateCcw aria-hidden="true" strokeWidth={1.75} className={buttonIcon} />Neu starten
              </button>
              <button type="button" onClick={() => setView("settings")} className={secondaryButton}>
                <Settings aria-hidden="true" strokeWidth={1.75} className={buttonIcon} />Einstellungen
              </button>
              <Link href="/kapitel" onClick={leaveLevel} className={secondaryButton}>
                <LayoutList aria-hidden="true" strokeWidth={1.75} className={buttonIcon} />Levelauswahl
              </Link>
              <Link href="/" onClick={leaveLevel} className={secondaryButton}>
                <House aria-hidden="true" strokeWidth={1.75} className={buttonIcon} />Hauptmenü
              </Link>
            </nav>
          ) : (
            <div className="flex flex-col gap-3 md:gap-[1.2cqw]">
              <div className="flex items-center gap-3 text-base md:text-[1.6cqw]">
                <button type="button" data-settings-back onClick={() => setView("menu")}
                  className="flex items-center gap-[0.3em] rounded-[0.6em] border-[3px] border-line bg-cream-light px-[0.8em] py-[0.35em] font-semibold hover:border-[#d2c6a9] hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest">
                  <ArrowLeft aria-hidden="true" strokeWidth={2} className="size-[1.1em]" />Zurück
                </button>
                <h3 className="text-[1.25em] font-extrabold">Einstellungen</h3>
              </div>
              <SettingsPanel compact className="text-base md:text-[1.5cqw]" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
