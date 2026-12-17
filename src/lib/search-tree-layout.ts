import type { TreeNode } from "./search-tree";

type RelativeNode = { node: TreeNode; x: number; depth: number };

/** Keep a child's ears clear of the parent's BF badge, even in a deep one-sided branch. */
export function layoutSearchTree(tree: TreeNode) {
  function branch(node: TreeNode, preferred: number): RelativeNode[] {
    const left = node.left ? branch(node.left, preferred / 2) : [];
    const right = node.right ? branch(node.right, preferred / 2) : [];
    let offset = Math.max(104, preferred);
    // Wider sibling subtrees must also stay apart on every shared row.
    for (const depth of new Set(left.map(p => p.depth))) {
      const a = left.filter(p => p.depth === depth), b = right.filter(p => p.depth === depth);
      if (b.length) offset = Math.max(offset, (Math.max(...a.map(p => p.x)) - Math.min(...b.map(p => p.x)) + 148) / 2);
    }
    return [{ node, x: 0, depth: 0 }, ...left.map(p => ({ ...p, x: p.x - offset, depth: p.depth + 1 })), ...right.map(p => ({ ...p, x: p.x + offset, depth: p.depth + 1 }))];
  }
  const positions = branch(tree, 205).map(p => ({ node: p.node, x: 400 + p.x, y: 145 + p.depth * 155 }));
  const parents = new Map<number, { x: number; y: number; value: number }>();
  for (const p of positions) for (const child of [p.node.left, p.node.right]) if (child) parents.set(child.value, { x: p.x, y: p.y, value: p.node.value });
  return positions.map(p => ({ ...p, parent: parents.get(p.node.value) }));
}
