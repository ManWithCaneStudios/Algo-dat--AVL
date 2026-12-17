/* eslint-disable @typescript-eslint/no-require-imports -- Standalone CommonJS model check. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "avl-retries-"));
try {
  for (const name of ["search-tree", "rotation", "tree-edit", "tutorial-exercises"]) {
    fs.writeFileSync(path.join(dir, name + ".js"), ts.transpileModule(fs.readFileSync(path.join(__dirname, "../src/lib", name + ".ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
  }
  const { createExerciseSet, createFreshExerciseSet, nodeFacts } = require(path.join(dir, "tutorial-exercises.js"));
  const { isSearchTree, treeHeight } = require(path.join(dir, "search-tree.js"));
  function trees(value) {
    if (!value || typeof value !== "object") return [];
    if (typeof value.value === "number") return [value];
    return Object.values(value).flatMap(trees);
  }
  function properties(tree) {
    const facts = nodeFacts(tree);
    return { count: facts.length, height: treeHeight(tree), ordered: isSearchTree(tree), balance: facts.map(f => Math.abs(f.bf)).sort() };
  }
  let checked = 0;
  for (let seed = 0; seed < 100; seed++) {
    const old = createExerciseSet(seed), snapshot = JSON.stringify(old);
    // Deliberately request the SAME seed: the retry must still change every tree.
    const fresh = createFreshExerciseSet(old, seed);
    const before = trees(old), after = trees(fresh);
    assert.equal(before.length, after.length);
    before.forEach((tree, index) => {
      assert.notDeepEqual(tree, after[index]);
      assert.deepEqual(properties(tree), properties(after[index]));
      checked++;
    });
    assert.equal(JSON.stringify(old), snapshot);
  }
  console.log(JSON.stringify({ retries: 100, changedTrees: checked, teachingPropertiesPreserved: true, passed: true }));
} finally {
  const target = path.resolve(dir), parent = path.resolve(os.tmpdir());
  if (target.startsWith(parent + path.sep)) fs.rmSync(target, { recursive: true, force: true });
}
