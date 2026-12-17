"use client";
import { BasketArtwork, CarrierArtwork } from "./ToolArtwork";
import TreeDecorations from "./TreeDecorations";
import TreePost from "./TreePost";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { signed, type TreeNode } from "@/lib/search-tree";
import { parentOf, type BranchSide } from "@/lib/rotation";
import { rotateUp, type FreeRotation, type FreeroamState } from "@/lib/freeroam";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { useSettings } from "@/lib/settings";
import { catSprite, catTagOffset, catSpriteOffset } from "@/lib/cat-appearance";
import { dockArea, useSceneDock, type DockArea } from "./sceneDock";

type Point = { x: number; y: number };
type Spot = Point & { node: TreeNode; depth: number };
export type FreeSlot = Point & { parent?: number; side?: BranchSide };
type Source = { kind: "cat"; value: number } | { kind: "basket" } | { kind: "item"; index: number };
type Target = { kind: "box" } | { kind: "cat"; value: number } | { kind: "slot"; slot: FreeSlot };
type Drag = { source: Source; start: Point; pos: Point; moved: boolean; plan?: FreeRotation; keyboard?: boolean };

// Tools (basket, box, shelf) sit at the right edge; everything to their left belongs to the tree.
const CAT_W = 112, LEVEL_H = 150, TOP = 150, MAX_SLOT_DEPTH = 5, PANEL_W = 260, EDGE = 30, PANEL_GAP = 70, MIN_TREE_W = 600;

/**
 * In-order columns: every cat gets its own column. A free spot sits on the boundary between two
 * columns one level below its parent; in-order guarantees that no cat or other spot is there.
 */
function treeLayout(tree: TreeNode | undefined, withSlots: boolean, originX = 0) {
  const cats = new Map<number, Spot>();
  const slots: FreeSlot[] = [];
  let column = 0, depth = 0;
  function visit(node: TreeNode, level: number) {
    depth = Math.max(depth, level);
    if (node.left) visit(node.left, level + 1);
    cats.set(node.value, { node, depth: level, x: originX + column * CAT_W + CAT_W / 2, y: TOP + level * LEVEL_H }); column++;
    if (node.right) visit(node.right, level + 1);
  }
  if (tree) visit(tree, 0);
  if (withSlots && !tree) slots.push({ x: originX + CAT_W / 2, y: TOP });
  if (withSlots) for (const spot of cats.values()) if (spot.depth + 1 < MAX_SLOT_DEPTH) for (const side of ["left", "right"] as const) {
    if (!spot.node[side]) slots.push({ x: spot.x + (side === "left" ? -1 : 1) * CAT_W / 2, y: spot.y + LEVEL_H, parent: spot.node.value, side });
  }
  return { cats, slots, width: Math.max(1, column) * CAT_W, depth };
}
function edgesOf(tree: TreeNode | undefined): [number, number][] {
  if (!tree) return [];
  return [...(tree.left ? [[tree.value, tree.left.value] as [number, number], ...edgesOf(tree.left)] : []), ...(tree.right ? [[tree.value, tree.right.value] as [number, number], ...edgesOf(tree.right)] : [])];
}
const TOOLS = ["basket", "box", "shelf"];
type ShelfCard = { index: number; item: TreeNode; layout: ReturnType<typeof treeLayout>; scale: number; x: number; y: number; w: number; height: number; pad: number };

/** Äste auf der Ablage in der Seitenleiste: untereinander, bei Platzmangel gemeinsam verkleinert. */
function dockedShelf(inventory: TreeNode[], area: DockArea | undefined): ShelfCard[] {
  if (!area) return [];
  const w = area.w - 16;
  const cards = inventory.map((item, index) => {
    const layout = treeLayout(item, false);
    const scale = Math.min(.5, (w - 14) / layout.width);
    return { index, item, layout, scale, height: (layout.depth * LEVEL_H + 144) * scale + 16 };
  });
  const total = cards.reduce((sum, card) => sum + card.height, 0) + 8 * Math.max(0, cards.length - 1);
  const fit = Math.min(1, (area.h - 16) / Math.max(1, total));
  let y = area.y + 8;
  return cards.map(card => {
    const placed = { ...card, scale: card.scale * fit, height: card.height * fit, pad: 8 * fit, x: area.x + 8, y, w };
    y += placed.height + 8 * fit;
    return placed;
  });
}
const leaves = (tree: TreeNode | undefined): number[] => !tree ? [] : !tree.left && !tree.right ? [tree.value] : [...leaves(tree.left), ...leaves(tree.right)];

