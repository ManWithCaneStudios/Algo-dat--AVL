"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Code, X } from "lucide-react";
import Image from "next/image";
import playfulCat from "../../../public/assets/cat-playing.png";
import type { CodeEvent } from "@/lib/pseudocode";
import { hasCodeEntrancePlayed, markCodeEntrancePlayed } from "@/lib/pseudocode";

function CodeLine({ text }: { text: string }) {
  const assignment = text.includes("←");
  const result = text.match(/^(.*?)\s*→\s*(wahr|falsch)$/);
  const question = !!result || text.startsWith("falls ");
  const comment = text.startsWith("//");
  const label = comment ? "Hinweis" : assignment ? "Setze" : question ? "Prüfe" : text.includes(" = ") ? "Formel" : "Schritt";
  let expression = result ? result[1] : text;
  if (assignment) expression = expression.replaceAll("←", "=");
  else if (question) expression = expression.replace(/(?<![<>=!])=(?!=)/g, "==");
  return <>
    <span className="code-line-label">{label}</span>
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <code className="min-w-0 flex-1">{comment ? expression.slice(2).trim() : expression}</code>
      {result && <span className={`code-answer ${result[2] === "wahr" ? "code-answer-yes" : "code-answer-no"}`}>{result[2]}</span>}
    </div>
  </>;
}

