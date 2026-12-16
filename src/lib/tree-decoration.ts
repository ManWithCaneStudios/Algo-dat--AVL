import type { TreeNode } from "./search-tree";

export type DecorationNode = { node: TreeNode; x: number; y: number; scale?: number; onShelf?: boolean };
export type DecorationBox = { x: number; y: number; width: number; height: number };
export type Decoration = DecorationBox & { kind: "cave" | "toy" | "small-plant" | "large-plant"; mirrored: boolean; owner?: number };
export type DecorationLayout = {
  nodes: DecorationNode[]; base: { left: number; right: number; y: number };
  bounds: { left: number; right: number }; seatHalfWidth: number;
  badgeWidth?: number; reserved?: DecorationBox[];
};
const overlaps = (a: DecorationBox, b: DecorationBox, pad = 4) => a.x < b.x + b.width + pad && a.x + a.width + pad > b.x && a.y < b.y + b.height + pad && a.y + a.height + pad > b.y;

type Anchored = { decoration: Decoration; dx: number; dy: number; scale: number; floor: number };
const sessions = new Map<string, { items: Anchored[]; removed: Set<number>; fixed?: Map<number, Decoration> }>();
/** Generate once for a task; thereafter only transform the stored artwork. */
export function persistentDecorations(key: string, layout: DecorationLayout, fixedSeats = false): Decoration[] {
  let session = sessions.get(key);
  if (!session) {
    const main = layout.nodes.filter(p=>!p.onShelf);
    const decorations = planDecorations({...layout,nodes:main});
    session = {items:decorations.map(decoration=>{
      const owner=main.find(p=>p.node.value===decoration.owner);
      return {decoration,dx:owner?decoration.x-owner.x:0,dy:owner?decoration.y-owner.y:0,scale:owner?.scale??1,floor:(decoration.x-layout.base.left)/(layout.base.right-layout.base.left)};
    }),removed:new Set()};
    sessions.set(key,session);
    if(sessions.size>256)sessions.delete(sessions.keys().next().value!);
  }
  const main=layout.nodes.filter(p=>!p.onShelf);
  const children=new Set(main.flatMap(p=>[p.node.left?.value,p.node.right?.value]));
  const supports=main.filter(p=>!children.has(p.node.value)||(!p.node.left&&!p.node.right));
  return session.items.flatMap((item,index)=>{
    if(session.removed.has(index))return [];
    const d=item.decoration;
    if(d.kind==='cave'){
      const cave={...d,x:layout.base.left+item.floor*(layout.base.right-layout.base.left),y:layout.base.y-d.height};
      if(supports.some(p=>overlaps(cave,{x:p.x-12,y:p.y+18,width:24,height:Math.max(0,layout.base.y-p.y-18)},0))){session.removed.add(index);return [];}
      return [cave];
    }
    if(fixedSeats){
      session.fixed ??= new Map();
      let fixed=session.fixed.get(index);
      if(!fixed){const p=layout.nodes.find(p=>p.node.value===d.owner);if(!p)return [];fixed={...d,x:p.x+item.dx,y:p.y+item.dy};session.fixed.set(index,fixed);}
      return [fixed];
    }
    const owner=layout.nodes.find(p=>p.node.value===d.owner);
    if(!owner)return [];
    const scale=(owner.scale??1)/item.scale;
    return [{...d,x:owner.x+item.dx*scale,y:owner.y+item.dy*scale,width:d.width*scale,height:d.height*scale}];
  });
}

/** Segment/rectangle clipping, with the thickness of the wooden branch. */
function crosses(a: { x: number; y: number }, b: { x: number; y: number }, box: DecorationBox) {
  let low = 0, high = 1;
  for (const [start, delta, min, max] of [[a.x, b.x - a.x, box.x - 15, box.x + box.width + 15], [a.y, b.y - a.y, box.y - 15, box.y + box.height + 15]]) {
    if (Math.abs(delta) < .001) { if (start < min || start > max) return false; }
    else { const t1 = (min - start) / delta, t2 = (max - start) / delta; low = Math.max(low, Math.min(t1, t2)); high = Math.min(high, Math.max(t1, t2)); if (low > high) return false; }
  }
  return true;
}

/** Seeded by the tree's values: stable through clicks and renders, varied for
 * new exercise trees. Plants may overlap cats geometrically: render them
 * behind every cat, number badge and drop target. */
