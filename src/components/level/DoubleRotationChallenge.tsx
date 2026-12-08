"use client";

import { useState } from "react";
import { explainTree, findImbalance, isSearchTree, type TreeNode } from "@/lib/search-tree";
import { type BranchSide, type LeftRotation, type RotationDirection } from "@/lib/rotation";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { completeLevel, noteMistake } from "@/lib/progress";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import RotationScene from "./RotationScene";
import ChaosTreeChallenge from "./ChaosTreeChallenge";
import TaskCard from "./TaskCard";

export type DoubleRotationKind = "left-right" | "right-left";
type Step = { direction: RotationDirection; pivot: number; lifted: number };
type Placement = { expected: number; expectedSide: BranchSide; actual: number; side: BranchSide };
type Snapshot = { tree: TreeNode; shelf?: TreeNode; slot?: { parent: number; side: BranchSide }; rotations: Step[]; placements: Placement[] };
/** Unbalanced root (top), its heavy child leaning the other way (child) and the grandchild inside the knick. */
type Knick = { top: number; child: number; grandchild: number };

const word = (direction: RotationDirection) => direction === "left" ? "links" : "rechts";
const rotationName = (direction: RotationDirection) => direction === "left" ? "Linksrotation" : "Rechtsrotation";

function kindInfo(kind: DoubleRotationKind) {
  return kind === "left-right"
    ? { level: 9, title: "Links-Rechts-Rotation", first: "left" as const, second: "right" as const, lean: "links", other: "rechts", childAdj: "linke", childAdjN: "linkes", branch: "linken", topBF: "−2", childBF: "+1", back: "/tutorial?part=8.3" }
    : { level: 10, title: "Rechts-Links-Rotation", first: "right" as const, second: "left" as const, lean: "rechts", other: "links", childAdj: "rechte", childAdjN: "rechtes", branch: "rechten", topBF: "+2", childBF: "−1", back: "/tutorial?part=9.3" };
}
type Info = ReturnType<typeof kindInfo>;

function knickOf(tree: TreeNode, kind: DoubleRotationKind): Knick {
  const child = kind === "left-right" ? tree.left! : tree.right!;
  return { top: tree.value, child: child.value, grandchild: (kind === "left-right" ? child.right! : child.left!).value };
}
const isStraightening = (step: Step | undefined, k: Knick, info: Info) => step?.direction === info.first && step.pivot === k.child && step.lifted === k.grandchild;
const isSingleRotation = (step: Step | undefined, k: Knick, info: Info) => step?.direction === info.second && step.pivot === k.top && step.lifted === k.child;
const sideName = (side: BranchSide) => side === "left" ? "links" : "rechts";

