"use client";

import { Check, Lightbulb, Star, X } from "lucide-react";
import { CHALLENGES, challengeStatus } from "@/lib/challenges";
import { levelInfo } from "@/lib/levels";
import { useAttempt, useProgress } from "@/lib/progress";
import { useSettings } from "@/lib/settings";

type TaskCardProps = {
  level: number;
  /** Index of the part (Teilaufgabe) within the level, 0-based */
  part: number;
  /** Title of the part; defaults to the name in the level overview */
  title?: string;
  /** e.g. Baum 2 von 3 */
  progress?: { current: number; total: number; label?: string };
  /** What to do right now: one or two short sentences */
  todo: React.ReactNode;
  /** The rule to keep in mind */
  rule?: React.ReactNode;
  /** Extra hints, hidden when "Hinweise anzeigen" is off */
  tips?: React.ReactNode[];
  /** Level specific controls or lists, shown below the current step */
  children?: React.ReactNode;
  /** Secondary controls, shown at the end */
  footer?: React.ReactNode;
};

function StarIcon({ filled, className = "" }: { filled: boolean; className?: string }) {
  return <Star aria-hidden="true" strokeWidth={1.75} fill={filled ? "#f5c542" : "#fffdf7"} stroke={filled ? "#c4901d" : "#cfc4aa"} className={`size-[1.35em] shrink-0 ${className}`} />;
}

/** The two stars of the level: finishing it and its challenge, with the state of this attempt. */
function StarGoals({ level, part }: { level: number; part: number }) {
  const attempt = useAttempt(level);
  const best = useProgress().stars[level] ?? 0;
  const challenge = CHALLENGES[level];
  const status = challengeStatus(challenge, attempt);
  const parts = levelInfo(level).parts.length;
  const chip = "shrink-0 rounded-full px-2 py-0.5 text-[0.78em] font-bold whitespace-nowrap";
  return (
    <section aria-label="Sterne für dieses Level" className="rounded-xl border-2 border-dashed border-[#d9cfb6] bg-cream-light/60 p-[0.7em]">
      <div className="flex items-center justify-between text-[0.75em] font-extrabold tracking-wide text-ink/60 uppercase">
        <span>Sterne</span>
        <span className="flex items-center gap-1 normal-case">Bisher
          <span className="flex" role="img" aria-label={`${best} von 2 Sternen`}><StarIcon filled={best >= 1} className="size-[1.2em]" /><StarIcon filled={best >= 2} className="size-[1.2em]" /></span>
        </span>
      </div>
      <ul className="mt-1.5 space-y-2">
        <li className="flex items-center gap-2">
          <StarIcon filled={false} />
          <p className="min-w-0 flex-1 font-bold leading-tight">{challenge.goal ?? "Level abschließen"}</p>
          <span className={`${chip} bg-sage-light`}>{parts > 1 ? `Teil ${part + 1}/${parts}` : "1 Aufgabe"}</span>
        </li>
        <li className="flex items-start gap-2">
          <StarIcon filled={false} className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-tight">{challenge.title}</p>
            <p className="text-[0.82em] leading-snug text-ink/70">{challenge.text}</p>
            <p className="mt-0.5 text-[0.78em] font-semibold text-ink/60">{status.counters.join(" · ")}</p>
          </div>
          <span className={`${chip} flex items-center gap-1 ${status.state === "failed" ? "bg-[#f3dcd2] text-[#8a3a24]" : status.state === "ready" ? "bg-[#f5c542] text-[#5c4210]" : "bg-[#dfe8d0] text-forest"}`}>
            {status.state === "failed" ? <X aria-hidden="true" strokeWidth={3} className="size-[1em]" /> : <Check aria-hidden="true" strokeWidth={3} className="size-[1em]" />}
            {status.state === "failed" ? "verpasst" : status.state === "ready" ? "erfüllt" : "läuft"}
          </span>
        </li>
      </ul>
      {status.state === "failed" && <p className="mt-1.5 text-[0.78em] leading-snug text-ink/70">Für den zweiten Stern: „Menü“ → „Neu starten“.</p>}
    </section>
  );
}

/**
 * Content of the task panel, most important first: which part this is, what to do now (highlighted),
 * the two stars of the level, then the rule to keep in mind and optional hints.
 */
export default function TaskCard({ level, part, title, progress, todo, rule, tips = [], children, footer }: TaskCardProps) {
  const { hints } = useSettings();
  return (
    <div className="flex min-h-full flex-col gap-[0.7em] text-[max(14px,calc(21*var(--u)))] leading-snug">
      <div className="flex items-start justify-between gap-2">
        <p className="font-extrabold leading-tight"><span className="text-forest">{level}.{part + 1}</span> · {title ?? levelInfo(level).parts[part]}</p>
        {progress && <span className="shrink-0 rounded-full bg-sage-light px-2.5 py-0.5 text-[0.78em] font-bold whitespace-nowrap">{progress.label ?? "Baum"} {progress.current}/{progress.total}</span>}
      </div>
      <div className="rounded-xl border-2 border-forest bg-white px-[0.8em] py-[0.6em]" aria-live="polite">
        <p className="text-[0.72em] font-extrabold tracking-wider text-forest uppercase">Jetzt</p>
        <div className="font-semibold">{todo}</div>
      </div>
      {children}
      <StarGoals level={level} part={part} />
      {rule && <div className="rounded-xl bg-blush px-[0.8em] py-[0.6em] text-[0.9em]"><strong>Merke: </strong>{rule}</div>}
      {hints && tips.length > 0 && (
        <ul className="space-y-1 text-[0.82em] text-ink/70">
          {tips.map((tip, index) => <li key={index} className="flex gap-1.5"><Lightbulb aria-hidden="true" strokeWidth={2} className="mt-[0.15em] size-[1.1em] shrink-0 text-[#c4901d]" /><span>{tip}</span></li>)}
        </ul>
      )}
      {footer}
    </div>
  );
}
