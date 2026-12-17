import type { TreeNode } from "./search-tree";
import type { BranchSide } from "./rotation";
import { treeHeight } from "./search-tree";

/** Builds a node without empty child keys. */
function node(value: number, left?: TreeNode, right?: TreeNode): TreeNode {
  return { value, ...(left ? { left } : {}), ...(right ? { right } : {}) };
}

export function findNode(tree: TreeNode | undefined, value: number): TreeNode | undefined {
  if (!tree) return;
  if (tree.value === value) return tree;
  return findNode(value < tree.value ? tree.left : tree.right, value) ?? findNode(tree.left, value) ?? findNode(tree.right, value);
}

export function subtreeValues(tree: TreeNode | undefined): number[] {
  return tree ? [...subtreeValues(tree.left), tree.value, ...subtreeValues(tree.right)] : [];
}

/** The cats a search for `value` visits, and the free spot where it ends. */
export function insertSpot(tree: TreeNode | undefined, value: number): { path: number[]; parent?: number; side?: BranchSide } {
  const path: number[] = [];
  let current = tree, parent: number | undefined, side: BranchSide | undefined;
  while (current) {
    path.push(current.value);
    parent = current.value;
    side = value < current.value ? "left" : "right";
    current = current[side];
  }
  return { path, parent, side };
}

export function insertValue(tree: TreeNode | undefined, value: number): TreeNode {
  if (!tree) return { value };
  return value < tree.value ? node(tree.value, insertValue(tree.left, value), tree.right) : node(tree.value, tree.left, insertValue(tree.right, value));
}

/**
 * Which numbers may sit on the free spot below `parent` on `side`: every ancestor on the way
 * there limits the range from one side. Returns the closest limiting cats.
 */
export function spotBounds(tree: TreeNode, parent: number, side: BranchSide): { above?: number; below?: number } {
  let above: number | undefined, below: number | undefined;
  let current: TreeNode | undefined = tree;
  while (current) {
    const goLeft: boolean = current.value === parent ? side === "left" : parent < current.value;
    if (goLeft) below = current.value; else above = current.value;
    if (current.value === parent) break;
    current = goLeft ? current.left : current.right;
  }
  // `above`: the value must be greater than it; `below`: the value must be smaller than it.
  return { above, below };
}

/** Puts `replacement` (or nothing) where the cat `value` sits. */
export function replaceNode(tree: TreeNode | undefined, value: number, replacement?: TreeNode): TreeNode | undefined {
  if (!tree) return;
  if (tree.value === value) return replacement;
  return node(tree.value, replaceNode(tree.left, value, replacement), replaceNode(tree.right, value, replacement));
}

export type DeleteKind = "leaf" | "one" | "two";
export function deleteKind(target: TreeNode): DeleteKind {
  return target.left && target.right ? "two" : target.left || target.right ? "one" : "leaf";
}

/** Smallest cat in the right subtree: it fits between everything left and right of the gap. */
export function successorOf(target: TreeNode): number | undefined {
  let current = target.right;
  while (current?.left) current = current.left;
  return current?.value;
}
/** Largest cat in the left subtree. */
export function predecessorOf(target: TreeNode): number | undefined {
  let current = target.left;
  while (current?.right) current = current.right;
  return current?.value;
}

/** Deletion with one child: the child moves up together with its whole branch. */
export function liftOnlyChild(tree: TreeNode, value: number): TreeNode | undefined {
  const target = findNode(tree, value)!;
  return replaceNode(tree, value, target.left ?? target.right);
}

/**
 * Deletion with two children: the successor takes the free seat. Its own seat is then taken by
 * its right child (it never has a left one), exactly like a deletion with one child.
 */
export function replaceWithSuccessor(tree: TreeNode, value: number): { tree: TreeNode; successor: number; movedUp?: number } {
  const target = findNode(tree, value)!;
  const successor = successorOf(target)!;
  const successorNode = findNode(target.right, successor)!;
  const right = replaceNode(target.right, successor, successorNode.right);
  return { tree: replaceNode(tree, value, node(successor, target.left, right))!, successor, movedUp: successorNode.right?.value };
}

/** Balance factor for every seat in the tree, keyed by the way from the root ("" = root, "L", "LR", …). */
export function balanceBySeat(tree: TreeNode | undefined): Map<string, { value: number; bf: number }> {
  const seats = new Map<string, { value: number; bf: number }>();
  function visit(current: TreeNode | undefined, key: string) {
    if (!current) return;
    seats.set(key, { value: current.value, bf: treeHeight(current.right) - treeHeight(current.left) });
    visit(current.left, `${key}L`);
    visit(current.right, `${key}R`);
  }
  visit(tree, "");
  return seats;
}

/**
 * Cats whose own balance factor differs from before. Each cat is compared with itself, wherever it
 * sits: a cat that moved up into a free seat only counts if its own BF changed (one child moving up
 * keeps its whole branch, so its BF stays). Cats that were not there before (a newly inserted one)
 * or are gone afterwards (the deleted one) are left out: there is nothing to compare.
 */
export function changedCats(before: TreeNode | undefined, after: TreeNode | undefined): { value: number; before: number; after: number }[] {
  const old = new Map([...balanceBySeat(before).values()].map(seat => [seat.value, seat.bf]));
  return [...balanceBySeat(after).values()].flatMap(seat => {
    const previous = old.get(seat.value);
    return previous !== undefined && previous !== seat.bf ? [{ value: seat.value, before: previous, after: seat.bf }] : [];
  });
}

export function unbalancedCats(tree: TreeNode | undefined): { value: number; bf: number }[] {
  return [...balanceBySeat(tree).values()].filter(seat => Math.abs(seat.bf) > 1);
}

export { signed } from "./search-tree";
