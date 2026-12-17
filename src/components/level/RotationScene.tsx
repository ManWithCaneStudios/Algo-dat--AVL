"use client";
import TreeDecorations from "./TreeDecorations";
import TreePost from "./TreePost";

import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { signed, type TreeNode } from "@/lib/search-tree";
import { attachBranch, liftLeftChild, liftRightChild, type LeftRotation, type BranchSide, type RotationDirection } from "@/lib/rotation";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { useSettings } from "@/lib/settings";
import { catSprite, catTagOffset, catSpriteOffset } from "@/lib/cat-appearance";
import { dockArea, useSceneDock } from "./sceneDock";

type Point = { x: number; y: number };
type Placed = Point & { node: TreeNode; spread: number; scale?: number };
type Preview = { before: TreeNode; after: TreeNode; beforeShelf?: TreeNode; afterShelf?: TreeNode; from?: Map<number, Point>; rotation?: LeftRotation };
type Drag = { kind: "rotate" | "branch"; value: number; start: Point; delta: Point; plan?: LeftRotation };
type Slot = Point & { parent: number; side: BranchSide; width: number };

function layout(tree: TreeNode | undefined, shelf = false): Map<number, Placed> {
  const result = new Map<number, Placed>();
  function visit(node: TreeNode, x: number, y: number, spread: number) {
    result.set(node.value, { node, x, y, spread });
    // Deeper siblings keep at least 120 units apart so their seats do not overlap.
    const childSpread = shelf ? spread / 2 : Math.max(60, spread / 2);
    if (node.left) visit(node.left, x - spread, y + (shelf ? 115 : 150), childSpread);
    if (node.right) visit(node.right, x + spread, y + (shelf ? 115 : 150), childSpread);
  }
  if (tree) visit(tree, shelf ? 930 : 400, shelf ? 535 : 140, shelf ? 65 : 185);
  return result;
}
const SHELF = ["shelf"];

function edges(tree: TreeNode | undefined): [number, number][] {
  if (!tree) return [];
  return [...(tree.left ? [[tree.value, tree.left.value] as [number, number], ...edges(tree.left)] : []), ...(tree.right ? [[tree.value, tree.right.value] as [number, number], ...edges(tree.right)] : [])];
}