function tutorialSteps(kind: DoubleRotationKind, round: number, k: Knick) {
  const info = kindInfo(kind);
  const show = (value: number) => round === 0 ? ` ${value}` : "";
  const first = round === 0
    ? kind === "left-right"
      ? `Super, Links- und Rechtsrotation sitzen! Doch dieser Kratzbaum ist kniffliger: Er neigt sich nach links, Katze ${k.top} hat BF −2. Ihr linkes Kind, Katze ${k.child}, lehnt sich aber nach rechts (BF +1). Der Ast hat einen Knick.`
      : `Klasse, die Links-Rechts-Rotation hast du drauf! Jetzt kommt ihr Spiegelbild: Dieser Kratzbaum neigt sich nach rechts, Katze ${k.top} hat BF +2. Ihr rechtes Kind, Katze ${k.child}, lehnt sich aber nach links (BF −1). Wieder hat der Ast einen Knick, diesmal auf der rechten Seite.`
    : round === 1
      ? `Jetzt bist du dran. Auch dieser Kratzbaum hat einen Knick im ${info.branch} Ast. Führe die ${info.title} selbst durch. Diesmal wartet nach einem Schritt ein Ast auf der Ablage.`
      : "Der letzte Kratzbaum in diesem Level: Die Katze im Knick hat zwei Äste. Bei jedem der beiden Schritte landet einer davon auf der Ablage und braucht einen neuen Platz.";
  return [
    first,
    `Achte auf die Vorzeichen: Neigt sich der Baum nach ${info.lean} (BF ${info.topBF}), sein ${info.childAdjN} Kind aber nach ${info.other} (BF ${info.childBF}), reicht eine einfache ${rotationName(info.second)} nicht. Sie schiebt den Knick nur auf die andere Seite, und der Baum kippt nach ${info.other}. Bei gleichen Vorzeichen wie in Level 7 und 8 genügt eine Drehung.`,
    `Die Lösung ist die ${info.title}, ihr Name verrät die Reihenfolge. Schritt 1: Ziehe die Enkelkatze${show(k.grandchild)} nach ${word(info.first)} oben. Das ${info.childAdj} Kind${show(k.child)} ist der Drehpunkt und rückt nach ${word(info.first)} unten. Damit ist der Knick begradigt.`,
    `Schritt 2: Ziehe dieselbe Katze nach ${word(info.second)} oben. Die oberste Katze${show(k.top)} ist jetzt der Drehpunkt und rückt nach ${word(info.second)} unten. Danach sitzt die frühere Enkelkatze ganz oben, und der Kratzbaum steht wieder gerade.`,
    "Hat die aufsteigende Katze einen Ast, wartet er wie in den letzten Leveln auf der Ablage. Ziehe ihn als Ganzes an einen freien Platz. Pro Baum sind zwei Rotationen erlaubt; mit „Rückgängig“ setzt du einen Schritt zurück. „Bestätigen“ prüft am Ende alles. Mit der Tastatur: Kindkatze fokussieren und Pfeil links, Pfeil rechts oder Enter drücken.",
  ];
}

function progressMessage(rotations: Step[], k: Knick, info: Info): string {
  const [first, second] = rotations;
  if (second) return "Die zweite Rotation ist eingerastet. Prüfe die Balancefaktoren und bestätige.";
  if (isStraightening(first, k, info)) return `Der Knick ist begradigt! Katze ${k.grandchild}, ${k.child} und ${k.top} liegen jetzt auf einer Linie nach ${info.lean}. Jetzt fehlt noch Schritt 2: Ziehe Katze ${k.grandchild} nach ${word(info.second)} oben, Katze ${k.top} ist der Drehpunkt.`;
  if (isSingleRotation(first, k, info)) return `Schau auf die Balancefaktoren: Katze ${k.child} steht jetzt oben, aber der Baum kippt nun nach ${info.other}. Eine einfache ${rotationName(info.second)} schiebt den Knick nur auf die andere Seite. Mit „Rückgängig“ kannst du neu ansetzen und zuerst den Knick begradigen.`;
  return "Die Rotation ist eingerastet. Prüfe die Balancefaktoren. Du hast noch eine Rotation, mit „Rückgängig“ kannst du neu ansetzen.";
}

export default function DoubleRotationChallenge({ kind, initialRound = 0 }: { kind: DoubleRotationKind; initialRound?: number }) {
  const exercises = useTutorialExercises();
  const rounds = kind === "left-right" ? exercises.leftRightRotationRounds : exercises.rightLeftRotationRounds;
  const [round, setRound] = useState(initialRound);
  const [nextLevel, setNextLevel] = useState(false);
  function next() {
    if (round < rounds.length - 1) setRound(value => value + 1);
    else { completeLevel(kind === "left-right" ? 9 : 10); setNextLevel(true); }
  }
  if (nextLevel) return kind === "left-right" ? <DoubleRotationChallenge kind="right-left" /> : <ChaosTreeChallenge />;
  return <DoubleRotationRound key={round} kind={kind} initialTree={rounds[round]} round={round} onNext={next} onPrevious={() => setRound(value => value - 1)} />;
}