function YarnLink({ index }: { index: number }) {
  const incoming = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(240);
  useEffect(() => {
    const element = incoming.current?.parentElement;
    if (index !== 0 || !element) return;
    const observer = new ResizeObserver(() => {
      const title = element.closest(".code-action")?.querySelector("h3");
      if (!title) return;
      const range = document.createRange();
      range.selectNodeContents(title);
      setWidth(Math.min(element.clientWidth, range.getBoundingClientRect().width + 20));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [index]);
  const paths = [
    "M25 0 C25 12 3 12 3 28 C3 48 30 47 30 64 C30 83 25 86 25 100",
    "M25 0 C25 15 1 13 1 32 C1 52 24 48 24 67 C24 81 25 88 25 100",
    "M25 0 C25 15 7 10 7 29 C7 48 31 46 31 65 C31 83 25 85 25 100",
  ];
  const path = paths[index % paths.length];
  const strand = (d: string) => <>
    <path d={d} stroke="#aa3d43" strokeWidth="8.5" />
    <path d={d} stroke="#e8877e" strokeWidth="1.5" opacity=".7" />
  </>;
  return <>
    <svg className="code-yarn-link code-yarn-back" viewBox="0 0 48 100" preserveAspectRatio="none" fill="none" aria-hidden="true"><g strokeLinecap="round" strokeLinejoin="round">{strand(path)}</g></svg>
    {index % 2 === 0 && <svg className="code-yarn-link code-yarn-front" viewBox="0 0 48 100" preserveAspectRatio="none" fill="none" aria-hidden="true"><g strokeLinecap="round" strokeLinejoin="round">{strand(path)}</g></svg>}
    {/* The incoming loose end is behind the first card; its outgoing link is in front. */}
    {index === 0 && <svg ref={incoming} className="code-yarn-back" style={{ position: "absolute", top: -40, left: -12, width: "calc(100% + 12px)", height: 64, overflow: "visible", pointerEvents: "none" }} fill="none" aria-hidden="true"><g strokeLinecap="round" strokeLinejoin="round">{strand(`M${Math.max(36, width - 8)} 10 H28 C14 10 8 10 12 18 C15 24 35 24 33 39 C31 50 25 52 25 64`)}</g></svg>}
  </>;
}

export default function PseudocodePanel({ events, onClose }: { events: CodeEvent[]; onClose: () => void }) {
  const scroll = useRef<HTMLDivElement>(null);
  const latest = events.at(-1);
  const [navigation, setNavigation] = useState<{ latestId?: number; index: number }>({ index: 0 });
  // Whenever a new action arrives, show it instead of the selected history entry.
  const index = navigation.latestId === latest?.id ? Math.min(navigation.index, Math.max(0, events.length - 1)) : Math.max(0, events.length - 1);
  const event = events[index];
  const eventId = event?.id;
  function goTo(next: number) { setNavigation({ latestId: latest?.id, index: next }); }
  const navButton = "code-history-button";
  useLayoutEffect(() => {
    const viewport = scroll.current;
    if (!viewport) return;
    if (eventId === undefined || hasCodeEntrancePlayed(eventId)) {
      viewport.scrollTop = 0;
      return;
    }
    const cards = [...viewport.querySelectorAll<HTMLElement>(".code-step")];
    const stack = viewport.querySelector<HTMLElement>(".code-stack");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animations: Animation[] = [];
    const easing = "cubic-bezier(.42, 0, .22, 1)";
    const beat = Math.min(115, 900 / Math.max(1, cards.length));
    const duration = 240 + cards.length * beat + 180;
    const animate = (element: Element, frames: Keyframe[], delay: number, time: number, pseudoElement?: string) => {
      animations.push(element.animate(frames, { duration: time, delay, easing, fill: "both", ...(pseudoElement ? { pseudoElement } : {}) }));
    };
    const draw = (path: SVGPathElement, delay: number, time: number) => {
      path.setAttribute("pathLength", "1");
      animate(path, [{ strokeDasharray: "1 1", strokeDashoffset: -1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], delay, time);
    };
    viewport.querySelectorAll<SVGPathElement>(".code-yarn-end > svg > path").forEach(path => draw(path, 0, 180));
    cards.forEach((card, i) => {
      const delay = 100 + (cards.length - 1 - i) * beat;
      card.querySelectorAll<SVGPathElement>(".code-yarn-link path").forEach(path => draw(path, delay, beat + 110));
      const brick = card.querySelector(".code-brick");
      if (brick) animate(brick, [{ opacity: 0, transform: reducedMotion ? "none" : "translateY(12px) scale(.97)" }, { opacity: 1, transform: reducedMotion ? "none" : "translateY(0) scale(1)" }], delay + beat * .55, 180);
      animate(card, [{ opacity: 0 }, { opacity: 1 }], delay + beat * .55, 140, "::before");
    });
    viewport.querySelectorAll<SVGPathElement>(".code-step:first-child > svg:not(.code-yarn-link) path").forEach(path => draw(path, duration - 200, 200));
    const title = viewport.querySelector("h3");
    if (title) animate(title, [{ opacity: 0 }, { opacity: 1 }], duration - 200, 180);
    const bottom = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    // Keep unrevealed content hidden independently of individual SVG/card animations.
    // The ball and cat below this frontier remain visible from the very first frame.
    const hiddenHeight = Math.max(0, (stack?.offsetHeight ?? 80) - 80);
    if (stack) stack.style.clipPath = `inset(${hiddenHeight}px -40px -20px -40px)`;
    viewport.scrollTop = bottom;
    viewport.dataset.unrolling = "true";
    let frame = 0;
    let start: number | undefined;
    const finish = () => {
      cancelAnimationFrame(frame);
      animations.forEach(animation => animation.cancel());
      if (stack) stack.style.removeProperty("clip-path");
      delete viewport.dataset.unrolling;
    };
    const tick = (now: number) => {
      // Mark on the first rendered frame, not during effect setup: React's development
      // effect check can clean up and restart before anything was actually displayed.
      if (start === undefined) markCodeEntrancePlayed(eventId);
      start ??= now;
      const progress = Math.min(1, (now - start) / duration);
      // Smooth acceleration and deceleration, following the thread towards the heading.
      const eased = progress * progress * (3 - 2 * progress);
      if (stack) stack.style.clipPath = `inset(${hiddenHeight * (1 - eased) - 60 * eased}px -40px -20px -40px)`;
      viewport.scrollTop = bottom * (1 - eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else { viewport.scrollTop = 0; finish(); }
    };
    frame = requestAnimationFrame(tick);
    // Manual scrolling takes precedence; reveal the rest immediately without fighting the user.
    viewport.addEventListener("wheel", finish, { passive: true });
    viewport.addEventListener("touchstart", finish, { passive: true });
    viewport.addEventListener("keydown", finish);
    return () => {
      finish();
      viewport.removeEventListener("wheel", finish);
      viewport.removeEventListener("touchstart", finish);
      viewport.removeEventListener("keydown", finish);
    };
  }, [eventId]);
  return <aside id="pseudocode-panel" aria-labelledby="pseudocode-title" className="code-panel">
    <svg className="code-cat-ears" style={{ bottom: "calc(100% + 1px)" }} viewBox="0 0 400 76" preserveAspectRatio="none" aria-hidden="true">
      <path d="M14 76 L65 5 L118 76 Z M282 76 L335 5 L386 76 Z" fill="#f7ad65" stroke="#c58b54" strokeWidth="1" />
      <path d="M32 76 L65 25 L101 76 Z M299 76 L335 25 L368 76 Z" fill="#e9bda8" />
    </svg>
    <svg className="code-cat-whiskers code-cat-whiskers-left" viewBox="0 0 32 100" fill="none" aria-hidden="true"><path d="M32 29 L3 18 M32 49 L0 50 M32 69 L4 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
    <svg className="code-cat-whiskers code-cat-whiskers-right" viewBox="0 0 32 100" fill="none" aria-hidden="true"><path d="M0 29 L29 18 M0 49 L32 50 M0 69 L28 82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
    <header className="code-cat-header">
      <div className="flex items-center justify-center gap-2"><Code size={21} aria-hidden="true" /><h2 id="pseudocode-title" className="font-extrabold">Pseudocode</h2></div>
      <p className="mt-1 text-center text-xs tabular-nums" aria-live="polite">{event ? `Aktion ${index + 1} von ${events.length}` : "Dein Programm entsteht beim Spielen"}</p>
      <button type="button" aria-label="Pseudocode schließen" onClick={onClose} className="code-cat-close"><X size={20} aria-hidden="true" /></button>
    </header>
    <div className="code-cat-frame">
    <div ref={scroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" tabIndex={0} aria-label="Ausgeführte Aktionen">
      {!events.length && <div className="rounded-xl border border-dashed border-line p-4 text-sm leading-relaxed"><p className="font-bold">Hier wächst dein Programm.</p><p className="mt-2 text-ink/70">Führe eine Aktion am Baum aus. Die passenden Bausteine erscheinen hier – auch wenn dieses Fenster zwischendurch geschlossen ist.</p></div>}
      {event && <section key={event.id} className="code-action" aria-label="Aktuelle Aktion">
        <h3 className="text-sm font-extrabold text-ink">{event.title}</h3>
        <ol className="code-stack mt-3" style={{ paddingTop: 24 }} aria-label={event.title}>{event.blocks.filter(block => !block.text.trimStart().startsWith("//")).map((block, i) => <li key={i} className="code-step"><YarnLink index={i} /><div style={{ paddingLeft: `${32 + Math.min(block.depth ?? 0, 4) * 10}px` }} className={`code-brick code-brick-${event.kind}`}><CodeLine text={block.text} /></div></li>)}
          <li className="code-yarn-end" aria-hidden="true">
            <svg viewBox="0 0 64 80" width="64" height="80" fill="none">
              <path d="M32 0 C32 12 19 10 19 19 C19 29 32 20 32 28" stroke="#b64545" strokeWidth="8.5" strokeLinecap="round" />
              <path d="M32 0 C32 12 19 10 19 19 C19 29 32 20 32 28" stroke="#e8877e" strokeWidth="1.5" opacity=".7" strokeLinecap="round" />
              <ellipse cx="33" cy="74" rx="24" ry="3" fill="#8b3c2b" opacity=".1" />
              <circle cx="32" cy="48" r="23" fill="#c94f50" stroke="#943b3e" strokeWidth="1.5" />
              <g stroke="#93383f" strokeWidth="1.5" strokeLinecap="round">
                <path d="M12 37 Q34 37 49 61 M10 44 Q29 43 44 66 M10 51 Q24 49 37 70 M14 60 Q21 57 29 70" />
                <path d="M18 29 Q13 42 21 51 M25 26 Q20 42 28 54 M32 25 Q28 40 35 58 M39 27 Q34 41 42 62" />
                <path d="M45 29 Q50 39 53 42 M42 31 Q47 44 54 48 M39 36 Q44 49 53 55" />
              </g>
              <g stroke="#ee9390" strokeWidth="1.2" strokeLinecap="round" opacity=".8">
                <path d="M13 35 Q34 35 50 59 M11 42 Q30 41 46 64 M12 49 Q25 47 39 68" />
                <path d="M23 28 Q18 40 25 51 M30 27 Q25 40 32 55 M37 28 Q31 41 39 60" />
              </g>
            </svg>
            <Image src={playfulCat} alt="" className="code-yarn-cat" sizes="132px" />
          </li>
        </ol>
      </section>}
    </div>
    </div>
    <nav aria-label="Pseudocode-Verlauf" className="code-cat-navigation">
      <button type="button" className={navButton} disabled={!event || index === 0} aria-label="Vorherige Aktion" title="Vorherige Aktion ansehen" onClick={() => goTo(index - 1)}><ChevronLeft size={16} aria-hidden="true" />Zurück</button>
      <button type="button" className={`${navButton} code-history-next`} disabled={!event || index === events.length - 1} aria-label="Nächste Aktion" title="Nächste Aktion ansehen" onClick={() => goTo(index + 1)}>Weiter<ChevronRight size={16} aria-hidden="true" /></button>
    </nav>
  </aside>;
}