export default function RotationScene({ decorationKey, tree, shelf, selectedValue, locked, rotationDisabled = false, direction = "left", docked = false, onRotate, onAttach, onMessage, onBusyChange }: {
  tree: TreeNode; shelf?: TreeNode; selectedValue?: number; locked: boolean; rotationDisabled?: boolean; direction?: RotationDirection | "both";
  /** Die Ablage liegt in der Seitenleiste (`[data-dock="shelf"]`) statt rechts in der Szene. */
  docked?: boolean;
  decorationKey?: string;
  onBusyChange?: (busy: boolean) => void;
  onRotate: (plan: LeftRotation) => void; onAttach: (tree: TreeNode, parent: number, side: BranchSide) => void; onMessage: (message: string) => void;
}) {
  const id = useId().replaceAll(":", "");
  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef(0);
  const dragRef = useRef<Drag | undefined>(undefined);
  const progressRef = useRef(0);
  const { showBalance } = useSettings();
  const [drag, setDrag] = useState<Drag>();
  const [preview, setPreview] = useState<Preview>();
  const [progress, setProgress] = useState(0);
  const [settling, setSettling] = useState(false);
  useEffect(() => { onBusyChange?.(settling || !!drag); }, [settling, drag, onBusyChange]);
  useEffect(() => () => onBusyChange?.(false), [onBusyChange]);
  const [selected, setSelected] = useState<number | undefined>(selectedValue);
  // "both" allows left and right rotations on the same tree (double rotations).
  const lift = direction === "left" ? liftRightChild : direction === "right" ? liftLeftChild
    : (root: TreeNode, value: number) => liftRightChild(root, value) ?? liftLeftChild(root, value);
  function canInteract(value: number) {
    return !locked && !settling && (shelf ? value === shelf.value : !rotationDisabled && !!lift(tree, value));
  }
  const limitMessage = direction === "both" ? "Pro Baum sind zwei Rotationen erlaubt." : "Pro Baum ist nur eine Rotation erlaubt.";
  const dragWord = (rotation: RotationDirection) => rotation === "left" ? "links" : "rechts";
  const wrongChildHint = direction === "both"
    ? "Ziehe eine Kindkatze schräg nach oben auf den Platz ihres Elternknotens. Der Elternknoten ist der Drehpunkt."
    : `Für diese Rotation ziehst du das ${direction === "left" ? "rechte" : "linke"} Kind nach ${dragWord(direction)} oben. Sein Elternknoten ist der Drehpunkt.`;
  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);
  const dock = useSceneDock(svgRef, SHELF, docked);

  const beforeTree = preview?.before ?? tree;
  const afterTree = preview?.after ?? tree;
  const beforeShelf = preview ? preview.beforeShelf : shelf;
  const afterShelf = preview ? preview.afterShelf : shelf;
  // Without its own shelf the scene only needs the width of the tree.
  const viewWidth = docked ? 820 : 1100;
  const baseY = Math.max(650, ...[...layout(beforeTree).values(), ...layout(afterTree).values()].map(p => p.y + 70));
  // A free spot sits exactly where the child would appear, so two spots never share a position.
  // Spots below the fourth level are never needed for a rotation and would leave the scene.
  const slots: Slot[] = shelf ? [...layout(tree).values()].filter(p => p.y < 140 + 3 * 150).flatMap(p => (["left", "right"] as const).filter(side => !p.node[side])
    .map(side => ({ parent: p.node.value, side, x: p.x + (side === "left" ? -1 : 1) * p.spread, y: p.y + 150, width: p.spread < 92.5 ? 64 : 80 }))) : [];
  const viewHeight = Math.max(750, baseY + 40, ...slots.map(slot => slot.y + 40));
  const area = dockArea(dock, "shelf", viewWidth, viewHeight);
  /** Positions of a branch on the shelf: centred in the side panel and shrunk if it would not fit. */
  function shelfLayout(branch: TreeNode | undefined): Map<number, Placed> {
    const placed = layout(branch, true);
    if (!area || !placed.size) return placed;
    const all = [...placed.values()];
    const left = Math.min(...all.map(p => p.x)) - 58, right = Math.max(...all.map(p => p.x)) + 58;
    const top = Math.min(...all.map(p => p.y)) - 130, bottom = Math.max(...all.map(p => p.y)) + (showBalance ? 48 : 22);
    const scale = Math.max(0.4, Math.min(1, (area.w - 24) / (right - left), (area.h - 24) / (bottom - top)));
    return new Map(all.map(p => [p.node.value, { ...p, x: area.cx + (p.x - (left + right) / 2) * scale, y: area.cy + (p.y - (top + bottom) / 2) * scale, scale }]));
  }
  const before = new Map([...layout(beforeTree), ...shelfLayout(beforeShelf)]);
  const after = new Map([...layout(afterTree), ...shelfLayout(afterShelf)]);
  const points = new Map<number, Placed>();
  for (const [value, original] of before) {
    const start = preview?.from?.get(value) ?? original;
    const end = after.get(value) ?? original;
    let x = start.x + (end.x - start.x) * progress;
    let y = start.y + (end.y - start.y) * progress;
    const scale = (original.scale ?? 1) + ((end.scale ?? 1) - (original.scale ?? 1)) * progress;
    // Separate arcs make the rising child and descending parent readable.
    if (preview?.rotation?.pivot === value) x += Math.sin(progress * Math.PI) * (preview.rotation.direction === "left" ? -35 : 35);
    if (preview?.rotation?.lifted === value) y -= Math.sin(progress * Math.PI) * 60;
    if (!preview && drag?.kind === "branch" && layout(shelf, true).has(value)) { x += drag.delta.x; y += drag.delta.y; }
    points.set(value, { ...original, x, y, scale });
  }
  const beforeEdges = [...edges(beforeTree), ...edges(beforeShelf)];
  const mainPoints = [...new Set([...layout(beforeTree).keys(), ...layout(afterTree).keys()])].map(value => points.get(value)!);
  const baseLeft = Math.min(65, ...mainPoints.map(p => p.x - 28));
  const baseRight = Math.max(770, ...mainPoints.map(p => p.x + 28));
  const afterEdges = [...edges(afterTree), ...edges(afterShelf)];
  const edgeKeys = new Set([...beforeEdges, ...afterEdges].map(([a, b]) => `${a}:${b}`));
  const facts = new Map([...nodeFacts(tree), ...(shelf ? nodeFacts(shelf) : [])].map(f => [f.node.value, f]));
  function nearestSlot(position: Point): Slot | undefined {
    return slots.filter(slot => Math.abs(position.x - slot.x) < 44 && position.y > slot.y - 112 && position.y < slot.y + 20)
      .sort((a, b) => Math.hypot(position.x - a.x, position.y - a.y + 48) - Math.hypot(position.x - b.x, position.y - b.y + 48))[0];
  }
  const hoverSlot = drag?.kind === "branch" ? nearestSlot({ x: drag.start.x + drag.delta.x, y: drag.start.y + drag.delta.y }) : undefined;

  function point(event: ReactPointerEvent<SVGGElement>): Point {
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
      const eased = time * time * (3 - 2 * time);
      progressRef.current = from + (to - from) * eased;
      setProgress(progressRef.current);
      if (time < 1) frameRef.current = requestAnimationFrame(tick);
      else { done(); setPreview(undefined); setProgress(0); progressRef.current = 0; setSettling(false); }
    }
    frameRef.current = requestAnimationFrame(tick);
  }
  function start(value: number, event: ReactPointerEvent<SVGGElement>) {
    if (!canInteract(value) || event.button !== 0) return;
    setSelected(value);
    const origin = point(event);
    if (shelf) {
      if (value !== shelf.value) { onMessage("Ziehe den abgelegten Ast an seiner obersten Katze. Alle Katzen darunter kommen gemeinsam mit."); return; }
      const next: Drag = { kind: "branch", value, start: origin, delta: { x: 0, y: 0 } };
      dragRef.current = next; setDrag(next);
    } else {
      if (rotationDisabled) { onMessage(`${limitMessage} Nutze „Rückgängig“, um einen neuen Versuch zu starten.`); return; }
      const plan = lift(tree, value);
      if (!plan) { onMessage(wrongChildHint); return; }
      dragRef.current = { kind: "rotate", value, start: origin, delta: { x: 0, y: 0 }, plan };
      setPreview({ before: tree, after: plan.tree, afterShelf: plan.shelf, rotation: plan });
      setProgress(0); progressRef.current = 0;
      onMessage(`Katze ${plan.pivot} ist der Drehpunkt. Ziehe Katze ${value} nach ${dragWord(plan.direction)} oben auf ihren Platz.`);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: ReactPointerEvent<SVGGElement>) {
    const current = dragRef.current;
    if (!current) return;
    const position = point(event);
    current.delta = { x: position.x - current.start.x, y: position.y - current.start.y };
    if (current.kind === "branch") { setDrag({ ...current }); return; }
    const from = layout(tree).get(current.value)!;
    const to = layout(tree).get(current.plan!.pivot)!;
    const dx = to.x - from.x, dy = to.y - from.y;
    const amount = Math.max(0, Math.min(1, (current.delta.x * dx + current.delta.y * dy) / (dx * dx + dy * dy)));
    progressRef.current = amount; setProgress(amount);
  }
  function attach(parent: number, side: BranchSide, delta?: Point) {
    if (!shelf || locked || settling) return;
    const attached = attachBranch(tree, parent, side, shelf);
    const from = new Map<number, Point>();
    if (delta) for (const [value, p] of shelfLayout(shelf)) from.set(value, { x: p.x + delta.x, y: p.y + delta.y });
    setPreview({ before: tree, beforeShelf: shelf, after: attached, from });
    setDrag(undefined); progressRef.current = 0; setProgress(0);
    animate(1, () => onAttach(attached, parent, side));
  }
  function release(event: ReactPointerEvent<SVGGElement>, cancelled = false) {
    const current = dragRef.current;
    dragRef.current = undefined;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (!current) return;
    if (current.kind === "branch") {
      const position = point(event);
      const target = nearestSlot(position);
      if (!cancelled && target) attach(target.parent, target.side, current.delta);
      else {
        const from = new Map<number, Point>();
        for (const [value, p] of shelfLayout(shelf)) from.set(value, { x: p.x + current.delta.x, y: p.y + current.delta.y });
        setPreview({ before: tree, beforeShelf: shelf, after: tree, afterShelf: shelf, from });
        setDrag(undefined); progressRef.current = 0; setProgress(0);
        animate(1, () => onMessage("Der Ast bleibt auf der Ablage. Ziehe ihn auf einen freien linken oder rechten Ast. Ob die Platzierung stimmt, prüfst du anschließend mit „Bestätigen“."));
      }
    } else if (!cancelled && progressRef.current >= .55) {
      animate(1, () => onRotate(current.plan!));
    } else {
      animate(0, () => onMessage(`Noch keine Rotation: Ziehe Katze ${current.value} weiter nach ${dragWord(current.plan!.direction)} oben. Der Baum ist wieder in seiner Ausgangslage.`));
    }
  }
  function keyboard(value: number, key: string) {
    if (!canInteract(value) || dragRef.current) return;
    if (shelf) { if (value === shelf.value) { setSelected(value); onMessage("Wähle mit Tab einen freien linken oder rechten Ast und setze den Teilbaum dort mit Enter ein."); } return; }
    if (rotationDisabled) { onMessage(`${limitMessage} Nutze „Rückgängig“ für einen neuen Versuch.`); return; }
    // With both directions allowed, ← only performs left rotations and → only right rotations.
    const plan = direction === "both" && key === "ArrowLeft" ? liftRightChild(tree, value)
      : direction === "both" && key === "ArrowRight" ? liftLeftChild(tree, value) : lift(tree, value);
    if (!plan) {
      onMessage(direction !== "both" ? `Wähle das ${direction === "left" ? "rechte" : "linke"} Kind des Drehpunkts.`
        : key === "ArrowLeft" ? `Pfeil links dreht ein rechtes Kind nach links oben. Katze ${value} ist kein rechtes Kind.`
          : key === "ArrowRight" ? `Pfeil rechts dreht ein linkes Kind nach rechts oben. Katze ${value} ist kein linkes Kind.`
            : "Wähle eine Kindkatze; ihr Elternknoten wird zum Drehpunkt.");
      return;
    }
    setSelected(value); setPreview({ before: tree, after: plan.tree, afterShelf: plan.shelf, rotation: plan });
    animate(1, () => onRotate(plan));
  }

  return <svg ref={svgRef} viewBox={`0 0 ${viewWidth} ${viewHeight}`} className="rotation-scene" role="group" aria-label={`Kratzbaum für ${direction === "left" ? "Linksrotation" : direction === "right" ? "Rechtsrotation" : "Doppelrotation"}`} data-preview-progress={progress.toFixed(3)}>
    <defs>
      <filter id={`${id}-glow`} x="-40%" y="-30%" width="180%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#e8b72e" /></filter>
    </defs>
    {!docked && <>
      <rect x="805" y="370" width="280" height="360" rx="24" fill="#faf6ec" stroke="#cbd0b8" strokeWidth="3" strokeDasharray="8 5" />
      <text x="945" y="401" textAnchor="middle" fontSize="22" fontWeight="800" fill="#2f4a3b">Ablage</text>
      {!shelf && !preview?.afterShelf && <text x="945" y="440" textAnchor="middle" fontSize="15" fill="#52604d">Platz für einen ganzen Ast</text>}
    </>}
    <g stroke="#44372c" strokeWidth="2">
      {[...new Set([...nodeFacts(beforeTree), ...nodeFacts(afterTree)].filter(f => !f.node.left && !f.node.right).map(f => f.node.value))].map(value => {
        const p = points.get(value)!;
        const wasLeaf = nodeFacts(beforeTree).some(f => f.node.value === value && !f.node.left && !f.node.right);
        const isLeaf = nodeFacts(afterTree).some(f => f.node.value === value && !f.node.left && !f.node.right);
        return <TreePost key={`support-${value}`} x={p.x - 11} y={p.y + 10} width="22" height={Math.max(0, baseY - 10 - p.y)} opacity={wasLeaf && isLeaf ? 1 : wasLeaf ? 1 - progress : progress} />;
      })}
      {[beforeTree, ...(preview ? [afterTree] : [])].map((root, index) => { const p = points.get(root.value)!; return <TreePost key={`${root.value}-${index}`} x={p.x - 11} y={p.y + 10} width="22" height={Math.max(0, baseY - 10 - p.y)} opacity={preview ? index === 0 ? 1 - progress : progress : 1} />; })}
      {[...edgeKeys].map(key => {
        const [a, b] = key.split(":").map(Number);
        const p = points.get(a)!, q = points.get(b)!;
        // Branches on the shelf may be drawn smaller; their ropes shrink with them.
        const scale = Math.min(p.scale ?? 1, q.scale ?? 1);
        const direction = q.x < p.x ? -1 : 1;
        const offset = Math.min(36 * scale, Math.abs(q.x - p.x) * .2);
        const dx = q.x - direction * offset - (p.x + direction * offset), dy = q.y - p.y - 5 * scale;
        const opacity = !preview ? 1 : beforeEdges.some(e => e[0] === a && e[1] === b) ? afterEdges.some(e => e[0] === a && e[1] === b) ? 1 : 1 - progress : progress;
        return <TreePost key={key} x={-10 * scale} width={20 * scale} height={Math.hypot(dx, dy).toFixed(5)} opacity={opacity}
          transform={`translate(${p.x + direction * offset} ${p.y + 12 * scale}) rotate(${(Math.atan2(dy, dx) * 180 / Math.PI - 90).toFixed(5)})`} />;
      })}
      <rect x={baseLeft} y={baseY} width={baseRight - baseLeft} height="18" rx="9" fill="#e7bc8e" />
    </g>
    <g pointerEvents="none" aria-hidden="true">{[...points].map(([value,p])=><g key={value} transform={`translate(${p.x} ${p.y}) scale(${p.scale??1})`}><rect x="-55" width="110" height="18" rx="9" fill="#e7bc8e" stroke="#44372c" strokeWidth="2" /></g>)}</g>
    <TreeDecorations sessionKey={decorationKey ?? id} nodes={[...points.values()].map(p=>({...p,onShelf:layout(beforeShelf,true).has(p.node.value)||layout(afterShelf,true).has(p.node.value)}))} base={{left:baseLeft,right:baseRight,y:baseY}} bounds={{left:0,right:viewWidth}} seatHalfWidth={55} badgeWidth={showBalance?74:0} reserved={slots.map(slot=>({x:slot.x-slot.width/2,y:slot.y-108,width:slot.width,height:126}))}  />
    {shelf && !preview && slots.map(slot => <g key={`${slot.parent}-${slot.side}`} role="button" tabIndex={locked || settling ? -1 : 0}
      aria-label={`Freier ${slot.side === "left" ? "linker" : "rechter"} Ast an Katze ${slot.parent}`}
      data-drop-parent={slot.parent} data-drop-side={slot.side}
      onClick={event => { if (!locked && !settling) attach(Number(event.currentTarget.dataset.dropParent), event.currentTarget.dataset.dropSide as BranchSide); }}
      onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); attach(Number(event.currentTarget.dataset.dropParent), event.currentTarget.dataset.dropSide as BranchSide); } }}>
      <rect x={slot.x - slot.width / 2} y={slot.y - 108} width={slot.width} height="126" rx="14" fill={hoverSlot === slot ? "#cbd0b8" : "#faf6ecbb"} stroke="#a7b6a1" strokeWidth="2" strokeDasharray="6 5" />
      <text x={slot.x} y={slot.y - 52} textAnchor="middle" fontSize="24" fill="#52604d" pointerEvents="none">+</text>
      <rect x={slot.x - slot.width / 2 + 3} y={slot.y} width={slot.width - 6} height="14" rx="7" fill="#faf6ec" stroke="#a7b6a1" strokeDasharray="5 4" />
    </g>)}
    {preview?.rotation && <g opacity={1 - progress} pointerEvents="none"><circle cx={layout(tree).get(preview.rotation.pivot)!.x} cy={layout(tree).get(preview.rotation.pivot)!.y - 55} r="64" fill="none" stroke="#8a9c37" strokeWidth="3" strokeDasharray="7 5" /></g>}
    {[...points].map(([value, p]) => {
      const bf = facts.get(value)?.bf;
      const onShelf = layout(shelf, true).has(value);
      const highlighted = selected === value || preview?.rotation?.pivot === value;
      const canDrag = canInteract(value);
      return <g key={value} transform={`translate(${p.x} ${p.y})${p.scale !== undefined && p.scale !== 1 ? ` scale(${p.scale.toFixed(4)})` : ""}`} className="tree-cat rotation-cat" data-highlighted={highlighted} data-rotation-cat={value}
        role="button" tabIndex={canDrag ? 0 : -1} aria-disabled={!canDrag} data-interactive={canDrag} aria-label={onShelf && shelf?.value === value ? `Ast ab Katze ${value} ziehen` : `Katze ${value} rotieren`}
        style={{ cursor: canDrag ? "grab" : "default", touchAction: "none" }}
        onPointerDown={event => start(value, event)} onPointerMove={move} onPointerUp={event => release(event)} onPointerCancel={event => release(event, true)}
        onKeyDown={event => { if (event.key === "Enter" || event.key === " " || (direction !== "right" && event.key === "ArrowLeft") || (direction !== "left" && event.key === "ArrowRight")) { event.preventDefault(); keyboard(value, event.key); } }}>
        <rect x="-58" y="-130" width="116" height="150" fill="transparent" />
        <image transform={`translate(0 ${catSpriteOffset(bf ?? 0) * .9})`} href={catSprite(bf ?? 0)} x="-50" y="-126" width="100" height="128" filter={highlighted ? `url(#${id}-glow)` : undefined} preserveAspectRatio="xMidYMax meet" />

        <g transform={`translate(0 ${catTagOffset(bf ?? 0) * .9})`}><circle cx="-2" cy="-40" r="12.5" fill="#fff8e9" stroke={highlighted ? "#b5c646" : "#2f4a3b"} strokeWidth="1.7" />
        <rect x="-4.2" y="-57" width="4.4" height="8" rx="2" fill="#e9b52b" stroke="#6b4618" />
        <text x="-2" y="-39" textAnchor="middle" dominantBaseline="central" fontSize="15" fontWeight="800" fill="#263d31">{value}</text></g>
        {!preview && showBalance && bf !== undefined && <g pointerEvents="none"><rect x="-37" y="21" width="74" height="25" rx="8" fill={Math.abs(bf) > 1 ? "#f7ddc4" : "#faf6ec"} stroke="#cbd0b8" /><text x="0" y="39" textAnchor="middle" fontSize="16" fontWeight="700" fill="#263d31">BF {signed(bf)}</text></g>}
      </g>;
    })}
  </svg>;
}