function DoubleRotationRound({ kind, initialTree, round, onNext, onPrevious }: { kind: DoubleRotationKind; initialTree: TreeNode; round: number; onNext: () => void; onPrevious: () => void }) {
  const info = kindInfo(kind);
  const k = knickOf(initialTree, kind);
  const [state, setState] = useState<Snapshot>({ tree: initialTree, rotations: [], placements: [] });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [selected, setSelected] = useState<number>();
  const [result, setResult] = useState<"editing" | "error">("editing");
  const [message, setMessage] = useState(round === 0
    ? `Schritt 1: Ziehe Katze ${k.grandchild} nach ${word(info.first)} oben. Katze ${k.child} ist ihr Drehpunkt.`
    : "Untersuche die Balancefaktoren: Wo sitzt der Knick? Beginne dann mit Schritt 1.");

  function remember() { setHistory(previous => [...previous, state]); }
  function rotate(plan: LeftRotation) {
    if (state.rotations.length >= 2 || state.shelf) return;
    remember();
    const rotations = [...state.rotations, { direction: plan.direction, pivot: plan.pivot, lifted: plan.lifted }];
    setSelected(plan.lifted);
    setState({ ...state, tree: plan.tree, shelf: plan.shelf, slot: plan.shelf ? { parent: plan.pivot, side: plan.direction === "left" ? "right" : "left" } : undefined, rotations });
    setResult("editing");
    setMessage(plan.shelf
      ? `Katze ${plan.lifted} ist aufgestiegen. Ihr bisheriger ${plan.direction === "left" ? "linker" : "rechter"} Ast ab Katze ${plan.shelf.value} wartet auf der Ablage. Setze ihn an einem freien Platz ein.`
      : progressMessage(rotations, k, info));
  }
  function attach(tree: TreeNode, parent: number, side: BranchSide) {
    if (!state.slot) return;
    remember();
    setSelected(state.shelf?.value);
    setState({ tree, rotations: state.rotations, placements: [...state.placements, { expected: state.slot.parent, expectedSide: state.slot.side, actual: parent, side }] });
    setResult("editing");
    setMessage(`Der ganze Ast wurde ${sideName(side)} an Katze ${parent} eingesetzt. ${progressMessage(state.rotations, k, info)}`);
  }
  function fail(text: string) { noteMistake(info.level); setResult("error"); setMessage(text); }
  function confirm() {
    if (state.shelf || state.rotations.length === 0) return;
    const misplaced = state.placements.find(p => p.actual !== p.expected || p.side !== p.expectedSide);
    if (misplaced) return fail(`Der Ast wurde ${sideName(misplaced.side)} an Katze ${misplaced.actual} eingesetzt. Er gehört ${sideName(misplaced.expectedSide)} an Katze ${misplaced.expected}, den Drehpunkt dieser Rotation: Dort ist durch die Drehung genau ein Platz frei geworden. ${explainTree(state.tree) ?? "Auch wenn Zahlen an mehreren Stellen passen, müssen die Verbindungen der Rotation erhalten bleiben."} Mit „Rückgängig“ kannst du die Platzierung korrigieren.`);
    if (nodeFacts(state.tree).length !== nodeFacts(initialTree).length || !isSearchTree(state.tree))
      return fail(`Die Suchbaumordnung stimmt noch nicht oder ein Ast fehlt. ${explainTree(state.tree) ?? ""} Prüfe die Verbindungen und nutze gegebenenfalls „Rückgängig“.`);
    const imbalance = findImbalance(state.tree);
    if (imbalance) {
      const bf = `BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${imbalance.rightHeight - imbalance.leftHeight}`;
      const [first] = state.rotations;
      if (isSingleRotation(first, k, info)) return fail(`Katze ${imbalance.value} ist noch unausgeglichen: ${bf}. Eine einfache ${rotationName(info.second)} reicht bei einem Knick nicht, der Baum kippt danach nur zur anderen Seite. Mache die Rotationen rückgängig und begradige zuerst den Knick: ${rotationName(info.first)} an Katze ${k.child}.`);
      if (isStraightening(first, k, info) && state.rotations.length === 1) return fail(`Der Knick ist begradigt, aber Katze ${k.top} ist noch unausgeglichen: ${bf}. Führe jetzt noch Schritt 2 aus: Ziehe Katze ${k.grandchild} nach ${word(info.second)} oben.`);
      return fail(`Katze ${imbalance.value} ist noch unausgeglichen: ${bf}. Mache die Rotationen rückgängig. Bei der ${info.title} drehst du zuerst ${word(info.first)} an Katze ${k.child}, dann ${word(info.second)} an Katze ${k.top}.`);
    }
    onNext();
  }

  const straightened = isStraightening(state.rotations[0], k, info);
  const status = state.shelf ? "Ast auf der Ablage wieder einsetzen"
    : state.rotations.length === 0 ? `Knick im ${info.branch} Ast begradigen`
      : straightened && state.rotations.length === 1 ? `Jetzt nach ${word(info.second)} drehen` : "Balancefaktoren prüfen und bestätigen";
  const stepDone = (index: number) => index === 0 ? straightened : straightened && state.rotations[1]?.direction === info.second && state.rotations[1].pivot === k.top;
  const show = (value: number) => round === 0 ? ` ${value}` : "";

  return <LevelScreen level={info.level} title={info.title} tutorialSteps={tutorialSteps(kind, round, k)} showTutorialInitially={round === 0} wideWorkspace
    devBackHref={info.back} onDevBack={round > 0 ? onPrevious : undefined} onDevSkip={onNext} onConfirm={confirm}
    confirmDisabled={!!state.shelf || state.rotations.length === 0}
    undoDisabled={!history.length} onUndo={() => {
      if (!history.length) return;
      setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1)); setResult("editing");
      setSelected(undefined);
      setMessage("Letzten Schritt rückgängig gemacht. Du kannst erneut ziehen.");
    }}
    task={<TaskCard level={info.level} part={round} progress={{ current: round + 1, total: 3 }}
      todo={result === "error" ? "Mache die Schritte mit „Rückgängig“ rückgängig und versuche es neu."
        : state.shelf ? <>Ziehe den Ast ab Katze <strong>{state.shelf.value}</strong> von der Ablage an den richtigen freien Platz.</>
          : state.rotations.length === 0 ? <>Schritt 1: Ziehe die Enkelkatze{show(k.grandchild)} nach {word(info.first)} oben.</>
            : straightened && state.rotations.length === 1 ? <>Schritt 2: Ziehe dieselbe Katze nach {word(info.second)} oben.</>
              : "Prüfe die Balancefaktoren und klicke auf „Bestätigen“."}
      rule={<>Unterschiedliche Vorzeichen ({info.topBF} und {info.childBF}) zeigen einen Knick: Erst {word(info.first)}, dann {word(info.second)} drehen.</>}
      tips={[
        "Zwei Rotationen pro Baum. Der Name der Rotation verrät die Reihenfolge.",
        "Tastatur: Kindkatze fokussieren, dann ← / → oder Enter. Ast: mit Tab einen freien Platz wählen, Enter.",
      ]}>
      <ol className="space-y-1 text-[0.9em]">
        {[0, 1].map(index => <li key={index} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${stepDone(index) ? "bg-[#dfe8d0]" : "bg-cream-light"}`}>
          <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[0.75em] font-bold ${stepDone(index) ? "bg-forest text-cream-light" : "border-2 border-forest/40 text-forest"}`}>{stepDone(index) ? "✓" : index + 1}</span>
          <span>{index === 0
            ? <><strong>{rotationName(info.first)}</strong> · Drehpunkt: {info.childAdj} Kind{show(k.child)}</>
            : <><strong>{rotationName(info.second)}</strong> · Drehpunkt: oberste Katze{show(k.top)}</>}</span>
        </li>)}
      </ol>
    </TaskCard>}
  >
    <div className="challenge-workspace">
      <div className="text-center"><p className="text-lg font-extrabold">Baum {round + 1} von 3 · Erst {word(info.first)}, dann {word(info.second)} drehen</p><p className="mt-1 text-sm">{status}</p></div>
      <div className="challenge-tree"><RotationScene direction="both" key={history.length} tree={state.tree} shelf={state.shelf} selectedValue={selected} locked={false} rotationDisabled={state.rotations.length >= 2} onRotate={rotate} onAttach={attach} onMessage={setMessage} /></div>
      <div className={`rounded-2xl border px-4 py-3 text-center text-sm ${result === "error" ? "border-amber-700/30 bg-[#fff0d6]" : "border-line bg-cream-light"}`} role="status">
        <p>{message}</p>
      </div>
    </div>
  </LevelScreen>;
}
