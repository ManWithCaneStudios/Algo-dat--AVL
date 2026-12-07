import { treeHeight, type TreeNode } from "./search-tree";
import { attachBranch, liftLeftChild, liftRightChild, type BranchSide, type RotationDirection } from "./rotation";

/** Everything the free-roam level keeps track of; one snapshot per undo step. */
export type FreeroamState = { tree?: TreeNode; inventory: TreeNode[]; basket: number; seed: number };

export function seededRandom(seed: number) {
  // mulberry32: neighbouring seeds still give unrelated sequences.
  let state = seed | 0;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function treeValues(tree: TreeNode | undefined): number[] {
  return tree ? [...treeValues(tree.left), tree.value, ...treeValues(tree.right)] : [];
}

function rebuild(node: TreeNode): TreeNode {
  // Standard AVL rebalancing, used only to generate a valid starting tree.
  const bf = (n?: TreeNode) => n ? treeHeight(n.right) - treeHeight(n.left) : 0;
  const rotateLeft = (n: TreeNode): TreeNode => ({ ...n.right!, left: { ...n, right: n.right!.left } });
  const rotateRight = (n: TreeNode): TreeNode => ({ ...n.left!, right: { ...n, left: n.left!.right } });
  if (bf(node) > 1) return rotateLeft(bf(node.right) < 0 ? { ...node, right: rotateRight(node.right!) } : node);
  if (bf(node) < -1) return rotateRight(bf(node.left) > 0 ? { ...node, left: rotateLeft(node.left!) } : node);
  return node;
}
export function avlInsert(node: TreeNode | undefined, value: number): TreeNode {
  if (!node) return { value };
  if (value === node.value) return node;
  return rebuild(value < node.value ? { ...node, left: avlInsert(node.left, value) } : { ...node, right: avlInsert(node.right, value) });
}

/** A cat number between 1 and 99 that is not used anywhere yet. */
export function freeValue(seed: number, used: number[]): number {
  const random = seededRandom(seed);
  const taken = new Set(used);
  if (taken.size >= 99) return 0;
  let value = 1 + Math.floor(random() * 99);
  while (taken.has(value)) value = value % 99 + 1;
  return value;
}

export function generateFreeroam(seed: number): FreeroamState {
  const random = seededRandom(seed);
  const count = 6 + Math.floor(random() * 3);
  let tree: TreeNode | undefined;
  const used: number[] = [];
  while (used.length < count) {
    const value = 1 + Math.floor(random() * 99);
    if (used.includes(value)) continue;
    used.push(value); tree = avlInsert(tree, value);
  }
  return { tree, inventory: [], basket: freeValue(seed + 1, used), seed: seed + 2 };
}

export function allValues(state: FreeroamState): number[] {
  return [...treeValues(state.tree), ...state.inventory.flatMap(treeValues), state.basket];
}
function withNewBasket(state: FreeroamState, next: Omit<FreeroamState, "basket" | "seed">): FreeroamState {
  const draft = { ...next, basket: 0, seed: state.seed + 1 };
  return { ...draft, basket: freeValue(state.seed, allValues(draft)) };
}

/** Places a node or branch on an empty spot; parent undefined means the empty root. */
function place(tree: TreeNode | undefined, branch: TreeNode, parent?: number, side?: BranchSide): TreeNode {
  if (parent === undefined || !side) {
    if (tree) throw new Error("Die Wurzel ist bereits belegt.");
    return branch;
  }
  return attachBranch(tree!, parent, side, branch);
}

export function insertBasket(state: FreeroamState, parent?: number, side?: BranchSide): FreeroamState {
  return withNewBasket(state, { tree: place(state.tree, { value: state.basket }, parent, side), inventory: state.inventory });
}

export function attachInventory(state: FreeroamState, index: number, parent?: number, side?: BranchSide): FreeroamState {
  return { ...state, tree: place(state.tree, state.inventory[index], parent, side), inventory: state.inventory.filter((_, i) => i !== index) };
}

/** Removes one cat; its subtrees stay intact and go onto the shelf. */
export function removeCat(state: FreeroamState, value: number): { state: FreeroamState; orphans: TreeNode[] } {
  let orphans: TreeNode[] = [];
  function cut(node: TreeNode | undefined): TreeNode | undefined {
    if (!node) return;
    if (node.value === value) { orphans = [node.left, node.right].filter((n): n is TreeNode => !!n); return; }
    const left = cut(node.left), right = cut(node.right);
    return { value: node.value, ...(left ? { left } : {}), ...(right ? { right } : {}) };
  }
  const inventoryIndex = state.inventory.findIndex(item => item.value === value || treeValues(item).includes(value));
  if (inventoryIndex >= 0) {
    const item = cut(state.inventory[inventoryIndex]);
    const inventory = [...state.inventory.slice(0, inventoryIndex), ...(item ? [item] : []), ...state.inventory.slice(inventoryIndex + 1)];
    return { state: { ...state, inventory: [...inventory, ...orphans] }, orphans };
  }
  const tree = cut(state.tree);
  return { state: { ...state, tree, inventory: [...state.inventory, ...orphans] }, orphans };
}

export function swapCats(state: FreeroamState, first: number, second: number): FreeroamState {
  const swap = (node?: TreeNode): TreeNode | undefined => node && {
    value: node.value === first ? second : node.value === second ? first : node.value,
    ...(node.left ? { left: swap(node.left) } : {}), ...(node.right ? { right: swap(node.right) } : {}),
  };
  return { ...state, tree: swap(state.tree) };
}

export type FreeRotation = { state: FreeroamState; pivot: number; direction: RotationDirection; orphan?: TreeNode; tree: TreeNode };
/** Lifts a cat above its parent; the inner subtree goes onto the shelf instead of being reattached automatically. */
export function rotateUp(state: FreeroamState, value: number): FreeRotation | undefined {
  if (!state.tree) return;
  const plan = liftRightChild(state.tree, value) ?? liftLeftChild(state.tree, value);
  if (!plan) return;
  return { state: { ...state, tree: plan.tree, inventory: plan.shelf ? [...state.inventory, plan.shelf] : state.inventory }, pivot: plan.pivot, direction: plan.direction, orphan: plan.shelf, tree: plan.tree };
}
