"use client";

import { codeRotation, codeAttach } from "@/lib/pseudocode";

import { useId, useState } from "react";
import { explainTree, findImbalance, isSearchTree, signed, type TreeNode } from "@/lib/search-tree";
import { type BranchSide, type LeftRotation, type RotationDirection } from "@/lib/rotation";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { checkPart, completeLevel } from "@/lib/progress";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import RotationScene from "./RotationScene";
import ChaosTreeChallenge from "./ChaosTreeChallenge";
import TaskCard from "./TaskCard";
import { CardMessage, ShelfPanel, TreeProgress } from "./ControlCard";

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

export default function DoubleRotationChallenge({ kind, initialRound = 0 }: { kind: DoubleRotationKind; initialRound?: number }) {
  const exercises = useTutorialExercises();
  const rounds = kind === "left-right" ? exercises.leftRightRotationRounds : exercises.rightLeftRotationRounds;
  const [round, setRound] = useState(initialRound);
  const [nextLevel, setNextLevel] = useState(false);
  const [finished, setFinished] = useState(false);
  // The last tree stays behind the "geschafft" dialog; its "Weiter" opens the next level.
  function next() {
    if (round < rounds.length - 1) setRound(value => value + 1);
    else { if (completeLevel(kind === "left-right" ? 9 : 10)) setFinished(true); }
  }
  if (nextLevel) return kind === "left-right" ? <DoubleRotationChallenge kind="right-left" /> : <ChaosTreeChallenge />;
  return <DoubleRotationRound key={round} kind={kind} initialTree={rounds[round]} round={round} onNext={next} onPrevious={() => setRound(value => value - 1)}
    onLevelContinue={finished ? () => setNextLevel(true) : undefined} />;
}

