"use client";

import { useEffect, useState, type RefObject } from "react";

/*
 * Andocken an die Seitenleiste: Korb, Transportbox und Ablage sind HTML-Karten unter Hilfe/Code,
 * ihre Inhalte (Katzen, Äste) zeichnet aber weiterhin die Szene, damit Ziehen und Animationen in
 * einem Koordinatensystem bleiben. Die Szene misst dafür die Flächen `[data-dock="…"]` und zeichnet
 * über ihren Rand hinaus genau dort.
 */

type Rect = { x: number; y: number; w: number; h: number };
/** Größe der Szene und Lage der Flächen in CSS-Pixeln relativ zur Szene */
export type Dock = { width: number; height: number; areas: Record<string, Rect> };
/** Eine Fläche in Einheiten der Szene */
export type DockArea = Rect & { cx: number; cy: number };

// Survives the remount after every step, so tools and branches are drawn in place right away.
const cache = new Map<string, Dock>();
const close = (a: number, b: number) => Math.abs(a - b) < 0.5;
function same(a?: Dock, b?: Dock) {
  if (!a || !b) return a === b;
  const names = Object.keys(a.areas);
  return close(a.width, b.width) && close(a.height, b.height) && names.length === Object.keys(b.areas).length
    && names.every(name => b.areas[name] && (Object.keys(a.areas[name]) as (keyof Rect)[]).every(key => close(a.areas[name][key], b.areas[name][key])));
}

export function useSceneDock(svgRef: RefObject<SVGSVGElement | null>, names: string[], enabled: boolean) {
  const key = names.join(",");
  const [dock, setDock] = useState<Dock | undefined>(() => enabled ? cache.get(key) : undefined);
  useEffect(() => {
    const svg = svgRef.current;
    if (!enabled || !svg) return;
    const elements = key.split(",").map(name => [name, document.querySelector<HTMLElement>(`[data-dock="${name}"]`)] as const)
      .filter((entry): entry is readonly [string, HTMLElement] => !!entry[1]);
    if (!elements.length) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const scene = svg.getBoundingClientRect();
        const areas: Record<string, Rect> = {};
        for (const [name, element] of elements) {
          const box = element.getBoundingClientRect();
          if (box.width && box.height) areas[name] = { x: box.left - scene.left, y: box.top - scene.top, w: box.width, h: box.height };
        }
        const next = scene.width && scene.height && Object.keys(areas).length ? { width: scene.width, height: scene.height, areas } : undefined;
        if (next) cache.set(key, next); else cache.delete(key);
        setDock(previous => same(previous, next) ? previous : next);
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(svg);
    for (const [, element] of elements) { observer.observe(element); if (element.parentElement) observer.observe(element.parentElement); }
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("resize", measure); };
  }, [svgRef, key, enabled]);
  return enabled ? dock : undefined;
}

/** Rechnet eine Fläche in Szeneneinheiten um (die Szene skaliert wie `preserveAspectRatio="xMidYMid meet"`). */
export function dockArea(dock: Dock | undefined, name: string, viewWidth: number, viewHeight: number): DockArea | undefined {
  const rect = dock?.areas[name];
  if (!dock || !rect) return;
  const unit = Math.min(dock.width / viewWidth, dock.height / viewHeight);
  if (!unit) return;
  const x = (rect.x - (dock.width - viewWidth * unit) / 2) / unit, y = (rect.y - (dock.height - viewHeight * unit) / 2) / unit;
  const w = rect.w / unit, h = rect.h / unit;
  return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}
