"use client";
import { BasketArtwork, CarrierArtwork } from "./ToolArtwork";
import TreeDecorations from "./TreeDecorations";
import TreePost from "./TreePost";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { signed, type TreeNode } from "@/lib/search-tree";
import type { BranchSide } from "@/lib/rotation";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { catSprite, catTagOffset, catSpriteOffset } from "@/lib/cat-appearance";
import { dockArea, useSceneDock } from "./sceneDock";

/** What the player can do right now: follow the search path, seat the new cat, delete, fill the gap, mark cats. */
export type EditMode = "path" | "place" | "delete" | "fill" | "mark" | "done";
type Point = { x: number; y: number };
type Spot = Point & { node: TreeNode; depth: number };
type Slot = Point & { parent?: number; side?: BranchSide };
type Source = { kind: "cat"; value: number } | { kind: "basket" };
type Target = { kind: "box" } | { kind: "gap" } | { kind: "slot"; slot: Slot };
type Drag = { source: Source; start: Point; pos: Point; moved: boolean };

// Same proportions as the free-play scene (level 12), so the cats look alike in all editing levels.
const CAT_W = 112, LEVEL_H = 150, TOP = 150, PANEL_W = 260, EDGE = 30, PANEL_GAP = 70, MIN_TREE_W = 560, TOOL_H = { basket: 215, box: 160 };

/** In-order columns; a free spot sits between two columns one level below its parent, where nothing else can be. */
function treeLayout(tree: TreeNode | undefined, originX = 0) {
  const cats = new Map<number, Spot>();
  const slots: Slot[] = [];
  let column = 0, depth = 0;
  function visit(current: TreeNode, level: number) {
    depth = Math.max(depth, level);
    if (current.left) visit(current.left, level + 1);
    cats.set(current.value, { node: current, depth: level, x: originX + column * CAT_W + CAT_W / 2, y: TOP + level * LEVEL_H }); column++;
    if (current.right) visit(current.right, level + 1);
  }
  if (tree) visit(tree, 0); else slots.push({ x: originX + CAT_W / 2, y: TOP });
  for (const spot of cats.values()) for (const side of ["left", "right"] as const) {
    if (!spot.node[side]) slots.push({ x: spot.x + (side === "left" ? -1 : 1) * CAT_W / 2, y: spot.y + LEVEL_H, parent: spot.node.value, side });
  }
  return { cats, slots, width: Math.max(1, column) * CAT_W, depth };
}
function edgesOf(tree: TreeNode | undefined): [number, number][] {
  if (!tree) return [];
  return [...(tree.left ? [[tree.value, tree.left.value] as [number, number], ...edgesOf(tree.left)] : []), ...(tree.right ? [[tree.value, tree.right.value] as [number, number], ...edgesOf(tree.right)] : [])];
}
const BASKET = ["basket"], BOX = ["box"], NO_TOOLS: string[] = [];
const leaves = (tree: TreeNode | undefined): number[] => !tree ? [] : !tree.left && !tree.right ? [tree.value] : [...leaves(tree.left), ...leaves(tree.right)];