export function planDecorations({ nodes, base, bounds, seatHalfWidth, badgeWidth = 0, reserved = [] }: DecorationLayout): Decoration[] {
  if (!nodes.length) return [];
  let state = nodes.reduce((hash, p) => Math.imul(hash ^ p.node.value, 16777619) >>> 0, 2166136261);
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  const byValue = new Map(nodes.map(p => [p.node.value, p]));
  const childValues = new Set(nodes.flatMap(p => [p.node.left?.value, p.node.right?.value]));
  const cats = nodes.map(p => ({ x: p.x - 60, y: p.y - 150, width: 120, height: 153 }));
  const badges = badgeWidth ? nodes.map(p => ({ x: p.x - badgeWidth / 2, y: p.y + 20, width: badgeWidth, height: 28 })) : [];
  const supports = nodes.filter(p => !childValues.has(p.node.value) || (!p.node.left && !p.node.right)).map(p => ({ x: p.x - 15, y: p.y + 18, width: 30, height: Math.max(0, base.y - p.y - 18) }));
  const edges = nodes.flatMap(p => [p.node.left, p.node.right].flatMap(child => { const q = child && byValue.get(child.value); return q ? [{ a: { x: p.x, y: p.y + 18 }, b: { x: q.x, y: q.y + 8 } }] : []; }));
  const result: Decoration[] = [];
  function free(d: Decoration) {
    if (d.x < bounds.left + 4 || d.x + d.width > bounds.right - 4 || d.y < 3 || d.y + d.height > base.y) return false;
    const plant = d.kind === "small-plant" || d.kind === "large-plant";
    if (plant) return !result.some(b => overlaps(d, b));
    if ([...cats, ...badges, ...supports, ...reserved, ...result].some(b => overlaps(d, b))) return false;
    if (nodes.some(p => p.node.value !== d.owner && overlaps(d, { x: p.x - seatHalfWidth, y: p.y, width: seatHalfWidth * 2, height: 19 }))) return false;
    return !edges.some(edge => crosses(edge.a, edge.b, d));
  }
  if (random() < .85) {
    for (const [width,height] of [[76,57],[64,48]]) {
      const candidates: number[] = [];
      for (let x = base.left + 14; x + width <= base.right - 14; x += 18) candidates.push(x);
      const offset = Math.floor(random() * candidates.length);
      for (let i = 0; i < candidates.length; i++) {
        const d: Decoration = { kind: "cave", x: candidates[(offset + i) % candidates.length], y: base.y-height, width, height, mirrored: random() < .5 };
        if (free(d)) { result.push(d); break; }
      }
      if(result.length)break;
    }
  }
  const shuffled = nodes.map(p => ({ p, order: random() })).sort((a, b) => a.order - b.order);
  for (const { p } of shuffled) {
    if (result.length >= 5 || random() > .78) continue;
    const sideCost = (side: number) => {
      const area = {x:p.x + side*(seatHalfWidth-18)-33,y:p.y+5,width:66,height:145};
      const occupied = nodes.filter(q=>q.node.value!==p.node.value && q.y>p.y && overlaps(area,{x:q.x-60,y:q.y-150,width:120,height:153})).length;
      return occupied*10 + ((side<0?p.node.left:p.node.right)?2:0);
    };
    const leftCost=sideCost(-1),rightCost=sideCost(1);
    const firstSide = leftCost===rightCost ? (random()<.5?-1:1) : leftCost<rightCost ? -1 : 1;
    const types = (random() < .45 ? ["large-plant", "small-plant", "toy"] : random() < .5 ? ["toy", "small-plant", "large-plant"] : ["small-plant", "toy", "large-plant"]) as Decoration["kind"][];
    let placed = false;
    for (const side of [firstSide, -firstSide]) {
      for (const kind of types) {
        const plant = kind === "large-plant" || kind === "small-plant";
        if (plant && result.filter(d=>d.kind.endsWith("plant")).length >= 2) continue;
        const width = kind === "large-plant" ? 66 : kind === "small-plant" ? 44 : 18;
        const height = kind === "large-plant" ? 139 : kind === "small-plant" ? 77 : 44;
        const x = plant ? p.x + side * (seatHalfWidth - 18) - width / 2 : p.x + side * (seatHalfWidth - 4) - width / 2;
        const d: Decoration = { kind, x, y: p.y + (kind === "toy" ? 12 : kind === "large-plant" ? -24 : 0), width, height, mirrored: side > 0, owner: p.node.value };
        if (free(d)) { result.push(d); placed = true; break; }
      }
      if (placed) break;
    }
  }
  return result;
}
