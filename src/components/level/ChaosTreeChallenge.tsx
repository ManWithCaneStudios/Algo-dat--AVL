"use client";

import { useEffect, useRef, useState } from "react";
import { findImbalance, isSearchTree, swapTreeValues, traceSearch, type TreeNode } from "@/lib/search-tree";
import { type BranchSide, type LeftRotation } from "@/lib/rotation";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { completeLevel, noteMistake, noteSwap } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import RotationScene from "./RotationScene";
import SearchTree from "./SearchTree";
import FreeroamChallenge from "./FreeroamChallenge";
import TaskCard from "./TaskCard";

type Phase = "rotate" | "search" | "swap" | "done";
type Snapshot = { tree: TreeNode; shelf?: TreeNode; slot?: { parent: number; side: BranchSide }; rotations: number; misplaced?: { parent: number; side: BranchSide; expected: number; expectedSide: BranchSide } };

const sideName = (side: BranchSide) => side === "left" ? "links" : "rechts";

const rotateSteps = (target: number) => [
  `Oh je, ein Notfall! Dieser Kratzbaum wackelt gefährlich. Irgendwo darin sitzt Katze ${target}, und die anderen Katzen wollen sie besuchen. Bevor wir sie suchen, muss der Baum wieder sicher stehen.`,
  "Prüfe zuerst die Balancefaktoren: Welche Katze ist aus dem Gleichgewicht, und zu welcher Seite neigt sich der Baum? Wähle dann die passende Rotation, so wie du es in den Leveln 7 bis 10 gelernt hast.",
  "Ziehe die passende Kindkatze schräg nach oben. Wartet danach ein Ast auf der Ablage, setze ihn an den richtigen freien Platz. Du hast bis zu zwei Rotationen, mit „Rückgängig“ kannst du neu ansetzen.",
  `Ist der Baum ausgeglichen, klicke auf „Suchen“. Dann machen sich die Katzen auf den Weg zu Katze ${target}.`,
];
const swapSteps = (target: number) => [
  "„Der Kratzbaum ist ausgeglichen. Aber die Katzen sitzen noch nicht in der richtigen Reihenfolge. Rotationen verändern die Verbindungen, können diese Reihenfolge jedoch nicht korrigieren.“",
  "Schau genau hin: Die Suche hat sich bei jeder Katze an die Regel gehalten, kleiner nach links, größer nach rechts. Weil aber Katzen nicht an ihrem Stammplatz sitzen, schickt die Regel sie in die falsche Richtung. Das kennst du schon aus Level 2.",
  "Neue Aufgabe: Stelle die Suchbaumordnung durch Tauschen wieder her. Ziehe eine Katze auf eine andere, um beide zu tauschen, oder klicke sie nacheinander an. Die Äste bleiben dabei stehen, deshalb bleibt der Baum ausgeglichen.",
  `Klicke danach auf „Suchen“. Gelöst ist die Aufgabe, wenn Katze ${target} gefunden wird und die Ordnung im ganzen Baum stimmt. Mit „Rückgängig“ nimmst du einen Tausch zurück.`,
];