function Rope({ p, q, opacity = 1 }: { p: Point; q: Point; opacity?: number }) {
  const direction = q.x < p.x ? -1 : 1;
  const offset = Math.min(36, Math.abs(q.x - p.x) * .2);
  const dx = q.x - direction * offset - (p.x + direction * offset), dy = q.y - p.y - 5;
  return <TreePost x="-10" width="20" height={Math.hypot(dx, dy).toFixed(3)} opacity={opacity}
    transform={`translate(${(p.x + direction * offset).toFixed(3)} ${(p.y + 12).toFixed(3)}) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI - 90).toFixed(3)})`} />;
}

function CatGlyph({ value, bf, appearanceBF = 0, seat = true, glow, onPath, filter }: { value: number; bf?: number; appearanceBF?: number; seat?: boolean; glow?: boolean; onPath?: boolean; filter: string }) {
  const stressed = bf !== undefined && Math.abs(bf) > 1;
  return <>
    <rect x="-58" y="-130" width="116" height="150" fill="transparent" />
    <image transform={`translate(0 ${catSpriteOffset(appearanceBF) * .9})`} href={catSprite(appearanceBF)} x="-50" y="-126" width="100" height="128" filter={glow ? filter : undefined} preserveAspectRatio="xMidYMax meet" />
    {stressed && <path d="M38 -112 q-7 10 0 14 q7 -4 0 -14z" fill="#7fb6d8" stroke="#3f6f8f" strokeWidth="1.2" aria-hidden="true" />}
    {seat && <rect x="-55" width="110" height="18" rx="9" fill="#e7bc8e" stroke="#44372c" strokeWidth="2" />}
    <g transform={`translate(0 ${catTagOffset(appearanceBF) * .9})`}><circle cx="-2" cy="-40" r="12.5" fill={onPath ? "#e4ecaa" : "#fff8e9"} stroke={glow ? "#b5c646" : "#2f4a3b"} strokeWidth="1.7" />
    <rect x="-4.2" y="-57" width="4.4" height="8" rx="2" fill="#e9b52b" stroke="#6b4618" />
    <text x="-2" y="-39" textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="800" fill="#263d31">{value}</text></g>
    {bf !== undefined && <g pointerEvents="none"><rect x="-37" y="21" width="74" height="25" rx="8" fill={stressed ? "#f7ddc4" : "#faf6ec"} stroke={stressed ? "#c98a55" : "#cbd0b8"} /><text x="0" y="39" textAnchor="middle" fontSize="16" fontWeight="700" fill="#263d31">BF {signed(bf)}</text></g>}
  </>;
}

