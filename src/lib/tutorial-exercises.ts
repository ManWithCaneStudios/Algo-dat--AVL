import { replaceNode } from "./tree-edit";
import { categoryTrees, errorTrees, exampleTrees, pathChallenges, repairChallenge, type TreeNode, treeHeight } from "./search-tree";

export function nodeFacts(tree: TreeNode): { node: TreeNode; left: number; right: number; bf: number }[] {
  const left = treeHeight(tree.left), right = treeHeight(tree.right);
  return [...(tree.left ? nodeFacts(tree.left) : []), ...(tree.right ? nodeFacts(tree.right) : []), { node: tree, left, right, bf: right - left }];
}

const balanceTemplates: TreeNode[] = [
  { value: 40, left: { value: 20, left: { value: 10, left: { value: 5 } } }, right: { value: 60 } },
  { value: 40, left: { value: 20 }, right: { value: 60, left: { value: 50 }, right: { value: 80, right: { value: 90 } } } },
  { value: 50, left: { value: 30, left: { value: 20, left: { value: 10 } } }, right: { value: 80, left: { value: 70 }, right: { value: 90 } } },
];

const rotationTemplates: TreeNode[] = [
  { value: 20, right: { value: 40, right: { value: 60 } } },
  { value: 30, left: { value: 10 }, right: { value: 60, left: { value: 45 }, right: { value: 80, right: { value: 90 } } } },
  { value: 40, left: { value: 20 }, right: { value: 80, left: { value: 60, right: { value: 70 } }, right: { value: 100, right: { value: 110 } } } },
];

// Left-right knicks: root BF −2, left child BF +1. Mirrored they become right-left knicks.
const doubleRotationTemplates: TreeNode[] = [
  { value: 30, left: { value: 10, right: { value: 20 } } },
  { value: 50, left: { value: 20, left: { value: 10 }, right: { value: 40, left: { value: 30 } } }, right: { value: 60 } },
  { value: 60, left: { value: 20, left: { value: 10 }, right: { value: 40, left: { value: 30 }, right: { value: 50 } } }, right: { value: 80 } },
];

// Binary but not a search tree (two cats swapped) and right-heavy: one rotation balances it,
// yet the search for the target still fails until the swapped cats are exchanged back.
const chaosTemplate: { tree: TreeNode; target: number } = {
  target: 45,
  tree: { value: 30, left: { value: 10 }, right: { value: 60, left: { value: 80 }, right: { value: 45, right: { value: 90 } } } },
};

/** One tree of the insertion and deletion levels. `mark` adds a step: tap the cats whose balance changed or that broke the AVL rule. */
export type EditTemplate = { tree: TreeNode; value: number; followPath?: boolean; mark?: "changed" | "unbalanced"; noMirror?: boolean };
const t = (value: number, left?: TreeNode, right?: TreeNode): TreeNode => ({ value, ...(left ? { left } : {}), ...(right ? { right } : {}) });

// Level 5 · Insertion. The trees show the state AFTER inserting `value` (a leaf); the level starts without it.
const insertTemplates: EditTemplate[][] = [
  // 5.1 Follow the search path, then seat the new cat.
  [
    { tree: t(50, t(30, t(20), t(40)), t(70, t(60, undefined, t(65)), t(80))), value: 65, followPath: true },
    { tree: t(40, t(20, t(10), t(30, t(25))), t(60, undefined, t(70))), value: 25, followPath: true },
    { tree: t(30, t(15, t(10), t(20)), t(45, t(40), t(50, undefined, t(55)))), value: 55, followPath: true },
  ],
  // 5.2 Which balance factors change? Two seats, one seat, and every seat up to the root.
  [
    { tree: t(40, t(20, t(10), t(30)), t(60, undefined, t(70))), value: 70, mark: "changed" },
    { tree: t(40, t(20, t(10), t(30)), t(60, t(50), t(70))), value: 70, mark: "changed" },
    { tree: t(50, t(30, t(20), t(40, undefined, t(45))), t(70, t(60), t(80))), value: 45, mark: "changed" },
  ],
  // 5.3 Extreme cases: one new cat breaks the AVL rule, up to the root.
  [
    { tree: t(30, t(20, t(10))), value: 10, mark: "unbalanced" },
    { tree: t(40, t(20, t(10, t(5))), t(50)), value: 5, mark: "unbalanced" },
  ],
];

