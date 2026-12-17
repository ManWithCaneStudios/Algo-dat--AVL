import type { TreeNode } from "./search-tree";

export type DecorationNode = { node: TreeNode; x: number; y: number; scale?: number; onShelf?: boolean };
export type DecorationBox = { x: number; y: number; width: number; height: number };
export type Decoration = DecorationBox & { kind: "cave" | "toy" | "vine"; mirrored: boolean; owner?: number };
export type DecorationLayout = {
  nodes: DecorationNode[]; base: { left: number; right: number; y: number };
  bounds: { left: number; right: number }; seatHalfWidth: number; seatHeight?: number;
  badgeWidth?: number; reserved?: DecorationBox[];
};
/** A decoration as drawn right now: `visible` is false while the tree overlaps it (e.g. mid-rotation). */
export type PlacedDecoration = Decoration & { visible: boolean };

/*
 * Only the existing artwork is used: the cat cave and the pompom toy from tree-parts.png and the
 * vine from plant-small.png, always at the same size. Placement follows a few calm rules instead of
 * scattering pieces around: the cave stands in the widest free gap on the base, the toy hangs from the
 * end of a seat, and vines drape over the outer ends of the outermost seats. Nothing may cover a cat,
 * a seat, a number or BF badge, a post, a branch or a free spot.
 */
const SIZE = { cave: { width: 80, height: 60 }, toy: { width: 28, height: 63 }, vine: { width: 44, height: 77 } } as const;

const overlaps = (a: DecorationBox, b: DecorationBox, pad = 4) => a.x < b.x + b.width + pad && a.x + a.width + pad > b.x && a.y < b.y + b.height + pad && a.y + a.height + pad > b.y;

/** Segment/rectangle clipping, with the thickness of the wooden branch. */
function crosses(a: { x: number; y: number }, b: { x: number; y: number }, box: DecorationBox) {
  let low = 0, high = 1;
  for (const [start, delta, min, max] of [[a.x, b.x - a.x, box.x - 12, box.x + box.width + 12], [a.y, b.y - a.y, box.y - 12, box.y + box.height + 12]]) {
    if (Math.abs(delta) < .001) { if (start < min || start > max) return false; }
    else { const t1 = (min - start) / delta, t2 = (max - start) / delta; low = Math.max(low, Math.min(t1, t2)); high = Math.min(high, Math.max(t1, t2)); if (low > high) return false; }
  }
  return true;
}

const childrenOf = (nodes: DecorationNode[]) => new Set(nodes.flatMap(p => [p.node.left?.value, p.node.right?.value]));
/** Root and leaves stand on their own post down to the base. */
const supportsOf = (nodes: DecorationNode[]) => { const children = childrenOf(nodes); return nodes.filter(p => !children.has(p.node.value) || (!p.node.left && !p.node.right)); };

/** Does the decoration stay clear of everything that belongs to the tree? */
function fits(d: Decoration, { nodes, base, bounds, seatHalfWidth, badgeWidth = 0, reserved = [] }: DecorationLayout, others: Decoration[] = []) {
  if (d.x < bounds.left + 4 || d.x + d.width > bounds.right - 4 || d.y < 3 || d.y + d.height > base.y + (d.kind === "cave" ? 0 : -4)) return false;
  const byValue = new Map(nodes.map(p => [p.node.value, p]));
  const boxes: DecorationBox[] = [...reserved, ...others];
  for (const p of nodes) {
    const s = p.scale ?? 1;
    if (badgeWidth) boxes.push({ x: p.x - badgeWidth / 2 * s, y: p.y + 20 * s, width: badgeWidth * s, height: 28 * s });
    if (p.node.value === d.owner) continue;
    boxes.push({ x: p.x - 52 * s, y: p.y - 130 * s, width: 104 * s, height: 133 * s }, { x: p.x - seatHalfWidth * s, y: p.y, width: seatHalfWidth * 2 * s, height: 19 * s });
  }
  for (const p of supportsOf(nodes)) boxes.push({ x: p.x - 13, y: p.y + 18, width: 26, height: Math.max(0, base.y - p.y - 18) });
  if (boxes.some(b => overlaps(d, b))) return false;
  // A vine may grow along a branch; a toy hanging through one would look wrong.
  if (d.kind !== "toy") return true;
  return !nodes.some(p => [p.node.left, p.node.right].some(child => { const q = child && byValue.get(child.value); return !!q && crosses({ x: p.x, y: p.y + 18 }, { x: q.x, y: q.y + 8 }, d); }));
}

/** Toy or vine hanging from one end of a seat. A vine may be shortened a little where the seat is low. */
function hanging(kind: "toy" | "vine", p: DecorationNode, side: number, seatHalfWidth: number, badgeWidth: number, size = 1, seatHeight = 18): Decoration {
  const width = SIZE[kind].width * size, height = SIZE[kind].height * size;
  // The cord must stay under the flat underside, inside the rounded seat corner.
  // If a BF badge leaves no room here, fits() rejects the toy instead of moving it outside.
  const inner = kind === "toy" ? seatHalfWidth - 12 : seatHalfWidth - 16;
  const clear = badgeWidth ? badgeWidth / 2 + 5 + width / 2 : 0;
  const offset = kind === "toy" ? inner : Math.min(Math.max(inner, clear), seatHalfWidth + 6);
  return { kind, x: p.x + side * offset - width / 2, y: p.y + (kind === "toy" ? seatHeight : -4), width, height, mirrored: side > 0, owner: p.node.value };
}

