/* eslint-disable @typescript-eslint/no-require-imports -- This CommonJS Node runner loads freshly transpiled CommonJS test modules. */
/* Execute the displayed pointer assignments and compare with gameplay models. */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const ts = require("typescript");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "avl-pseudocode-"));
try {
  for (const name of ["search-tree", "rotation", "tree-edit", "freeroam", "tutorial-exercises", "pseudocode-steps"]) {
    fs.writeFileSync(path.join(dir, name + ".js"), ts.transpileModule(fs.readFileSync(path.join(__dirname, "../src/lib", name + ".ts"), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText);
  }
  const steps = require(path.join(dir, "pseudocode-steps.js"));
  const rotations = require(path.join(dir, "rotation.js"));
  const edit = require(path.join(dir, "tree-edit.js"));
  const free = require(path.join(dir, "freeroam.js"));
  const exercises = require(path.join(dir, "tutorial-exercises.js"));
  const walk = n => n ? [n, ...walk(n.left), ...walk(n.right)] : [];
  const clean = n => n ? { value: n.value, left: clean(n.left), right: clean(n.right) } : null;
  let rotationCount = 0, changeCount = 0, searchCount = 0;
  function runRotation(tree, plan) {
    let root = structuredClone(tree), vars = {}, shelf;
    const map = new Map(walk(root).map(n => [n.value, n]));
    for (const line of steps.rotationLines(plan, tree)) {
      let m;
      if ((m = line.match(/^(\w+) ← Knoten\((\d+)\)$/))) vars[m[1]] = map.get(Number(m[2]));
      else if ((m = line.match(/^(\w+) ← (\w+)\.(links|rechts)$/))) vars[m[1]] = vars[m[2]][m[3] === "links" ? "left" : "right"];
      else if (line === "Ablage.hinzufügen(innen)") shelf = vars.innen;
      else if ((m = line.match(/^(\w+)\.(links|rechts) ← (\w+)$/))) vars[m[1]][m[2] === "links" ? "left" : "right"] = m[3] === "LEER" ? undefined : vars[m[3]];
      else if (line === "Wurzel ← kind") root = vars.kind;
    }
    assert.deepEqual(clean(root), clean(plan.tree));
    assert.deepEqual(clean(shelf), clean(plan.shelf));
    assert.equal(walk(root).length + walk(shelf).length, walk(tree).length);
    rotationCount++;
  }
  function runChange(before, after) {
    let root = structuredClone(before);
    const map = new Map(walk(root).map(n => [n.value, n]));
    for (const line of steps.changedLinkLines(before, after)) {
      let m;
      if ((m = line.match(/^k(\d+) ← Knoten\((\d+)\)$/))) { assert.equal(m[1], m[2]); if (!map.has(+m[1])) map.set(+m[1], {value:+m[1]}); }
      else if ((m = line.match(/^Wurzel ← (LEER|k\d+)$/))) root = m[1] === "LEER" ? undefined : map.get(+m[1].slice(1));
      else if ((m = line.match(/^k(\d+)\.(links|rechts) ← (LEER|k\d+)$/))) map.get(+m[1])[m[2] === "links" ? "left" : "right"] = m[3] === "LEER" ? undefined : map.get(+m[3].slice(1));
    }
    assert.deepEqual(clean(root), clean(after)); changeCount++;
  }
  for (let seed = 1; seed <= 100; seed++) {
    const e = exercises.createExerciseSet(seed);
    for (const tree of [...e.rotationRounds, ...e.rightRotationRounds, ...e.leftRightRotationRounds, ...e.rightLeftRotationRounds, e.chaosChallenge.tree]) {
      for (const node of walk(tree)) {
        for (const lift of [rotations.liftRightChild, rotations.liftLeftChild]) { const plan = lift(tree, node.value); if (plan) { runRotation(tree, plan); runChange(tree, plan.tree); } }
      }
    }
    for (const {tree, value} of e.deleteRounds.flat()) {
      const target = edit.findNode(tree, value);
      runChange(tree, target.left && target.right ? edit.replaceWithSuccessor(tree,value).tree : edit.replaceNode(tree,value,target.left ?? target.right));
      // Check the exact fill operation for ALL selectable replacements, not just the right answer.
      for (const chosen of walk(tree).filter(n=>n.value!==value)) {
        const without = chosen.left && chosen.right ? edit.replaceWithSuccessor(tree,chosen.value).tree : edit.replaceNode(tree,chosen.value,chosen.left ?? chosen.right);
        const gap = edit.findNode(without,value);
        if (gap) runChange(tree,edit.replaceNode(without,value,{...gap,value:chosen.value}));
      }
    }
    for (const {tree, value} of e.insertRounds.flat()) runChange(tree,edit.insertValue(tree,value));
    for (const {tree, target} of e.pathChallenges) for (const node of walk(tree)) {
      const lines = steps.manualVisitLines(node,target,true,tree.value);
      assert(lines.includes(`Ziel = gewählt.wert → ${node.value===target?"wahr":"falsch"}`));
      assert(!lines.some(s=>s.startsWith("gib "))); // manual input must remain editable
      assert(lines.includes("Pfad.anhängen(gewählt.wert)"));
      assert(!lines.some(s=>s.includes("nächsterNachRegel"))); // never reveal a future manual choice
      assert.deepEqual(lines.filter(s=>s.includes("Knoten(")), [`Suchstart ← Knoten(${tree.value})`, `gewählt ← Knoten(${node.value})`]);
      if (node.value!==target) assert(lines.includes(`Ziel < gewählt.wert → ${target<node.value?"wahr":"falsch"}`));
      const auto = steps.automaticVisitLines(node.value,target);
      assert.equal(auto.includes("gib aktuell als gefunden zurück"),node.value===target);
      searchCount++;
    }
    const state=free.generateFreeroam(seed);
    for(const node of walk(state.tree))runChange(state.tree,free.removeCat(state,node.value).state.tree);
  }
  console.log(JSON.stringify({rotations:rotationCount,structuralChanges:changeCount,searchComparisons:searchCount,passed:true}));
} finally {
  const tempRoot=path.resolve(os.tmpdir())+path.sep;
  if(!path.resolve(dir).startsWith(tempRoot))throw new Error("Temporary path escaped its root");
  fs.rmSync(dir,{recursive:true,force:true});
}