function DoubleRotationRound({ kind, initialTree, round, onNext, onPrevious, onLevelContinue }: { kind: DoubleRotationKind; initialTree: TreeNode; round: number; onNext: () => void; onPrevious: () => void; onLevelContinue?: () => void }) {
  const info = kindInfo(kind);
  const k = knickOf(initialTree, kind);
  const decorationKey = useId();
  const [state, setState] = useState<Snapshot>({ tree: initialTree, rotations: [], placements: [] });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [busy, setBusy] = useState(false);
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
    codeRotation(info.level, { ...plan, direction: plan.direction }, state.tree);
    setSelected(plan.lifted);
    setState({ ...state, tree: plan.tree, shelf: plan.shelf, slot: plan.shelf ? { parent: plan.pivot, side: plan.direction === "left" ? "right" : "left" } : undefined, rotations });
    setResult("editing");
    setMessage(plan.shelf
      ? `Katze ${plan.lifted} ist aufgestiegen. Ihr bisheriger ${plan.direction === "left" ? "linker" : "rechter"} Ast ab Katze ${plan.shelf.value} wartet auf der Ablage. Setze ihn an einem freien Platz ein.`
      : "Rotation ausgeführt. Du kannst einen weiteren Schritt ausführen oder den Versuch bestätigen.");
  }
  function attach(tree: TreeNode, parent: number, side: BranchSide) {
    if (!state.slot) return;
    remember();
    codeAttach(info.level, state.shelf?.value, parent, side);
    setSelected(state.shelf?.value);
    setState({ tree, rotations: state.rotations, placements: [...state.placements, { expected: state.slot.parent, expectedSide: state.slot.side, actual: parent, side }] });
    setResult("editing");
    // After the first of two rotations the job is not done yet: point to step 2 instead of the check.
    setMessage(`Der ganze Ast wurde ${sideName(side)} an Katze ${parent} eingesetzt. ${state.rotations.length < 2 ? "Weiter mit dem nächsten Schritt." : "Mit „Bestätigen“ prüfst du deinen Versuch."}`);
  }
  function fail(text: string) { checkPart(info.level,`rotation-${round}`,[{tree:state.tree,title:`Baum ${round+1}`,why:text,shelf:state.shelf,showBalance:true}]); setResult("error"); setMessage(text); }
  function confirm() {
    if (state.shelf || state.rotations.length === 0) return fail(state.shelf ? `Der Ast ab Katze ${state.shelf.value} wurde noch nicht eingesetzt.` : "Es wurde keine Rotation ausgeführt.");
    const misplaced = state.placements.find(p => p.actual !== p.expected || p.side !== p.expectedSide);
    if (misplaced) return fail(`Der Ast wurde ${sideName(misplaced.side)} an Katze ${misplaced.actual} eingesetzt. Er gehört ${sideName(misplaced.expectedSide)} an Katze ${misplaced.expected}, den Drehpunkt dieser Rotation: Dort ist durch die Drehung genau ein Platz frei geworden. ${explainTree(state.tree) ?? "Auch wenn Zahlen an mehreren Stellen passen, müssen die Verbindungen der Rotation erhalten bleiben."} Mit „Rückgängig“ kannst du die Platzierung korrigieren.`);
    if (nodeFacts(state.tree).length !== nodeFacts(initialTree).length || !isSearchTree(state.tree))
      return fail(`Die Suchbaumordnung stimmt noch nicht oder ein Ast fehlt. ${explainTree(state.tree) ?? ""} Prüfe die Verbindungen und nutze gegebenenfalls „Rückgängig“.`);
    const imbalance = findImbalance(state.tree);
    if (imbalance) {
      const bf = `BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${signed(imbalance.rightHeight - imbalance.leftHeight)}`;
      const [first] = state.rotations;
      if (isSingleRotation(first, k, info)) return fail(`Katze ${imbalance.value} ist noch unausgeglichen: ${bf}. Eine einfache ${rotationName(info.second)} reicht bei einem Knick nicht, der Baum kippt danach nur zur anderen Seite. Mache die Rotationen rückgängig und begradige zuerst den Knick: ${rotationName(info.first)} an Katze ${k.child}.`);
      if (isStraightening(first, k, info) && state.rotations.length === 1) return fail(`Der Knick ist begradigt, aber Katze ${k.top} ist noch unausgeglichen: ${bf}. Führe jetzt noch Schritt 2 aus: Ziehe Katze ${k.grandchild} nach ${word(info.second)} oben.`);
      return fail(`Katze ${imbalance.value} ist noch unausgeglichen: ${bf}. Mache die Rotationen rückgängig. Bei der ${info.title} drehst du zuerst ${word(info.first)} an Katze ${k.child}, dann ${word(info.second)} an Katze ${k.top}.`);
    }
    if (checkPart(info.level,`rotation-${round}`,[])) onNext();
  }

  const straightened = isStraightening(state.rotations[0], k, info);
  const status = state.shelf ? "Ast auf der Ablage wieder einsetzen"
    : state.rotations.length === 0 ? `Knick im ${info.branch} Ast begradigen`
      : straightened && state.rotations.length === 1 ? `Jetzt nach ${word(info.second)} drehen` : "Balancefaktoren prüfen und bestätigen";
  const stepDone = (index: number) => state.rotations.length > index;
  const show = (value: number) => round === 0 ? ` ${value}` : "";

  return <LevelScreen onLevelContinue={onLevelContinue} pseudocodeEnabled level={info.level} title={info.title} tutorialAudioId={`${info.level}.${round + 1}` as import("@/lib/tutorial-audio").TutorialAudioId} tutorialSteps={tutorialSteps(kind, round, k)} showTutorialInitially={round === 0} wideWorkspace
    devBackHref={info.back} onDevBack={round > 0 ? onPrevious : undefined} onDevSkip={onNext} onConfirm={confirm}
    confirmDisabled={busy}
    undoDisabled={!history.length} onUndo={() => {
      if (!history.length) return;
      setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1)); setResult("editing");
      setSelected(undefined);
      setMessage("Letzten Schritt rückgängig gemacht. Du kannst erneut ziehen.");
    }}
    task={<TaskCard usesBalance level={info.level} part={round}
      todo={result === "error" && history.length ? "Mache die Schritte mit „Rückgängig“ rückgängig und versuche es neu."
        : state.shelf ? <>Ziehe den Ast ab Katze <strong>{state.shelf.value}</strong> von der Ablage an den richtigen freien Platz.</>
          : state.rotations.length === 0 ? <>Schritt 1: Ziehe die Enkelkatze{show(k.grandchild)} nach {word(info.first)} oben.</>
            : straightened && state.rotations.length === 1 ? <>Schritt 2: Ziehe dieselbe Katze nach {word(info.second)} oben.</>
              : "Prüfe die Balancefaktoren und klicke auf „Bestätigen“."}
      rule={<>Unterschiedliche Vorzeichen ({info.topBF} und {info.childBF}) zeigen einen Knick: Erst {word(info.first)}, dann {word(info.second)} drehen.</>} />}
    controls={<>
      <TreeProgress current={round + 1} total={3} />
      <ol className="w-full space-y-1 text-left text-[0.9em]" aria-label={status}>
        {[0, 1].map(index => <li key={index} className={`flex items-center gap-2 rounded-[max(10px,calc(14*var(--u)))] px-2 py-1 ${stepDone(index) ? "bg-[#dfe8d0]" : "bg-[#f0e6dc]"}`}>
          <span aria-hidden="true" className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[0.75em] font-bold ${stepDone(index) ? "bg-forest text-cream-light" : "border-2 border-forest/40 text-forest"}`}>{index + 1}</span>
          <span>{index === 0
            ? <><strong>{rotationName(info.first)}</strong> · Drehpunkt: {info.childAdjN} Kind{show(k.child)}</>
            : <><strong>{rotationName(info.second)}</strong> · Drehpunkt: oberste Katze{show(k.top)}</>}</span>
        </li>)}
      </ol>
      <CardMessage tone={result === "error" ? "error" : "info"}>{message}</CardMessage>
    </>}
    side={<ShelfPanel empty={!state.shelf} />}
  >
    <div className="challenge-workspace">
      <div className="challenge-tree"><RotationScene decorationKey={decorationKey} onBusyChange={setBusy} direction="both" docked key={history.length} tree={state.tree} shelf={state.shelf} selectedValue={selected} locked={false} rotationDisabled={state.rotations.length >= 2} onRotate={rotate} onAttach={attach} onMessage={setMessage} /></div>
    </div>
  </LevelScreen>;
}
