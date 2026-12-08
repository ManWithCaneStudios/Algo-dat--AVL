"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Lightbulb, Lock, PawPrint, Play, Star, Trophy } from "lucide-react";
import { CHALLENGES } from "@/lib/challenges";
import { useHydrated } from "@/lib/hydrated";
import { CHAPTERS, LEVEL_COUNT, levelHref, levelInfo, type LevelInfo } from "@/lib/levels";
import { currentLevel, isUnlocked, leaveLevel, starCount, useProgress, type Progress } from "@/lib/progress";

const TIPS = [
  "Im Suchbaum gilt: links kleiner, rechts größer. Und zwar im ganzen Teilbaum, nicht nur bei den direkten Kindern.",
  "Der Balancefaktor ist Höhe rechts minus Höhe links. Erlaubt sind nur −1, 0 und +1.",
  "Neue Katzen ziehen immer als Blatt ein: genau dort, wo die Suche nach ihnen endet.",
  "Hat eine Katze zwei Kinder, rückt beim Löschen ihr Nachfolger nach: die kleinste Katze im rechten Teilbaum.",
  "Gleiche Vorzeichen bei Elternkatze und Kind? Eine Rotation genügt. Ein Knick braucht eine Doppelrotation.",
  "Rotationen verändern die Äste, aber nie die Reihenfolge der Katzen von links nach rechts.",
  "Ein AVL-Baum bleibt flach: Auch bei vielen Katzen braucht die Suche nur wenige Schritte.",
];

function Stars({ earned, className = "" }: { earned: number; className?: string }) {
  return (
    <span role="img" aria-label={earned ? `${earned} von 2 Sternen` : "Noch keine Sterne"} className={`flex gap-[calc(4*var(--u))] ${className}`}>
      {[1, 2].map(star => (
        <Star key={star} aria-hidden="true" strokeWidth={1.75}
          fill={star <= earned ? "#f5c542" : "#fffdf7"} stroke={star <= earned ? "#c4901d" : "#d8ceb6"}
          className={`size-[max(22px,calc(34*var(--u)))] ${star <= earned ? "drop-shadow-[0_2px_2px_rgba(196,144,29,0.35)]" : ""}`} />
      ))}
    </span>
  );
}