/** Seeded by the tree's values: stable through clicks and renders, varied for new exercise trees. */
export function planDecorations(layout: DecorationLayout): Decoration[] {
  const { nodes, base, seatHalfWidth, badgeWidth = 0, seatHeight = 18 } = layout;
  if (!nodes.length) return [];
  let state = nodes.reduce((hash, p) => Math.imul(hash ^ p.node.value, 16777619) >>> 0, 2166136261);
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const result: Decoration[] = [];
  const place = (d: Decoration) => { if (fits(d, layout, result)) { result.push(d); return true; } return false; };

  // The cave stands in the middle of the widest free stretch of the base.
  const posts = supportsOf(nodes).map(p => p.x).sort((a, b) => a - b);
  const stops = [base.left + 8, ...posts.flatMap(x => [x - 14, x + 14]), base.right - 8];
  let gap = { from: 0, to: 0 };
  for (let i = 0; i < stops.length - 1; i += 2) if (stops[i + 1] - stops[i] > gap.to - gap.from) gap = { from: stops[i], to: stops[i + 1] };
  if (gap.to - gap.from >= SIZE.cave.width + 30) {
    const { width, height } = SIZE.cave;
    place({ kind: "cave", x: (gap.from + gap.to) / 2 - width / 2, y: base.y - height, width, height, mirrored: random() < .5 });
  }

  // Outer ends of the outermost seats first: that is where a vine or a toy looks intentional.
  const leaves = nodes.filter(p => !p.node.left && !p.node.right);
  const centre = (Math.min(...nodes.map(p => p.x)) + Math.max(...nodes.map(p => p.x))) / 2;
  const flip = random() < .5 ? -1 : 1;
  const ends = [...leaves].sort((a, b) => Math.abs(b.x - centre) - Math.abs(a.x - centre) || flip * (a.x - b.x))
    .map(p => ({ p, side: p.x < centre ? -1 : 1 }));
  // Then any seat end without a branch below it, e.g. a cat with only one child.
  for (const p of nodes) for (const side of [-1, 1]) if (!(side < 0 ? p.node.left : p.node.right) && !ends.some(e => e.p === p && e.side === side)) ends.push({ p, side });
  const used = new Set<string>();
  const tryKind = (kind: "toy" | "vine") => {
    for (const { p, side } of ends) {
      const key = `${p.node.value}:${side}`;
      if (used.has(key)) continue;
      if ((kind === "toy" ? [1] : [1.25, 1, .85, .7]).some(size => place(hanging(kind, p, side, seatHalfWidth, badgeWidth, size, seatHeight)))) { used.add(key); return true; }
    }
    return false;
  };
  const vineFirst = random() < .5;
  tryKind(vineFirst ? "vine" : "toy");
  tryKind(vineFirst ? "toy" : "vine");
  // A wide tree gets a second vine.
  if (nodes.length >= 6 && random() < .6) tryKind("vine");
  return result;
}

type Anchored = { decoration: Decoration; dx: number; dy: number; scale: number; floor: number };
const sessions = new Map<string, { items: Anchored[]; fixed?: Map<number, Decoration & { seat: { x: number; y: number } }> }>();

/** Generate once for a task; thereafter only move the stored artwork with its seat. A piece that would
 * cover part of the tree after a change (rotation, deletion, …) fades out until there is room again. */
export function persistentDecorations(key: string, layout: DecorationLayout, fixedSeats = false): PlacedDecoration[] {
  const main = layout.nodes.filter(p => !p.onShelf);
  // The server must not reuse a plan: its ids repeat across requests and trees, which broke hydration.
  const browser = typeof window !== "undefined";
  let session = browser ? sessions.get(key) : undefined;
  if (!session) {
    session = {
      items: planDecorations({ ...layout, nodes: main }).map(decoration => {
        const owner = main.find(p => p.node.value === decoration.owner);
        return { decoration, dx: owner ? decoration.x - owner.x : 0, dy: owner ? decoration.y - owner.y : 0, scale: owner?.scale ?? 1, floor: (decoration.x - layout.base.left) / (layout.base.right - layout.base.left) };
      }),
    };
    if (browser) {
      sessions.set(key, session);
      if (sessions.size > 256) sessions.delete(sessions.keys().next().value!);
    }
  }
  const current = session;
  const placed = current.items.flatMap((item, index): Decoration[] => {
    const d = item.decoration;
    if (d.kind === "cave") return [{ ...d, x: layout.base.left + item.floor * (layout.base.right - layout.base.left), y: layout.base.y - d.height }];
    if (fixedSeats) {
      current.fixed ??= new Map();
      let fixed = current.fixed.get(index);
      if (!fixed) { const p = layout.nodes.find(p => p.node.value === d.owner); if (!p) return []; fixed = { ...d, x: p.x + item.dx, y: p.y + item.dy, seat: { x: p.x, y: p.y } }; current.fixed.set(index, fixed); }
      // Cats may swap seats: the piece belongs to whichever cat sits on its seat now.
      const { seat, ...piece } = fixed;
      const sitter = layout.nodes.find(p => Math.abs(p.x - seat.x) < 1 && Math.abs(p.y - seat.y) < 1);
      return [{ ...piece, owner: sitter?.node.value ?? piece.owner }];
    }
    const owner = main.find(p => p.node.value === d.owner);
    if (!owner) return [];
    const scale = (owner.scale ?? 1) / item.scale;
    return [{ ...d, x: owner.x + item.dx * scale, y: owner.y + item.dy * scale, width: d.width * scale, height: d.height * scale }];
  });
  const check = { ...layout, nodes: main };
  return placed.map((d, index) => ({ ...d, visible: fits(d, check, placed.filter((_, other) => other < index)) }));
}