function Rope({ p, q }: { p: Point; q: Point }) {
  const direction = q.x < p.x ? -1 : 1;
  const offset = Math.min(36, Math.abs(q.x - p.x) * .2);
  const dx = q.x - direction * offset - (p.x + direction * offset), dy = q.y - p.y - 5;
  return <TreePost x="-10" width="20" height={Math.hypot(dx, dy).toFixed(3)}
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

export default function EditTreeScene({ decorationKey, tree, mode, gap, basket, showBox, boxValue, badges = false, docked = false, pathValues = [], markedValues = [], highlightValue, onCatClick, onInsert, onDelete, onFillGap, onMessage }: {
  tree?: TreeNode; mode: EditMode;
  /** Korb und Transportbox liegen in der Seitenleiste (`[data-dock]`) statt rechts in der Szene. */
  docked?: boolean;
  decorationKey?: string;
  /** A cat that left its seat while its children still hang below it; shown as an empty seat. */
  gap?: number;
  /** The new cat waiting in the basket; `null` keeps the (now empty) basket in place so the tree does not jump. */
  basket?: number | null; showBox?: boolean; boxValue?: number; badges?: boolean;
  pathValues?: number[]; markedValues?: number[]; highlightValue?: number;
  onCatClick?: (value: number) => void; onInsert?: (parent?: number, side?: BranchSide) => void;
  onDelete?: (value: number) => void; onFillGap?: (value: number) => void; onMessage: (message: string) => void;
}) {
  const id = useId().replaceAll(":", "");
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<Drag | undefined>(undefined);
  const [drag, setDrag] = useState<Drag>();
  const [selected, setSelected] = useState<Source>();
  // The scene adopts the workspace's aspect ratio, so the tree gets all the room left of the tools.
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
  const dock = useSceneDock(svgRef, basket !== undefined ? BASKET : showBox ? BOX : NO_TOOLS, docked);

  const probe = treeLayout(tree);
  const treeWidth = probe.width;
  const showSlots = mode === "place";
  // Insertion levels always keep room for the free spots one level down, so the tree does not jump when they appear.
  const reserveSlots = showSlots || basket !== undefined;
  const deepest = Math.max(TOP, ...[...probe.cats.values()].map(p => p.y + (reserveSlots ? LEVEL_H : 0)));
  const baseY = deepest + 70;
  const toolsHeight = docked ? 0 : (basket !== undefined ? TOOL_H.basket + 15 : 0) + (showBox ? TOOL_H.box : 0) + 20;
  const viewHeight = Math.max(baseY + 40, toolsHeight, 620);
  // Docked, the tools live in the side panel and the tree gets the whole scene.
  const viewWidth = Math.max(docked ? 2 * EDGE + Math.max(treeWidth, MIN_TREE_W) : EDGE + Math.max(treeWidth, MIN_TREE_W) + PANEL_GAP + PANEL_W + 10, Math.round(viewHeight * aspect));
  const panelX = viewWidth - PANEL_W - 10;
  const regionWidth = docked ? viewWidth - 2 * EDGE : panelX - PANEL_GAP - EDGE;
  const originX = EDGE + (regionWidth - treeWidth) / 2;
  const groundWidth = Math.max(treeWidth, MIN_TREE_W) + 60;
  const main = treeLayout(tree, originX);
  const basketY = 20, boxY = basket !== undefined ? basketY + TOOL_H.basket + 15 : 20;
  // Where basket and box are drawn: in the side panel when docked, otherwise in the panel on the right.
  const basketArea = dockArea(dock, "basket", viewWidth, viewHeight), boxArea = dockArea(dock, "box", viewWidth, viewHeight);
  const basketSpot = !docked ? { x: panelX + PANEL_W / 2, y: basketY + 204, scale: 1 }
    : basketArea && (scale => ({ x: basketArea.cx, y: basketArea.cy + 68.5 * scale, scale }))(Math.min((basketArea.h - 4) / 140, (basketArea.w - 8) / 170));
  const boxSpot = !docked ? { x: panelX, y: boxY, w: PANEL_W, h: TOOL_H.box, gx: panelX + PANEL_W / 2 - 70, gy: boxY + 46, scale: 1 }
    : boxArea && (scale => ({ x: boxArea.x, y: boxArea.y, w: boxArea.w, h: boxArea.h, gx: boxArea.cx - 70 * scale, gy: boxArea.cy - 49 * scale, scale }))(Math.min((boxArea.w - 8) / 140, (boxArea.h - 4) / 128));
  const waiting = typeof basket === "number" ? basket : undefined;
  const facts = new Map(tree ? nodeFacts(tree).map(f => [f.node.value, f.bf]) : []);

  function hoverTarget(d: Drag): Target | undefined {
    if (!d.moved) return;
    const p = d.pos;
    if (d.source.kind === "basket" && mode === "place") {
      const slot = main.slots.find(s => Math.abs(p.x - s.x) < 42 && p.y > s.y - 120 && p.y < s.y + 30);
      return slot && { kind: "slot", slot };
    }
    // Docked, the card title above the box counts as well.
    if (d.source.kind === "cat" && mode === "delete" && boxSpot && p.x > boxSpot.x && p.x < boxSpot.x + boxSpot.w && p.y > boxSpot.y - (docked ? 50 : 0) && p.y < boxSpot.y + boxSpot.h) return { kind: "box" };
    if (d.source.kind === "cat" && mode === "fill" && gap !== undefined) {
      const spot = main.cats.get(gap)!;
      if (d.source.value !== gap && Math.abs(p.x - spot.x) < 60 && p.y > spot.y - 135 && p.y < spot.y + 30) return { kind: "gap" };
    }
  }
  const hover = drag ? hoverTarget(drag) : undefined;
  const delta = drag?.moved ? { x: drag.pos.x - drag.start.x, y: drag.pos.y - drag.start.y } : { x: 0, y: 0 };
  const canDrag = (source: Source) => source.kind === "basket" ? mode === "place" : (mode === "delete" || mode === "fill") && source.value !== gap;

  function svgPoint(event: { clientX: number; clientY: number }): Point {
    const matrix = svgRef.current!.getScreenCTM()!;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  }
  function begin(source: Source, event: ReactPointerEvent<SVGGElement>) {
    if (mode === "done" || event.button !== 0) return;
    if (source.kind === "cat" && !canInteractWithCat(source.value)) return;
    if (source.kind === "basket" && mode !== "place") return;
    const point = svgPoint(event);
    const next: Drag = { source, start: point, pos: point, moved: false };
    dragRef.current = next; setDrag(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: ReactPointerEvent<SVGGElement>) {
    const current = dragRef.current;
    if (!current || !canDrag(current.source)) return;
    const pos = svgPoint(event);
    const next = { ...current, pos, moved: current.moved || Math.hypot(pos.x - current.start.x, pos.y - current.start.y) > 6 };
    dragRef.current = next; setDrag(next);
  }
  function end(event: ReactPointerEvent<SVGGElement>, cancelled = false) {
    const current = dragRef.current;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    dragRef.current = undefined; setDrag(undefined);
    if (!current || cancelled) return;
    if (!current.moved) { click(current.source); return; }
    const target = hoverTarget(current);
    setSelected(undefined);
    if (target?.kind === "slot") onInsert?.(target.slot.parent, target.slot.side);
    else if (target?.kind === "box" && current.source.kind === "cat") onDelete?.(current.source.value);
    else if (target?.kind === "gap" && current.source.kind === "cat") onFillGap?.(current.source.value);
    else if (current.source.kind === "basket") onMessage(`Ziehe Katze ${basket} auf einen freien Platz (+) im Kratzbaum.`);
    else if (mode === "delete") onMessage("Ziehe die Katze in die Transportbox, um sie aus dem Kratzbaum zu entfernen.");
    else onMessage("Ziehe die Katze auf den leeren Platz, damit sie nachrückt.");
  }

  // Click / keyboard alternative to every drag: choose first, then the free spot or the box.
  function click(source: Source) {
    if (mode === "done") return;
    if (source.kind === "cat" && !canInteractWithCat(source.value)) return;
    if (source.kind === "basket") {
      if (mode !== "place") return;
      setSelected(selected?.kind === "basket" ? undefined : source);
      onMessage(`Katze ${basket} ausgewählt. Klicke den freien Platz (+), auf den sie gehört.`);
      return;
    }
    if (mode === "path" || mode === "mark") { onCatClick?.(source.value); return; }
    if (mode === "fill") { if (source.value !== gap) onFillGap?.(source.value); return; }
    if (mode === "delete") {
      const same = selected?.kind === "cat" && selected.value === source.value;
      setSelected(same ? undefined : source);
      onMessage(same ? "Auswahl aufgehoben." : `Katze ${source.value} ausgewählt. Klicke die Transportbox, damit sie auszieht.`);
      return;
    }
    if (mode === "place") onMessage(`Die neue Katze ${basket} wartet im Katzenkorb. Ziehe sie auf einen freien Platz (+).`);
  }
  function clickSlot(slot: Slot) {
    if (mode !== "place") return;
    if (selected?.kind === "basket") { setSelected(undefined); onInsert?.(slot.parent, slot.side); }
    else onMessage(`Wähle zuerst Katze ${basket} im Katzenkorb aus oder ziehe sie direkt auf den freien Platz.`);
  }
  function clickBox() {
    if (mode !== "delete") return;
    if (selected?.kind === "cat") { setSelected(undefined); onDelete?.(selected.value); }
    else onMessage("Wähle zuerst die Katze aus, die ausziehen soll, oder ziehe sie direkt in die Transportbox.");
  }
  function keys(event: KeyboardEvent, action: () => void) {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); action(); }
  }
  const isSelected = (source: Source) => !!selected && JSON.stringify(selected) === JSON.stringify(source);
  const dragging = (source: Source) => !!drag && drag.moved && JSON.stringify(drag.source) === JSON.stringify(source);
  const glow = `url(#${id}-glow)`;
  const interactive = mode !== "done";
  function canInteractWithCat(value: number) {
    return value !== gap && ((mode === "delete" && !!onDelete) || (mode === "fill" && !!onFillGap) || ((mode === "path" || mode === "mark") && !!onCatClick));
  }
  const catCursor = (value: number) => !interactive || value === gap ? "default" : mode === "delete" || mode === "fill" ? "grab" : mode === "path" || mode === "mark" ? "pointer" : "default";

  return <svg ref={svgRef} viewBox={`0 0 ${viewWidth} ${viewHeight}`} className="rotation-scene" role="group" aria-label="Kratzbaum zum Einfügen und Löschen">
    <defs>
      <filter id={`${id}-glow`} x="-40%" y="-30%" width="180%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e8b72e" /></filter>
    </defs>

    {/* Tree */}
    <g stroke="#44372c" strokeWidth="2">
      {[...new Set([...leaves(tree), ...(tree ? [tree.value] : [])])].map(value => {
        const p = main.cats.get(value)!;
        return <TreePost key={`support-${value}`} x={p.x - 11} y={p.y + 10} width="22" height={Math.max(0, baseY - 10 - p.y)} />;
      })}
      {edgesOf(tree).map(([a, b]) => <Rope key={`${a}:${b}`} p={main.cats.get(a)!} q={main.cats.get(b)!} />)}
      <rect x={originX + treeWidth / 2 - groundWidth / 2} y={baseY} width={groundWidth} height="18" rx="9" fill="#e7bc8e" />
    </g>
    <g pointerEvents="none" aria-hidden="true">{[...main.cats.values()].filter(p=>p.node.value!==gap).map(p=><rect key={p.node.value} x={p.x-55} y={p.y} width="110" height="18" rx="9" fill="#e7bc8e" stroke="#44372c" strokeWidth="2" />)}</g>
    <TreeDecorations sessionKey={decorationKey ?? id} nodes={[...main.cats.values()]} base={{left:originX+treeWidth/2-groundWidth/2,right:originX+treeWidth/2+groundWidth/2,y:baseY}} bounds={{left:0,right:viewWidth}} seatHalfWidth={55} badgeWidth={badges?74:0} reserved={main.slots.map(slot=>({x:slot.x-28,y:slot.y-96,width:56,height:114}))}  />
    {showSlots && main.slots.map(slot => {
      const active = hover?.kind === "slot" && hover.slot === slot;
      const label = slot.parent === undefined ? "Freier Platz an der Wurzel" : `Freier ${slot.side === "left" ? "linker" : "rechter"} Platz an Katze ${slot.parent}`;
      return <g key={`${slot.parent}-${slot.side}`} role="button" tabIndex={0} aria-label={label} onClick={() => clickSlot(slot)} onKeyDown={event => keys(event, () => clickSlot(slot))} style={{ cursor: "pointer" }}>
        {slot.parent !== undefined && <line x1={main.cats.get(slot.parent)!.x} y1={main.cats.get(slot.parent)!.y + 14} x2={slot.x} y2={slot.y - 96} stroke="#a7b6a1" strokeWidth="3" strokeDasharray="6 6" />}
        <rect x={slot.x - 28} y={slot.y - 96} width="56" height="114" rx="14" fill={active ? "#cbd0b8" : selected?.kind === "basket" || drag?.source.kind === "basket" ? "#faf6ec" : "#faf6ec88"} stroke="#a7b6a1" strokeWidth="2" strokeDasharray="6 5" />
        <text x={slot.x} y={slot.y - 32} textAnchor="middle" fontSize="24" fill="#52604d" pointerEvents="none">+</text>
      </g>;
    })}
    {[...main.cats.values()].map(spot => {
      const value = spot.node.value;
      if (value === gap) {
        const active = hover?.kind === "gap";
        return <g key={value} transform={`translate(${spot.x} ${spot.y})`} role="button" tabIndex={0} aria-label={`Leerer Platz von Katze ${value}`}
          onClick={() => onMessage("Ziehe die Katze, die nachrücken soll, auf diesen leeren Platz, oder klicke sie an.")}
          onKeyDown={event => keys(event, () => onMessage("Wähle mit Tab die Katze, die nachrücken soll, und drücke Enter."))}>
          <rect x="-46" y="-118" width="92" height="114" rx="16" fill={active ? "#cbd0b8" : "#faf6ec"} stroke="#a7b6a1" strokeWidth="2.5" strokeDasharray="7 5" />
          <text x="0" y="-52" textAnchor="middle" fontSize="34" fontWeight="800" fill="#52604d" pointerEvents="none">?</text>
          <rect x="-55" width="110" height="18" rx="9" fill="#e7bc8e" stroke="#44372c" strokeWidth="2" strokeDasharray="6 4" />
        </g>;
      }
      const source: Source = { kind: "cat", value };
      const marked = markedValues.includes(value);
      const onPath = pathValues.includes(value);
      const offset = dragging(source) ? delta : { x: 0, y: 0 };
      return <g key={value} transform={`translate(${spot.x + offset.x} ${spot.y + offset.y})`} className="rotation-cat" data-edit-cat={value}
        role="button" tabIndex={canInteractWithCat(value) ? 0 : -1} aria-disabled={!canInteractWithCat(value)} data-interactive={canInteractWithCat(value)} aria-label={`Katze ${value}${marked ? ", markiert" : ""}${onPath ? ", auf dem Suchweg" : ""}`} aria-pressed={mode === "mark" ? marked : isSelected(source)}
        style={{ cursor: catCursor(value), touchAction: "none" }}
        onPointerDown={event => begin(source, event)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
        onKeyDown={event => keys(event, () => click(source))}>
        {marked && <g pointerEvents="none"><circle cy="-62" r="64" fill="#f7ddc4" fillOpacity=".55" stroke="#c98a55" strokeWidth="4" /><circle cx="-44" cy="-112" r="13" fill="#c98a55" /><path d="M-50 -112 l5 5 l9 -10" fill="none" stroke="#fff8e9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></g>}
        <CatGlyph seat={false} value={value} appearanceBF={facts.get(value) ?? 0} bf={badges ? facts.get(value) : undefined} glow={isSelected(source) || dragging(source) || highlightValue === value || pathValues.at(-1) === value} onPath={onPath} filter={glow} />
      </g>;
    })}

    {/* Basket with the new cat */}
    {basket !== undefined && basketSpot && <g>
      {!docked && <>
        <rect x={panelX} y={basketY} width={PANEL_W} height={TOOL_H.basket} rx="24" fill="#faf6ec" stroke="#cbd0b8" strokeWidth="3" />
        <text x={panelX + PANEL_W / 2} y={basketY + 32} textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Katzenkorb</text>
        {basket === null && <text x={panelX + PANEL_W / 2} y={basketY + 120} textAnchor="middle" fontSize="15" fill="#52604d">Der Korb ist leer</text>}
      </>}
      <BasketArtwork transform={`translate(${basketSpot.x} ${basketSpot.y}) scale(${basketSpot.scale.toFixed(4)})`} />
      {waiting !== undefined && (() => {
        const source: Source = { kind: "basket" };
        const offset = dragging(source) ? delta : { x: 0, y: 0 };
        return <g transform={`translate(${basketSpot.x + offset.x} ${basketSpot.y - 35 * basketSpot.scale + offset.y}) scale(${(.85 * basketSpot.scale).toFixed(4)})`} className="rotation-cat" role="button" tabIndex={mode === "place" ? 0 : -1} aria-disabled={mode !== "place"} data-interactive={mode === "place"}
          aria-label={`Neue Katze ${waiting} im Katzenkorb`} aria-pressed={isSelected(source)} style={{ cursor: mode === "place" ? "grab" : "default", touchAction: "none" }}
          onPointerDown={event => begin(source, event)} onPointerMove={move} onPointerUp={event => end(event)} onPointerCancel={event => end(event, true)}
          onKeyDown={event => keys(event, () => click(source))}>
          <CatGlyph seat={false} value={waiting} glow={isSelected(source) || dragging(source) || mode === "place"} filter={glow} />
        </g>;
      })()}
      <BasketArtwork part="front" transform={`translate(${basketSpot.x} ${basketSpot.y}) scale(${basketSpot.scale.toFixed(4)})`} />
    </g>}

    {/* Transport box */}
    {showBox && boxSpot && <g role="button" tabIndex={mode === "delete" ? 0 : -1} aria-label="Transportbox: Katze aus dem Kratzbaum entfernen" onClick={clickBox} onKeyDown={event => keys(event, clickBox)} style={{ cursor: mode === "delete" ? "pointer" : "default" }}>
      <rect x={boxSpot.x} y={boxSpot.y} width={boxSpot.w} height={boxSpot.h} rx={docked ? 14 : 24} fill={hover?.kind === "box" ? "#f7ddc4" : docked ? "transparent" : "#faf6ec"} stroke={hover?.kind === "box" ? "#c98a55" : docked ? "none" : "#cbd0b8"} strokeWidth="3" />
      {!docked && <text x={panelX + PANEL_W / 2} y={boxY + 32} textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Transportbox</text>}
      <g transform={`translate(${boxSpot.gx} ${boxSpot.gy}) scale(${boxSpot.scale.toFixed(4)})`} pointerEvents="none">
        <CarrierArtwork value={boxValue} />
      </g>
    </g>}
  </svg>;
}