function LevelRow({ info, progress, current }: { info: LevelInfo; progress: Progress; current?: number }) {
  const stars = progress.stars[info.level] ?? 0;
  const unlocked = isUnlocked(progress, info.level);
  const isCurrent = info.level === current;
  const state = !unlocked ? "locked" : stars ? "done" : "open";
  const playClass = "flex h-[max(40px,calc(58*var(--u)))] min-w-[max(104px,calc(170*var(--u)))] items-center justify-center gap-[0.4em] rounded-(--lvl-radius) px-[1em] text-(length:--lvl-text) font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";

  return (
    <li data-level={info.level} data-current={isCurrent || undefined} className={`level-row relative grid grid-cols-[max(40px,calc(64*var(--u)))_1fr] items-center gap-x-[max(10px,calc(22*var(--u)))] ${isCurrent ? "mt-[max(44px,calc(76*var(--u)))]" : ""}`}>
      {/* Seat on the sisal trunk */}
      <span aria-hidden="true" className={`relative z-10 flex aspect-square w-full items-center justify-center rounded-full border-[3px] ${state === "locked" ? "border-[#ddd5c3] bg-[#ebe5d6] text-ink/40" : state === "done" ? "border-forest bg-forest text-cream-light" : "level-current-seat border-forest bg-wood text-forest"}`}>
        {state === "locked" ? <Lock strokeWidth={2.25} className="size-[45%]" /> : state === "done" ? <Check strokeWidth={3} className="size-[50%]" /> : <Play strokeWidth={2.5} fill="currentColor" className="ml-[8%] size-[42%]" />}
      </span>

      <div className="relative">
        {/* The orange cat peeks over the edge of the level that is up next */}
        {isCurrent && <Image src="/assets/cat-front.png" alt="" width={1173} height={1341} sizes="120px" loading="eager"
          className="level-peek pointer-events-none absolute right-[max(120px,calc(250*var(--u)))] bottom-full -mb-[max(52px,calc(96*var(--u)))] w-[max(84px,calc(150*var(--u)))]" />}
        <article
          aria-label={`Level ${info.level}: ${info.title}`}
          className={`relative flex flex-wrap items-center gap-x-[max(12px,calc(28*var(--u)))] gap-y-3 rounded-(--lvl-radius) border-[3px] px-[max(14px,calc(28*var(--u)))] py-[max(12px,calc(20*var(--u)))] transition-shadow ${
            state === "locked" ? "border-transparent bg-[#ebe5d6] text-ink/45"
              : isCurrent ? "border-forest bg-white shadow-[0_14px_30px_-18px_rgba(47,74,59,0.7)]"
                : "border-line bg-cream-light"}`}
        >
          <div className="min-w-[min(100%,260px)] flex-1">
            <p className={`text-[max(0.75rem,calc(17*var(--u)))] font-bold tracking-wide uppercase ${state === "locked" ? "" : "text-forest"}`}>Level {info.level}{isCurrent ? " · als Nächstes" : ""}</p>
            <h3 className="text-[max(1.125rem,calc(30*var(--u)))] leading-tight font-extrabold">{info.title}</h3>
            <p className={`mt-1 text-[max(0.875rem,calc(20*var(--u)))] leading-snug ${state === "locked" ? "" : "text-ink/75"}`}>{info.description}</p>
            <p className={`mt-1.5 flex items-start gap-1.5 text-[max(0.8125rem,calc(18*var(--u)))] leading-snug ${state === "locked" ? "" : "text-ink/80"}`}>
              <Star aria-hidden="true" strokeWidth={1.75} fill={stars >= 2 ? "#f5c542" : "none"} stroke={state === "locked" ? "currentColor" : "#c4901d"} className="mt-[0.1em] size-[1.1em] shrink-0" />
              <span><strong>Challenge „{CHALLENGES[info.level].title}“:</strong> {CHALLENGES[info.level].text}</span>
            </p>
            {info.parts.length > 1 && <ul aria-label="Teilaufgaben" className="mt-2 flex flex-wrap gap-1.5">
              {info.parts.map((part, index) => <li key={part} className={`rounded-full px-2.5 py-0.5 text-[max(0.75rem,calc(16*var(--u)))] font-semibold ${state === "locked" ? "bg-[#e2dbca]" : "bg-blush text-ink/80"}`}>{info.level}.{index + 1} {part}</li>)}
            </ul>}
          </div>
          {state === "locked" ? (
            <p className="flex items-center gap-2 text-[max(0.875rem,calc(20*var(--u)))] font-semibold"><Lock aria-hidden="true" strokeWidth={2} className="size-[1.1em]" />noch nicht freigeschaltet</p>
          ) : (
            <div className="flex items-center gap-[max(12px,calc(24*var(--u)))]">
              <Stars earned={stars} />
              <Link href={levelHref(info.level)} onClick={leaveLevel} aria-label={`Level ${info.level} spielen: ${info.title}`}
                className={`${playClass} ${isCurrent ? "bg-forest text-cream-light shadow-[0_6px_18px_-8px_rgba(47,74,59,0.6)] hover:bg-forest-dark" : "border-[3px] border-forest/70 bg-transparent text-forest hover:border-forest hover:bg-sage-light/40"}`}>
                {isCurrent && <Play aria-hidden="true" strokeWidth={2} fill="currentColor" className="size-[0.9em]" />}
                Spielen
              </Link>
            </div>
          )}
        </article>
      </div>
    </li>
  );
}

/**
 * Chapter and level selection: every chapter is one floor of a scratching post, the levels are the
 * seats on its sisal trunk. Progress (stars) lives in localStorage and appears after hydration.
 */