export default function FreeroamScene({ decorationKey, state, pathValues = [], foundValue, locked, docked = false, onInsert, onAttach, onDelete, onSwap, onRotate, onMessage }: {
  state: FreeroamState; pathValues?: number[]; foundValue?: number; locked: boolean;
  /** Korb, Transportbox und Ablage liegen in der Seitenleiste (`[data-dock]`) statt rechts in der Szene. */
  docked?: boolean;
  decorationKey?: string;
  onInsert: (parent?: number, side?: BranchSide) => void; onAttach: (index: number, parent?: number, side?: BranchSide) => void;
  onDelete: (value: number) => void; onSwap: (first: number, second: number) => void; onRotate: (value: number) => void; onMessage: (message: string) => void;
}) {
  const id = useId().replaceAll(":", "");
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | undefined>(undefined);
  const progressRef = useRef(0);
  const frameRef = useRef(0);
  const { showBalance } = useSettings();
  const [drag, setDrag] = useState<Drag>();
  const [progress, setProgress] = useState(0);
  const [settling, setSettling] = useState(false);
  const [selected, setSelected] = useState<Source>();
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);
  // The scene adopts the workspace's aspect ratio, so the tree gets all the room left of the tools
  // and the tools stay pinned to the right edge (also while the task panel slides in or out).
  const [aspect, setAspect] = useState(1.6);
  useEffect(() => {
    const host = svgRef.current?.parentElement;
    if (!host) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setAspect(width / height);
    });
    observer.observe(host);
    return () => observer.disconnect();
  }, []);
  const dock = useSceneDock(svgRef, TOOLS, docked);

  const tree = state.tree;
  // The scene size depends only on the current tree, the shelf and the workspace, so it never rescales in the middle of a drag.
  const probe = treeLayout(tree, true);
  const treeWidth = probe.width;
  const baseY = Math.max(...[...probe.cats.values(), ...probe.slots].map(p => p.y), TOP) + 70;
  // Without the side panel: shelf (inventory) cards stacked below basket and transport box.
  const stacked = docked ? [] : state.inventory.reduce<Omit<ShelfCard, "x" | "w" | "pad">[]>((cards, item, index) => {
    const layout = treeLayout(item, false);
    const scale = Math.min(.5, (PANEL_W - 30) / layout.width);
    const previous = cards.at(-1);
    return [...cards, { index, item, layout, scale, y: previous ? previous.y + previous.height + 12 : 470, height: (layout.depth * LEVEL_H + 144) * scale + 16 }];
  }, []);
  const shelfY = stacked.length ? stacked.at(-1)!.y + stacked.at(-1)!.height + 12 : 470;
  const viewHeight = docked ? Math.max(baseY + 40, 700) : Math.max(baseY + 40, shelfY + 20, 700);
  // Docked, the tools live in the side panel and the tree gets the whole scene.
  const viewWidth = Math.max(docked ? 2 * EDGE + Math.max(treeWidth, MIN_TREE_W) : EDGE + Math.max(treeWidth, MIN_TREE_W) + PANEL_GAP + PANEL_W + 10, Math.round(viewHeight * aspect));
  const panelX = viewWidth - PANEL_W - 10;
  const regionWidth = docked ? viewWidth - 2 * EDGE : panelX - PANEL_GAP - EDGE;
  const basketArea = dockArea(dock, "basket", viewWidth, viewHeight), boxArea = dockArea(dock, "box", viewWidth, viewHeight);
  const basketSpot = !docked ? { x: panelX + PANEL_W / 2, y: 224, scale: 1 }
    : basketArea && (scale => ({ x: basketArea.cx, y: basketArea.cy + 78.5 * scale, scale }))(Math.min((basketArea.h - 4) / 160, (basketArea.w - 8) / 170));
  const boxSpot = !docked ? { x: panelX, y: 250, w: PANEL_W, h: 160, gx: panelX + PANEL_W / 2 - 70, gy: 296, scale: 1 }
    : boxArea && (scale => ({ x: boxArea.x, y: boxArea.y, w: boxArea.w, h: boxArea.h, gx: boxArea.cx - 70 * scale, gy: boxArea.cy - 49 * scale, scale }))(Math.min((boxArea.w - 8) / 140, (boxArea.h - 4) / 128));
  const items: ShelfCard[] = docked ? dockedShelf(state.inventory, dockArea(dock, "shelf", viewWidth, viewHeight))
    : stacked.map(card => ({ ...card, x: panelX + 10, w: PANEL_W - 20, pad: 8 }));
  const originX = EDGE + (regionWidth - treeWidth) / 2;
  const groundWidth = Math.max(treeWidth, MIN_TREE_W) + 60;
  const main = treeLayout(tree, true, originX);
  const plan = drag?.plan;
  const planLayout = plan ? treeLayout(plan.tree, true, originX) : undefined;
  const facts = new Map([...(tree ? nodeFacts(tree) : []), ...state.inventory.flatMap(item => nodeFacts(item))].map(f => [f.node.value, f.bf]));

  function hoverTarget(d: Drag): Target | undefined {
    if (d.keyboard || !d.moved) return;
    const p = d.pos;
    // Docked, the card title above the box counts as well.
    if (d.source.kind !== "basket" && boxSpot && p.x > boxSpot.x && p.x < boxSpot.x + boxSpot.w && p.y > boxSpot.y - (docked ? 50 : 0) && p.y < boxSpot.y + boxSpot.h) return { kind: "box" };
    if (d.source.kind === "cat") {
      const own = d.source.value;
      const parent = tree ? parentOf(tree, own)?.value : undefined;
      for (const [value, spot] of main.cats) if (value !== own && value !== parent && Math.abs(p.x - spot.x) < 52 && p.y > spot.y - 132 && p.y < spot.y + 22) return { kind: "cat", value };
      return;
    }
    const slot = main.slots.find(s => Math.abs(p.x - s.x) < 40 && p.y > s.y - 120 && p.y < s.y + 30);
    return slot && { kind: "slot", slot };
  }
  const hover = drag ? hoverTarget(drag) : undefined;
  const previewing = !!plan && progress > 0 && !hover;
  const after = previewing ? planLayout : undefined;

  // Positions with rotation preview and the dragged cat following the pointer.
  const delta = drag && drag.moved && !previewing ? { x: drag.pos.x - drag.start.x, y: drag.pos.y - drag.start.y } : { x: 0, y: 0 };
  const points = new Map<number, Point & { fade: number }>();
  for (const [value, spot] of main.cats) {
    let x = spot.x, y = spot.y, fade = 1;
    if (previewing) {
      const end = after!.cats.get(value);
      if (end) { x += (end.x - x) * progress; y += (end.y - y) * progress; } else fade = 1 - progress;
      if (plan!.pivot === value) x += Math.sin(progress * Math.PI) * (plan!.direction === "left" ? -35 : 35);
      if (drag!.source.kind === "cat" && drag!.source.value === value) y -= Math.sin(progress * Math.PI) * 60;
    } else if (drag?.source.kind === "cat" && drag.source.value === value) { x += delta.x; y += delta.y; }
    points.set(value, { x, y, fade });
  }
  const beforeEdges = edgesOf(tree), afterEdges = previewing ? edgesOf(plan!.tree) : beforeEdges;
  const edgeKeys = [...new Set([...beforeEdges, ...afterEdges].map(([a, b]) => `${a}:${b}`))];
  const has = (list: [number, number][], a: number, b: number) => list.some(e => e[0] === a && e[1] === b);


  function svgPoint(event: { clientX: number; clientY: number }): Point {
    const matrix = svgRef.current!.getScreenCTM()!;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  function animate(to: number, done: () => void) {
    cancelAnimationFrame(frameRef.current);
    const from = progressRef.current;
    let start: number | undefined;
    setSettling(true);
    function tick(now: number) {
      start ??= now;
      const time = Math.min(1, (now - start) / 420);
      progressRef.current = from + (to - from) * time * time * (3 - 2 * time);
      setProgress(progressRef.current);
      if (time < 1) frameRef.current = requestAnimationFrame(tick);
      else { done(); dragRef.current = undefined; setDrag(undefined); setProgress(0); progressRef.current = 0; setSettling(false); }
    }
    frameRef.current = requestAnimationFrame(tick);
  }
  function rotationHint(value: number) {
    return tree && parentOf(tree, value)
      ? `Ziehe Katze ${value} schräg nach oben auf ihren Elternknoten, um zu drehen.`
      : `Katze ${value} sitzt ganz oben und hat keinen Elternknoten, über den sie aufsteigen könnte.`;
  }

  function begin(source: Source, event: ReactPointerEvent<SVGGElement>) {
    if (locked || settling || event.button !== 0) return;
    const point = svgPoint(event);
    const next: Drag = { source, start: point, pos: point, moved: false, plan: source.kind === "cat" ? rotateUp(state, source.value) : undefined };
    dragRef.current = next; setDrag(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: ReactPointerEvent<SVGGElement>) {
    const current = dragRef.current;
    if (!current || settling) return;
    const pos = svgPoint(event);
    const next = { ...current, pos, moved: current.moved || Math.hypot(pos.x - current.start.x, pos.y - current.start.y) > 6 };
    dragRef.current = next; setDrag(next);
    let amount = 0;
    if (next.plan && next.moved && !hoverTarget(next) && next.source.kind === "cat") {
      const from = main.cats.get(next.source.value)!, to = main.cats.get(next.plan.pivot)!;
      const dx = to.x - from.x, dy = to.y - from.y;
      amount = Math.max(0, Math.min(1, ((pos.x - next.start.x) * dx + (pos.y - next.start.y) * dy) / (dx * dx + dy * dy)));
    }
    progressRef.current = amount; setProgress(amount);
  }
  function end(event: ReactPointerEvent<SVGGElement>, cancelled = false) {
    const current = dragRef.current;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current || settling) return;
    if (!current.moved && !cancelled) { dragRef.current = undefined; setDrag(undefined); click(current.source); return; }
    const target = cancelled ? undefined : hoverTarget(current);
    const source = current.source;
    if (source.kind === "cat" && !target && current.plan && progressRef.current > 0) {
      if (progressRef.current >= .55) animate(1, () => onRotate(source.value));
      else animate(0, () => onMessage(`Noch keine Rotation: Ziehe Katze ${source.value} weiter nach oben auf ihren Elternknoten.`));
      return;
    }
    dragRef.current = undefined; setDrag(undefined); setProgress(0); progressRef.current = 0; setSelected(undefined);
    if (cancelled) return;
    if (source.kind === "cat") {
      if (target?.kind === "box") onDelete(source.value);
      else if (target?.kind === "cat") onSwap(source.value, target.value);
      else onMessage(`Ziehe Katze ${source.value} auf eine andere Katze zum Tauschen, in die Transportbox zum Löschen oder schräg nach oben auf ihren Elternknoten zum Drehen.`);
    } else if (source.kind === "basket") {
      if (target?.kind === "slot") onInsert(target.slot.parent, target.slot.side);
      else onMessage(`Ziehe Katze ${state.basket} aus dem Katzenkorb auf einen freien Platz (+) im Kratzbaum.`);
    } else {
      if (target?.kind === "slot") onAttach(source.index, target.slot.parent, target.slot.side);
      else if (target?.kind === "box") onDelete(state.inventory[source.index].value);
      else onMessage("Ziehe den Ast auf einen freien Platz (+) im Kratzbaum oder seine oberste Katze in die Transportbox.");
    }
  }

  // Click / keyboard alternative: select first, then choose a partner, a free spot or the box.
  function click(source: Source) {
    if (locked || settling) return;
    if (selected?.kind === "cat" && source.kind === "cat" && selected.value !== source.value) { setSelected(undefined); onSwap(selected.value, source.value); return; }
    if (selected && JSON.stringify(selected) === JSON.stringify(source)) { setSelected(undefined); onMessage("Auswahl aufgehoben."); return; }
    setSelected(source);
    onMessage(source.kind === "cat" ? `Katze ${source.value} ausgewählt. Klicke eine andere Katze zum Tauschen oder die Transportbox zum Löschen.${tree && parentOf(tree, source.value) ? " Pfeil nach oben dreht sie über ihren Elternknoten." : ""}`
      : source.kind === "basket" ? `Katze ${state.basket} aus dem Korb ausgewählt. Klicke einen freien Platz (+), um sie einzusetzen.`
        : `Ast ab Katze ${state.inventory[source.index].value} ausgewählt. Klicke einen freien Platz (+) oder die Transportbox.`);
  }
  function clickSlot(slot: FreeSlot) {
    if (locked || settling) return;
    if (selected?.kind === "basket") { setSelected(undefined); onInsert(slot.parent, slot.side); }
    else if (selected?.kind === "item") { setSelected(undefined); onAttach(selected.index, slot.parent, slot.side); }
    else onMessage("Wähle zuerst die Katze im Korb oder einen Ast aus der Ablage, oder ziehe sie direkt auf den freien Platz.");
  }
  function clickBox() {
    if (locked || settling) return;
    if (selected?.kind === "cat") { setSelected(undefined); onDelete(selected.value); }
    else if (selected?.kind === "item") { setSelected(undefined); onDelete(state.inventory[selected.index].value); }
    else onMessage("In die Transportbox ziehst du eine Katze, die den Kratzbaum verlassen soll. Ihre Äste landen auf der Ablage.");
  }
  function keyboardRotate(value: number) {
    if (locked || settling) return;
    const rotation = rotateUp(state, value);
    if (!rotation) { onMessage(rotationHint(value)); return; }
    const next: Drag = { source: { kind: "cat", value }, start: { x: 0, y: 0 }, pos: { x: 0, y: 0 }, moved: true, plan: rotation, keyboard: true };
    dragRef.current = next; setDrag(next); setSelected(undefined);
    animate(1, () => onRotate(value));
  }
  function keys(event: KeyboardEvent, action: () => void, rotateValue?: number) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); action(); }
    else if (event.key === "ArrowUp" && rotateValue !== undefined) { event.preventDefault(); keyboardRotate(rotateValue); }
  }
  const isSelected = (source: Source) => !!selected && JSON.stringify(selected) === JSON.stringify(source);
  const dragging = (source: Source) => !!drag && JSON.stringify(drag.source) === JSON.stringify(source);
  const interactive = !locked && !settling;
  const glow = `url(#${id}-glow)`;
  const showSlots = !previewing;
  const unbalanced = [...main.cats.values()].some(spot => Math.abs(facts.get(spot.node.value) ?? 0) > 1);

  return <svg ref={svgRef} viewBox={`0 0 ${viewWidth} ${viewHeight}`} className="rotation-scene" role="group" aria-label="Freier Kratzbaum mit Katzenkorb, Transportbox und Ablage">
    <defs>
      <filter id={`${id}-glow`} x="-40%" y="-30%" width="180%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e8b72e" /></filter>
    </defs>

    {/* Tree */}
    <g className={unbalanced && !drag ? "freeroam-wobble" : undefined}>
      <g stroke="#44372c" strokeWidth="2">
        {[...new Set([...leaves(tree), ...(tree ? [tree.value] : []), ...(previewing ? [...leaves(plan!.tree), plan!.tree.value] : [])])].map(value => {
          const p = points.get(value);
          if (!p) return null;
          const before = leaves(tree).includes(value) || tree?.value === value;
          const later = previewing ? leaves(plan!.tree).includes(value) || plan!.tree.value === value : before;
          const opacity = !previewing ? 1 : before && later ? 1 : before ? 1 - progress : progress;
          return <TreePost key={`support-${value}`} x={p.x - 11} y={p.y + 10} width="22" height={Math.max(0, baseY - 10 - p.y)} opacity={opacity * p.fade} />;
        })}
        {edgeKeys.map(key => {
          const [a, b] = key.split(":").map(Number);
          const p = points.get(a), q = points.get(b);
          if (!p || !q) return null;
          const opacity = !previewing ? 1 : has(beforeEdges, a, b) ? has(afterEdges, a, b) ? 1 : 1 - progress : progress;
          return <Rope key={key} p={p} q={q} opacity={opacity} />;
        })}
        <rect x={originX + treeWidth / 2 - groundWidth / 2} y={baseY} width={groundWidth} height="18" rx="9" fill="#e7bc8e" />
      </g>
      <g pointerEvents="none" aria-hidden="true">{[...main.cats.keys()].map(value=>{const p=points.get(value)!;return <rect key={value} x={p.x-55} y={p.y} width="110" height="18" rx="9" fill="#e7bc8e" stroke="#44372c" strokeWidth="2" opacity={p.fade} />;})}</g>
      <TreeDecorations sessionKey={decorationKey ?? id} nodes={[...main.cats.keys()].map(value=>({...main.cats.get(value)!,...points.get(value)!})).concat(items.flatMap(card=>[...card.layout.cats.values()].map(p=>({...p,x:card.x+5+(card.w-10-card.layout.width*card.scale)/2+p.x*card.scale,y:card.y+card.pad-24*card.scale+p.y*card.scale,fade:1,scale:card.scale,onShelf:true}))))} base={{left:originX+treeWidth/2-groundWidth/2,right:originX+treeWidth/2+groundWidth/2,y:baseY}} bounds={{left:0,right:viewWidth}} seatHalfWidth={55} badgeWidth={showBalance?74:0} reserved={main.slots.map(slot=>({x:slot.x-28,y:slot.y-96,width:56,height:114}))}  />
      {showSlots && main.slots.map(slot => {
        const active = hover?.kind === "slot" && hover.slot === slot;
        const wanted = selected?.kind === "basket" || selected?.kind === "item" || drag?.source.kind === "basket" || drag?.source.kind === "item";
        const label = slot.parent === undefined ? "Freier Platz an der Wurzel" : `Freier ${slot.side === "left" ? "linker" : "rechter"} Platz an Katze ${slot.parent}`;
        return <g key={`${slot.parent}-${slot.side}`} role="button" tabIndex={interactive ? 0 : -1} aria-label={label} onClick={() => clickSlot(slot)} onKeyDown={event => keys(event, () => clickSlot(slot))} style={{ cursor: interactive ? "pointer" : "default" }}>
          {slot.parent !== undefined && <line x1={main.cats.get(slot.parent)!.x} y1={main.cats.get(slot.parent)!.y + 14} x2={slot.x} y2={slot.y - 96} stroke="#a7b6a1" strokeWidth="3" strokeDasharray="6 6" />}
          <rect x={slot.x - 28} y={slot.y - 96} width="56" height="114" rx="14" fill={active ? "#cbd0b8" : wanted ? "#faf6ec" : "#faf6ec88"} stroke="#a7b6a1" strokeWidth="2" strokeDasharray="6 5" />
          <text x={slot.x} y={slot.y - 32} textAnchor="middle" fontSize="24" fill="#52604d" pointerEvents="none">+</text>
        </g>;
      })}
      {[...main.cats.keys()].map(value => {
        const p = points.get(value)!;
        const source: Source = { kind: "cat", value };
        const target = hover?.kind === "cat" && hover.value === value;
        const onPath = pathValues.includes(value);
        return <g key={value} transform={`translate(${p.x} ${p.y})`} opacity={p.fade} className="rotation-cat" data-freeroam-cat={value}
          role="button" tabIndex={interactive ? 0 : -1} aria-disabled={!interactive} data-interactive={interactive} aria-label={`Katze ${value}${onPath ? ", auf dem Suchweg" : ""}`} aria-pressed={isSelected(source)}
          style={{ cursor: interactive ? dragging(source) ? "grabbing" : "grab" : "default", touchAction: "none" }}
          onPointerDown={event => begin(source, event)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
          onKeyDown={event => keys(event, () => click(source), value)}>
          {target && <circle cy="-60" r="66" fill="none" stroke="#8a9c37" strokeWidth="3" strokeDasharray="7 5" />}
          <CatGlyph seat={false} value={value} appearanceBF={facts.get(value) ?? 0} bf={previewing || !showBalance ? undefined : facts.get(value)} glow={isSelected(source) || dragging(source) || target || foundValue === value || (onPath && pathValues.at(-1) === value) || (previewing && plan!.pivot === value)} onPath={onPath} filter={glow} />
        </g>;
      })}
      {!tree && <text x={EDGE + regionWidth / 2} y={TOP - 115} textAnchor="middle" fontSize="20" fill="#52604d">Der Kratzbaum ist leer. Setze eine Katze auf den freien Platz.</text>}
    </g>

    {/* Basket */}
    {basketSpot && <g>
      {!docked && <>
        <rect x={panelX} y="20" width={PANEL_W} height="215" rx="24" fill="#faf6ec" stroke="#cbd0b8" strokeWidth="3" />
        <text x={panelX + PANEL_W / 2} y="52" textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Katzenkorb</text>
      </>}
      <BasketArtwork transform={`translate(${basketSpot.x} ${basketSpot.y}) scale(${basketSpot.scale.toFixed(4)})`} />
      {(() => {
        const source: Source = { kind: "basket" };
        const offset = dragging(source) && drag!.moved ? delta : { x: 0, y: 0 };
        return <g transform={`translate(${basketSpot.x + offset.x} ${basketSpot.y - 32 * basketSpot.scale + offset.y}) scale(${(1.02 * basketSpot.scale).toFixed(4)})`} className="rotation-cat" role="button" tabIndex={interactive ? 0 : -1} aria-disabled={!interactive} data-interactive={interactive}
          aria-label={`Neue Katze ${state.basket} im Katzenkorb`} aria-pressed={isSelected(source)} style={{ cursor: interactive ? "grab" : "default", touchAction: "none" }}
          onPointerDown={event => begin(source, event)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
          onKeyDown={event => keys(event, () => click(source))}>
          <CatGlyph seat={false} value={state.basket} glow={isSelected(source) || dragging(source)} filter={glow} />
        </g>;
      })()}
      <BasketArtwork part="front" transform={`translate(${basketSpot.x} ${basketSpot.y}) scale(${basketSpot.scale.toFixed(4)})`} />
    </g>}

    {/* Transport box */}
    {boxSpot && <g role="button" tabIndex={interactive ? 0 : -1} aria-label="Transportbox: Katze aus dem Baum entfernen" onClick={clickBox} onKeyDown={event => keys(event, clickBox)} style={{ cursor: interactive ? "pointer" : "default" }}>
      <rect x={boxSpot.x} y={boxSpot.y} width={boxSpot.w} height={boxSpot.h} rx={docked ? 14 : 24} fill={hover?.kind === "box" ? "#f7ddc4" : docked ? "transparent" : "#faf6ec"} stroke={hover?.kind === "box" ? "#c98a55" : docked ? "none" : "#cbd0b8"} strokeWidth="3" />
      {!docked && <text x={panelX + PANEL_W / 2} y="282" textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Transportbox</text>}
      <g transform={`translate(${boxSpot.gx} ${boxSpot.gy}) scale(${boxSpot.scale.toFixed(4)})`} pointerEvents="none">
        <CarrierArtwork />
      </g>
    </g>}

    {/* Shelf / inventory */}
    <g>
      {!docked && <>
        <rect x={panelX} y="428" width={PANEL_W} height={Math.max(120, shelfY - 428 + 4)} rx="24" fill="#faf6ec" stroke="#cbd0b8" strokeWidth="3" strokeDasharray="8 5" />
        <text x={panelX + PANEL_W / 2} y="458" textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Ablage</text>
        {!items.length && <text x={panelX + PANEL_W / 2} y="500" textAnchor="middle" fontSize="15" fill="#52604d">Übrige Äste landen hier</text>}
      </>}
      {items.map(card => {
        const source: Source = { kind: "item", index: card.index };
        const offset = dragging(source) && drag!.moved ? delta : { x: 0, y: 0 };
        const left = card.x + 5 + (card.w - 10 - card.layout.width * card.scale) / 2;
        return <g key={`${card.item.value}-${card.index}`} transform={`translate(${offset.x} ${offset.y})`} role="button" tabIndex={interactive ? 0 : -1}
          aria-label={`Ast ab Katze ${card.item.value} auf der Ablage`} aria-pressed={isSelected(source)} className="rotation-cat" aria-disabled={!interactive} data-interactive={interactive}
          style={{ cursor: interactive ? "grab" : "default", touchAction: "none" }}
          onPointerDown={event => begin(source, event)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
          onKeyDown={event => keys(event, () => click(source))}>
          <rect x={card.x} y={card.y} width={card.w} height={card.height} rx="14" fill={isSelected(source) ? "#f1f5d8" : "#fff"} stroke={isSelected(source) ? "#b5c646" : "#e4dbc5"} strokeWidth="2" />
          <g transform={`translate(${left} ${card.y + card.pad - 24 * card.scale}) scale(${card.scale})`}>
            <g stroke="#44372c" strokeWidth="2">{edgesOf(card.item).map(([a, b]) => <Rope key={`${a}:${b}`} p={card.layout.cats.get(a)!} q={card.layout.cats.get(b)!} />)}</g>
            {[...card.layout.cats.values()].map(spot => <g key={spot.node.value} transform={`translate(${spot.x} ${spot.y})`}><CatGlyph value={spot.node.value} appearanceBF={facts.get(spot.node.value) ?? 0} glow={spot.node.value === card.item.value && (isSelected(source) || dragging(source))} filter={glow} /></g>)}
          </g>
        </g>;
      })}
    </g>
  </svg>;
}