// Level 6 · Deletion. The trees show the state BEFORE deleting `value`.
const deleteTemplates: EditTemplate[][] = [
  // 6.1 A leaf: without consequences, then one that tips a borderline parent.
  [
    { tree: t(40, t(20, t(10), t(30)), t(60, t(50), t(70))), value: 70 },
    { tree: t(20, t(10), t(30, t(25))), value: 10, mark: "unbalanced" },
  ],
  // 6.2 One child moves up with its whole branch.
  [
    { tree: t(20, t(10), t(30, undefined, t(40))), value: 30 },
    { tree: t(40, t(20, t(10, undefined, t(15)), t(30)), t(60, undefined, t(70))), value: 10, mark: "changed" },
  ],
  // 6.3 Two children: the successor takes the seat. Never mirrored: the successor is always
  // found on the right, so a mirrored tree would turn the deep successor into a harmless leaf.
  [
    { tree: t(20, t(10), t(30, t(25), t(40))), value: 30, noMirror: true },
    { tree: t(50, t(30, t(20), t(40, t(35))), t(70, t(60))), value: 30, mark: "changed", noMirror: true },
  ],
];

// Mirroring plus reversed value ranks preserves ordering violations and balance.
export function createExerciseSet(seed: number) {
  let state = seed >>> 0;
  const random = () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  function variant(tree: TreeNode, forcedMirror?: boolean) {
    const original = nodeFacts(tree).map(fact => fact.node.value).sort((a, b) => a - b);
    const mirror = forcedMirror ?? random() < .5;
    let next = 5 + Math.floor(random() * 15);
    const numbers = original.map(() => (next += 3 + Math.floor(random() * 7)));
    const mapped = new Map(original.map((value, index) => [value, numbers[mirror ? numbers.length - 1 - index : index]]));
    function build(node: TreeNode): TreeNode {
      const left = mirror ? node.right : node.left, right = mirror ? node.left : node.right;
      return { value: mapped.get(node.value)!, ...(left ? { left: build(left) } : {}), ...(right ? { right: build(right) } : {}) };
    }
    return { tree: build(tree), value: (value: number) => mapped.get(value)! };
  }
  const balanceMirror = random() < .5;
  return {
    exampleTrees: exampleTrees.map(tree => variant(tree).tree),
    errorTrees: errorTrees.map(({ tree, wrongValues }) => { const v = variant(tree); return { tree: v.tree, wrongValues: wrongValues.map(v.value) }; }),
    pathChallenges: pathChallenges.map(({ tree, target }) => { const v = variant(tree); return { tree: v.tree, target: v.value(target) }; }),
    categoryTrees: categoryTrees.map(tree => variant(tree).tree),
    repairChallenge: (() => { const v = variant(repairChallenge.tree); return { tree: v.tree, target: v.value(repairChallenge.target) }; })(),
    balanceRounds: balanceTemplates.map((tree, index) => {
      const generated = variant(tree, balanceMirror).tree;
      const facts = nodeFacts(generated);
      const manualValues = index === 0 ? facts.map(f => f.node.value) : facts.filter(f => f.node.left || f.node.right).slice(index === 1 ? 0 : -3).map(f => f.node.value);
      return { tree: generated, manualValues };
    }),
    rotationRounds: rotationTemplates.map(tree => variant(tree, false).tree),
    rightRotationRounds: rotationTemplates.map(tree => variant(tree, true).tree),
    leftRightRotationRounds: doubleRotationTemplates.map(tree => variant(tree, false).tree),
    rightLeftRotationRounds: doubleRotationTemplates.map(tree => variant(tree, true).tree),
    freeroamSeed: Math.floor(random() * 2147483647),
    chaosChallenge: (() => { const v = variant(chaosTemplate.tree); return { tree: v.tree, target: v.value(chaosTemplate.target) }; })(),
    // Added last so that the random numbers of all earlier levels stay as they were.
    insertRounds: insertTemplates.map(step => step.map(({ tree, value, ...rest }) => {
      const v = variant(tree);
      return { ...rest, tree: replaceNode(v.tree, v.value(value)), value: v.value(value) };
    })),
    deleteRounds: deleteTemplates.map(step => step.map(({ tree, value, noMirror, ...rest }) => {
      const v = variant(tree, noMirror ? false : undefined);
      return { ...rest, tree: v.tree, value: v.value(value) };
    })),
  };
}

export type ExerciseSet = ReturnType<typeof createExerciseSet>;

/** A retry keeps the teaching templates but must not repeat any tree's number layout. */
export function createFreshExerciseSet(previous: ExerciseSet, seed: number): ExerciseSet {
  function trees(value: unknown): string[] {
    if (!value || typeof value !== "object") return [];
    if ("value" in value && typeof value.value === "number") return [JSON.stringify(value)];
    return Object.values(value).flatMap(trees);
  }
  const oldTrees = trees(previous);
  for (let offset = 0; offset < 100; offset++) {
    const next = createExerciseSet((seed + offset) >>> 0);
    if (trees(next).every((tree, index) => tree !== oldTrees[index])) return next;
  }
  throw new Error("Could not generate fresh tutorial exercises");
}