export default function ChapterSelect() {
  const progress = useProgress();
  const ready = useHydrated();
  const current = currentLevel(progress);
  const listRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState(0);

  // Opening the selection ends a running attempt: the next level starts fresh.
  useEffect(() => { leaveLevel(); }, []);
  // Scroll the next level into view (only where the list scrolls by itself, i.e. on large screens).
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>("[data-current]");
    if (!ready || !list || !row || list.scrollHeight <= list.clientHeight) return;
    list.scrollTop = row.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - list.clientHeight * 0.3;
  }, [ready, current]);

  const done = Object.keys(progress.stars).length;
  const stars = starCount(progress);
  const allStars = stars === LEVEL_COUNT * 2;
  const next = current ?? LEVEL_COUNT;
  const greeting = !ready ? "\u00a0"
    : current === undefined ? (allStars ? "Unglaublich! Jede Katze hat ein sicheres Zuhause, und jede Challenge ist gemeistert. Du bist ein echter AVL-Profi!"
      : "Alle Level geschafft! Den zweiten Stern gibt es für die Challenge eines Levels. Holst du dir überall die volle Punktzahl?")
      : done === 0 ? "Hallo! Hier siehst du alle Level auf einen Blick. Fang mit Level 1 an: Die Katzen brauchen deine Hilfe beim Ordnen."
        : `Schön, dass du wieder da bist! Als Nächstes wartet Level ${next}: ${levelInfo(next).title}.`;

  return (
    <div className="grid min-h-0 flex-1 gap-[max(16px,calc(36*var(--u)))] px-[max(14px,calc(40*var(--u)))] pb-[max(16px,calc(36*var(--u)))] lg:grid-cols-[calc(470*var(--u))_1fr] lg:grid-rows-[minmax(0,1fr)]">
      {/* Mentor corner */}
      <aside aria-label="Dein Fortschritt" className={`flex min-h-0 flex-col gap-[max(12px,calc(22*var(--u)))] transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}>
        <div className="relative rounded-(--lvl-radius) bg-cream-light p-[max(14px,calc(24*var(--u)))] text-[max(0.9375rem,calc(22*var(--u)))] leading-snug shadow-[0_8px_24px_-16px_rgba(20,20,20,0.4)]">
          <p aria-live="polite">{greeting}</p>
          <span aria-hidden="true" className="absolute -bottom-[11px] left-[max(48px,calc(100*var(--u)))] size-6 rotate-45 bg-cream-light" />
        </div>
        <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] items-end gap-[max(12px,calc(20*var(--u)))]">
          <Image src="/assets/cat-tutor.png" alt="Die Mentorkatze mit Brille" width={900} height={1415} sizes="(min-width: 1024px) 12vw, 30vw" loading="eager"
            className="h-auto w-full max-w-[140px] justify-self-center sm:max-w-[220px]" />
          <dl className="flex flex-col gap-[max(10px,calc(16*var(--u)))] pb-1 text-[max(0.875rem,calc(20*var(--u)))]">
            <div>
              <dt className="font-semibold text-ink/70">Level geschafft</dt>
              <dd className="text-[max(1.5rem,calc(40*var(--u)))] leading-none font-extrabold">{done}<span className="text-[0.6em] text-ink/60"> / {LEVEL_COUNT}</span></dd>
              <div aria-hidden="true" className="relative mt-2 h-3 rounded-full bg-[#e3dac4]">
                <div className="h-full rounded-full bg-forest transition-[width] duration-500" style={{ width: `${(done / LEVEL_COUNT) * 100}%` }} />
                <PawPrint strokeWidth={2.5} className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cream-light p-0.5 text-forest transition-[left] duration-500" style={{ left: `${(done / LEVEL_COUNT) * 100}%` }} />
              </div>
            </div>
            <div>
              <dt className="font-semibold text-ink/70">Sterne</dt>
              <dd className="flex items-center gap-1.5 text-[max(1.5rem,calc(40*var(--u)))] leading-none font-extrabold">
                <Star aria-hidden="true" fill="#f5c542" stroke="#c4901d" strokeWidth={1.75} className="size-[0.8em]" />
                {stars}<span className="text-[0.6em] text-ink/60"> / {LEVEL_COUNT * 2}</span>
              </dd>
            </div>
          </dl>
        </div>
        <Link href={levelHref(next)} onClick={leaveLevel}
          className="flex h-(--lvl-btn-h) items-center justify-center gap-[0.5em] rounded-(--lvl-radius) bg-forest px-4 text-(length:--lvl-text) font-semibold text-cream-light shadow-[0_6px_18px_-8px_rgba(47,74,59,0.6)] transition-[background-color,transform] duration-150 hover:bg-forest-dark active:scale-[0.985] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest">
          <Play aria-hidden="true" strokeWidth={2} fill="currentColor" className="size-[1em]" />
          {current === undefined ? `Weiterspielen: ${levelInfo(next).title}` : `Weiter mit Level ${next}`}
        </Link>
        <p className="flex items-center justify-center gap-[max(10px,calc(18*var(--u)))] text-[max(0.8125rem,calc(18*var(--u)))] text-ink/70">
          <span className="flex items-center gap-1"><Stars earned={1} className="[&_svg]:size-[1.25em]" /> geschafft</span>
          <span className="flex items-center gap-1"><Stars earned={2} className="[&_svg]:size-[1.25em]" /> mit Challenge</span>
        </p>
        <div className="mt-auto hidden rounded-(--lvl-radius) border-2 border-dashed sm:block border-[#d9cfb6] p-[max(12px,calc(20*var(--u)))] text-[max(0.875rem,calc(19*var(--u)))] leading-snug">
          <p className="flex items-center gap-1.5 font-extrabold"><Lightbulb aria-hidden="true" strokeWidth={2} className="size-[1.1em] text-[#c4901d]" />Tipp der Mentorkatze</p>
          <p key={tip} className="mt-1 animate-fade-up" aria-live="polite">{TIPS[tip]}</p>
          <button type="button" onClick={() => setTip(value => (value + 1) % TIPS.length)}
            className="mt-2 rounded-lg text-[0.9em] font-bold text-forest underline decoration-2 underline-offset-4 hover:text-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest">
            Noch ein Tipp
          </button>
        </div>
      </aside>

      {/* The scratching post: chapters are floors, levels are seats */}
      <div ref={listRef} className={`paw-scroll relative min-h-0 pr-[max(4px,calc(16*var(--u)))] transition-opacity duration-300 lg:overflow-y-auto ${ready ? "opacity-100" : "opacity-0"}`}>
        {CHAPTERS.map(chapter => {
          const levels = chapter.levels.map(levelInfo);
          const finished = chapter.levels.filter(level => progress.stars[level]).length;
          const chapterStars = starCount(progress, chapter.levels);
          const mastered = chapterStars === chapter.levels.length * 2;
          const locked = !isUnlocked(progress, chapter.levels[0]);
          return (
            <section key={chapter.chapter} aria-labelledby={`chapter-${chapter.chapter}`} className="pb-[max(14px,calc(26*var(--u)))]">
              <header className={`sticky top-0 z-20 flex flex-wrap items-center gap-x-4 gap-y-1 bg-cream/95 py-[max(8px,calc(14*var(--u)))] backdrop-blur-sm ${locked ? "text-ink/45" : ""}`}>
                <span aria-hidden="true" className={`flex size-[max(40px,calc(64*var(--u)))] shrink-0 items-center justify-center rounded-full border-[3px] text-[max(1.125rem,calc(28*var(--u)))] font-extrabold ${locked ? "border-[#ddd5c3] bg-[#ebe5d6]" : "border-[#2b2521] bg-wood text-[#2b2521]"}`}>{chapter.chapter}</span>
                <div className="min-w-0 flex-1">
                  <h2 id={`chapter-${chapter.chapter}`} className="text-[max(1.25rem,calc(34*var(--u)))] leading-tight font-extrabold">
                    <span className="sr-only">Kapitel {chapter.chapter}: </span>{chapter.title}
                  </h2>
                  <p className="text-[max(0.875rem,calc(19*var(--u)))] text-ink/70">Kapitel {chapter.chapter} · {chapter.subtitle}</p>
                </div>
                <p className="flex basis-full items-center gap-2 pl-14 text-[max(0.875rem,calc(19*var(--u)))] font-bold sm:basis-auto sm:pl-0">
                  {mastered ? <span className="flex items-center gap-1 rounded-full bg-[#f5c542] px-3 py-1 text-[#5c4210]"><Trophy aria-hidden="true" strokeWidth={2} className="size-[1.1em]" />Gemeistert</span>
                    : <span className="rounded-full bg-sage-light px-3 py-1">{finished} / {chapter.levels.length} Level</span>}
                  <span className="flex items-center gap-1 rounded-full bg-cream-light px-3 py-1"><Star aria-hidden="true" fill="#f5c542" stroke="#c4901d" strokeWidth={1.75} className="size-[1.1em]" />{chapterStars} / {chapter.levels.length * 2}</span>
                </p>
              </header>
              <ol className="level-trunk relative flex flex-col gap-[max(10px,calc(18*var(--u)))] pt-[max(4px,calc(8*var(--u)))]">
                {levels.map(info => <LevelRow key={info.level} info={info} progress={progress} current={current} />)}
              </ol>
            </section>
          );
        })}
        {/* The goal at the end of the post */}
        <div className={`mb-2 flex items-center gap-[max(12px,calc(22*var(--u)))] rounded-(--lvl-radius) border-[3px] border-dashed p-[max(12px,calc(22*var(--u)))] ${allStars ? "border-[#c4901d] bg-[#fff6d8]" : "border-[#d9cfb6] text-ink/60"}`}>
          <Trophy aria-hidden="true" strokeWidth={1.75} className={`size-[max(36px,calc(56*var(--u)))] shrink-0 ${allStars ? "text-[#c4901d]" : ""}`} />
          <p className="text-[max(0.9375rem,calc(21*var(--u)))] leading-snug">
            <strong>{allStars ? "Ziel erreicht!" : "Das große Ziel"}</strong><br />
            {allStars ? `Alle ${LEVEL_COUNT * 2} Sterne gesammelt. Jede Katze hat ein sicheres Zuhause, und alle sind sehr stolz auf dich.` : `Sammle alle ${LEVEL_COUNT * 2} Sterne: Schaffe in jedem Level die Challenge.`}
          </p>
        </div>
      </div>
    </div>
  );
}