export default function ChaosTreeChallenge() {
  const { chaosChallenge } = useTutorialExercises();
  const target = chaosChallenge.target;
  const [phase, setPhase] = useState<Phase>("rotate");
  const [state, setState] = useState<Snapshot>({ tree: chaosChallenge.tree, rotations: 0 });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [swapHistory, setSwapHistory] = useState<TreeNode[]>([]);
  const [selected, setSelected] = useState<number>();
  const [path, setPath] = useState<number[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(false);
  const [scene, setScene] = useState(0);
  const [nextLevel, setNextLevel] = useState(false);
  const [message, setMessage] = useState("Prüfe die Balancefaktoren und gleiche den Kratzbaum mit Rotationen aus.");
  const { showBalance } = useSettings();
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);

  function runSearch(tree: TreeNode, done: (found: boolean, path: number[]) => void) {
    const result = traceSearch(tree, target);
    let index = 0;
    window.clearInterval(timer.current);
    setPath([]); setSelected(undefined); setSearching(true); setError(false);
    setMessage("Die Suche startet bei der Wurzel …");
    timer.current = window.setInterval(() => {
      if (index < result.path.length) {
        const value = result.path[index];
        setPath(result.path.slice(0, ++index));
        setMessage(value === target ? `Katze ${target} erreicht!` : `${target} ist ${target < value ? "kleiner" : "größer"} als ${value}. Die Suche geht nach ${target < value ? "links" : "rechts"}.`);
      } else {
        window.clearInterval(timer.current);
        setSearching(false);
        done(result.found, result.path);
      }
    }, 650);
  }

  // Phase 1: balance the tree with rotations.
  function rotate(plan: LeftRotation) {
    if (state.rotations >= 2 || state.shelf) return;
    setHistory(previous => [...previous, state]);
    setSelected(plan.lifted); setError(false);
    setState({ ...state, tree: plan.tree, shelf: plan.shelf, slot: plan.shelf ? { parent: plan.pivot, side: plan.direction === "left" ? "right" : "left" } : undefined, rotations: state.rotations + 1 });
    setMessage(plan.shelf
      ? `Katze ${plan.lifted} ist aufgestiegen. Ihr bisheriger ${plan.direction === "left" ? "linker" : "rechter"} Ast ab Katze ${plan.shelf.value} wartet auf der Ablage. Setze ihn an einem freien Platz ein.`
      : "Die Rotation ist eingerastet. Prüfe die Balancefaktoren und klicke auf „Suchen“, wenn der Baum ausgeglichen ist.");
  }
  function attach(tree: TreeNode, parent: number, side: BranchSide) {
    if (!state.slot) return;
    setHistory(previous => [...previous, state]);
    setSelected(state.shelf?.value); setError(false);
    const wrong = parent !== state.slot.parent || side !== state.slot.side;
    setState({ tree, rotations: state.rotations, misplaced: wrong ? { parent, side, expected: state.slot.parent, expectedSide: state.slot.side } : state.misplaced });
    setMessage(`Der ganze Ast wurde ${sideName(side)} an Katze ${parent} eingesetzt. Prüfe die Balancefaktoren und klicke auf „Suchen“.`);
  }
  function checkBalance() {
    if (state.shelf) return;
    const fail = (text: string) => { noteMistake(11); setError(true); setMessage(text); };
    if (state.misplaced) {
      const m = state.misplaced;
      return fail(`Der Ast wurde ${sideName(m.side)} an Katze ${m.parent} eingesetzt. Bei einer Rotation gehört er ${sideName(m.expectedSide)} an den Drehpunkt, Katze ${m.expected}: Dort ist genau ein Platz frei geworden. Das gilt immer, egal welche Zahlen auf dem Ast stehen. Mit „Rückgängig“ kannst du ihn umsetzen.`);
    }
    const imbalance = findImbalance(state.tree);
    if (imbalance) {
      const bf = imbalance.rightHeight - imbalance.leftHeight;
      return fail(`Der Kratzbaum ist noch nicht sicher: Katze ${imbalance.value} hat BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${bf > 0 ? "+" : ""}${bf}. ${state.rotations === 0 ? "Gleiche ihn zuerst mit einer Rotation aus." : "Mache die Rotation mit „Rückgängig“ rückgängig und wähle den passenden Drehpunkt."}`);
    }
    setPhase("search"); setScene(value => value + 1);
    runSearch(state.tree, (found, searched) => {
      setError(true);
      setMessage(found
        ? `Katze ${target} wurde zwar gefunden, aber im Baum sitzen Katzen in der falschen Reihenfolge. Was ist da los?`
        : `Sackgasse bei Katze ${searched.at(-1)}: Der nächste Platz ist leer. Katze ${target} wurde nicht gefunden, obwohl sie im Kratzbaum sitzt! Was ist da los?`);
    });
  }

  // Phase 2: restore the search order by swapping cats.
  const tree = state.tree;
  const canSwap = phase === "swap" && !searching;
  function swap(first: number, second: number) {
    if (!canSwap || first === second) return;
    noteSwap(11);
    setSwapHistory(previous => [...previous, tree]);
    setState({ ...state, tree: swapTreeValues(tree, first, second) });
    setPath([]); setSelected(undefined); setError(false); setScene(value => value + 1);
    setMessage(`Katzen ${first} und ${second} getauscht. Klicke auf „Suchen“, um den neuen Weg zu prüfen.`);
  }
  function searchAfterSwap() {
    setScene(value => value + 1);
    runSearch(tree, (found, searched) => {
      if (found && isSearchTree(tree)) {
        completeLevel(11);
        setPhase("done");
        setMessage(`Geschafft! Katze ${target} wurde gefunden. Jetzt ist der Kratzbaum ausgeglichen und ein Suchbaum, also ein gültiger AVL-Baum. Level 11 ist abgeschlossen.`);
      } else {
        noteMistake(11);
        setError(true);
        setMessage(found
          ? `Katze ${target} gefunden! Aber an anderer Stelle ist die Suchbaumordnung noch verletzt. Prüfe den ganzen Baum und tausche weiter.`
          : `Sackgasse bei Katze ${searched.at(-1)}: Katze ${target} wurde noch nicht gefunden. Tausche weiter und suche erneut.`);
      }
    });
  }

  if (nextLevel) return <FreeroamChallenge />;
  const inSwap = phase === "swap" || phase === "done";
  const badges = Object.fromEntries(nodeFacts(tree).map(f => [f.node.value, `BF ${f.bf > 0 ? "+" : ""}${f.bf}`]));
  const balancedSearchFailed = phase === "search" && !searching;

  return <LevelScreen key={inSwap ? "swap" : "rotate"} level={11} title="Der Chaos-Kratzbaum" tutorialSteps={inSwap ? swapSteps(target) : rotateSteps(target)} wideWorkspace
    confirmLabel="Suchen" confirmDisabled={searching || phase === "done" || phase === "search" || (phase === "rotate" && !!state.shelf)}
    onConfirm={() => phase === "rotate" ? checkBalance() : phase === "swap" ? searchAfterSwap() : undefined}
    undoDisabled={searching || (phase === "rotate" ? !history.length : phase === "swap" ? !swapHistory.length : true)}
    onUndo={() => {
      if (phase === "rotate" && history.length) {
        setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1));
        setSelected(undefined); setError(false); setMessage("Letzten Schritt rückgängig gemacht. Du kannst erneut ziehen.");
      } else if (phase === "swap" && swapHistory.length) {
        setState({ ...state, tree: swapHistory[swapHistory.length - 1] }); setSwapHistory(previous => previous.slice(0, -1));
        setPath([]); setSelected(undefined); setError(false); setScene(value => value + 1);
        setMessage("Letzten Tausch rückgängig gemacht. Prüfe den Baum mit „Suchen“.");
      }
    }}
    devBackHref="/tutorial?part=10.3" onDevSkip={() => { window.clearInterval(timer.current); setSearching(false); setPath([]); if (phase === "rotate" || phase === "search") setPhase("swap"); else setNextLevel(true); }}
    task={<TaskCard level={11} part={inSwap ? 1 : 0}
      todo={phase === "rotate" ? (error ? "Mache den Schritt mit „Rückgängig“ rückgängig und versuche es neu."
        : state.shelf ? <>Ziehe den Ast ab Katze <strong>{state.shelf.value}</strong> von der Ablage an den richtigen freien Platz.</>
          : state.rotations === 0 ? "Finde die unausgeglichene Katze und gleiche den Baum mit einer Rotation aus."
            : "Ist der Baum jetzt ausgeglichen? Dann klicke auf „Suchen“.")
        : phase === "search" ? (searching ? <>Beobachte die Suche nach Katze <strong>{target}</strong>.</> : "Die Suche ist gescheitert. Klicke auf „Was ist da los?“.")
          : phase === "swap" ? <>Tausche die Katzen, die falsch sitzen, und finde Katze <strong>{target}</strong> mit „Suchen“.</>
            : "Geschafft! Ausgeglichen und richtig sortiert. Weiter zu Level 12."}
      rule={inSwap ? "Tauschen verändert keine Äste: Die Balance bleibt erhalten, nur die Reihenfolge wird repariert." : "Gleiche Vorzeichen: eine Rotation. Ein Knick braucht eine Doppelrotation."}
      tips={inSwap ? ["Statt zu ziehen kannst du zwei Katzen auch nacheinander anklicken.", "Für die Challenge zählt jeder Tausch, auch ein zurückgenommener."]
        : ["Bis zu zwei Rotationen sind möglich.", showBalance ? "BF = Höhe rechts − Höhe links, die Werte werden automatisch berechnet." : "Die BF-Anzeige ist in den Einstellungen aus: Rechne selbst."]} />}
  >
    <div className="challenge-workspace">
      <div className="text-center" aria-live="polite">
        <p className="text-lg font-extrabold">{phase === "rotate" ? "Der Kratzbaum wackelt" : `Finde Katze ${target}`}</p>
        <p className="mt-1 text-sm">{phase === "rotate" ? (state.shelf ? "Ast auf der Ablage wieder einsetzen" : "Balance prüfen und ausgleichen") : `Markierter Weg: ${path.length ? path.join(" → ") : "noch nicht gestartet"}`}</p>
      </div>
      <div className="challenge-tree">
        {phase === "rotate"
          ? <RotationScene direction="both" key={history.length} tree={state.tree} shelf={state.shelf} selectedValue={selected} locked={false} rotationDisabled={state.rotations >= 2} onRotate={rotate} onAttach={attach} onMessage={setMessage} />
          : <SearchTree key={scene} tree={tree} pathValues={path} nodeBadges={showBalance ? badges : undefined}
            selectedValues={selected !== undefined ? [selected] : path.length ? [path[path.length - 1]] : []}
            interactionDisabled={!canSwap}
            onSwapNodes={canSwap ? swap : undefined}
            onSelectNode={value => {
              if (!canSwap) return;
              if (selected === value) setSelected(undefined);
              else if (selected !== undefined) swap(selected, value);
              else { setSelected(value); setMessage(`Katze ${value} ausgewählt. Wähle ihre Tauschpartnerin oder ziehe sie auf eine andere Katze.`); }
            }} />}
      </div>
      <div className={`rounded-2xl border px-4 py-3 text-center text-sm ${error ? "border-amber-700/30 bg-[#fff0d6]" : phase === "done" ? "border-[#b5c646] bg-[#f1f5d8]" : "border-line bg-cream-light"}`} role="status" aria-atomic="true">
        <p>{message}</p>
        {balancedSearchFailed && <button type="button" onClick={() => { setPath([]); setError(false); setScene(value => value + 1); setPhase("swap"); setMessage("Stelle die Suchbaumordnung durch Tauschen wieder her und klicke dann auf „Suchen“."); }}
          className="mt-2 rounded-xl bg-forest px-4 py-2 font-bold text-cream-light hover:bg-forest-dark">Was ist da los?</button>}
        {phase === "done" && <button type="button" onClick={() => setNextLevel(true)} className="mt-2 rounded-xl bg-forest px-4 py-2 font-bold text-cream-light hover:bg-forest-dark">Weiter zu Level 12</button>}
      </div>
    </div>
  </LevelScreen>;
}
