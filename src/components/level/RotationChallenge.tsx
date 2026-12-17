"use client";

import { codeRotation, codeAttach } from "@/lib/pseudocode";

import { useId, useState } from "react";
import { explainTree, findImbalance, isSearchTree, signed, type TreeNode } from "@/lib/search-tree";
import { type LeftRotation, type BranchSide, type RotationDirection } from "@/lib/rotation";
import { checkPart, completeLevel } from "@/lib/progress";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import RotationScene from "./RotationScene";
import LeftRightRotationChallenge from "./LeftRightRotationChallenge";
import TaskCard from "./TaskCard";
import { CardMessage, ShelfPanel, TreeProgress } from "./ControlCard";

function rotationInfo(direction: RotationDirection) {
  return direction === "left"
    ? { level: 7, title: "Linksrotation", drag: "links", child: "rechte", inner: "linker", attachSide: "right" as const, attachName: "rechts", arrow: "←", back: "/tutorial?part=6.3" }
    : { level: 8, title: "Rechtsrotation", drag: "rechts", child: "linke", inner: "rechter", attachSide: "left" as const, attachName: "links", arrow: "→", back: "/tutorial?part=7.3" };
}
function tutorialSteps(direction: RotationDirection, round: number) {
  const info = rotationInfo(direction);
  const introduction = direction === "left"
    ? "Oh nein! Dieser Kratzbaum ist zu stark auf der rechten Seite gewachsen und wackelt schon bedenklich. Ein solcher Baum ist nicht mehr richtig ausbalanciert, und die Suche nach Katzen kann längere Wege brauchen. Zum Glück gibt es eine Lösung: die Linksrotation."
    : "Gut gemacht! Die Katzen konnten bereits einige Kratzbäume mit einer Linksrotation wieder ins Gleichgewicht bringen. Nun gibt es jedoch ein anderes Problem: Manche Kratzbäume sind zu stark nach links gewachsen. Damit die Suche weiterhin schnell funktioniert, müssen wir auch solche Bäume wieder ausbalancieren. Diesmal mit der Rechtsrotation.";
  const task = round === 0
    ? `Betrachte den unausgeglichenen Baum und seine Balancefaktoren. Finde heraus, warum er nach ${info.drag === "links" ? "rechts" : "links"} kippt, und beobachte bei deiner Ziehbewegung, wie eine ${info.title} das Gleichgewicht wiederherstellt.`
    : round === 1
      ? `Jetzt bist du an der Reihe. Der Kratzbaum ist erneut aus dem Gleichgewicht geraten. Führe die passende ${info.title} durch und achte darauf, dass am Ende sowohl die AVL-Balancebedingung als auch die Suchbaumregeln erfüllt sind.`
      : `Die Katzen haben noch einen weiteren unausgeglichenen Kratzbaum entdeckt. Untersuche ihn und führe die passende ${info.title} selbstständig durch. Nimm dabei auch den ganzen Teilbaum auf der Ablage mit.`;
  return [
    round === 0 ? introduction : task,
    `Bei den Bäumen in diesem Level reicht jeweils eine ${info.title}: Der betroffene Knoten hat BF ${direction === "left" ? "+2" : "−2"}, sein ${info.child}s Kind wächst ${direction === "left" ? "nach rechts oder gleich hoch auf beiden Seiten" : "nach links oder gleich hoch auf beiden Seiten"}. Wächst dieses Kind stärker zur anderen Seite, ist stattdessen eine Doppelrotation nötig.`,
    `Greife die ${info.child} Kindkatze und ziehe sie nach ${info.drag} oben. Ihr Elternknoten ist der Drehpunkt und rückt nach ${info.drag} unten. Die Animation folgt deiner Hand. Ziehe weit genug und lass los; ein zu kurzer Zug gleitet zurück.`,
    `Hat die aufsteigende Katze einen ${direction === "left" ? "linken" : "rechten"} Teilbaum, wartet dieser auf der Ablage. Ziehe ihn als ganzen Ast an einen freien Platz. Entscheide selbst, wo er nach der Rotation hingehört. Erst „Bestätigen“ prüft die Rotation und die Platzierung. Nach einer korrekten Lösung kommt direkt der nächste Baum.`,
    `Pro Baum ist eine Rotation erlaubt. Mit „Rückgängig“ kannst du es erneut versuchen. Falls du Hilfe brauchst, kannst du jederzeit den Hilfe-Knopf mit dem Fragezeichen drücken. Mit der Tastatur: Kindkatze fokussieren und Pfeil ${info.drag} oder Enter drücken; einen freien Ast mit Tab wählen und mit Enter einsetzen.`,
  ];
}
type Snapshot = { tree: TreeNode; shelf?: TreeNode; slotParent?: number; moves: number; placements?: { expected: number; actual: number; side: BranchSide }[] };

export default function RotationChallenge({ direction = "left", initialRound = 0 }: { direction?: RotationDirection; initialRound?: number }) {
  const exercises = useTutorialExercises();
  const rotationRounds = direction === "left" ? exercises.rotationRounds : exercises.rightRotationRounds;
  const [round, setRound] = useState(initialRound);
  const [nextLevel, setNextLevel] = useState(false);
  const [finished, setFinished] = useState(false);
  // The last tree stays behind the "geschafft" dialog; its "Weiter" opens the next level.
  function next() {
    if (round < rotationRounds.length - 1) setRound(value => value + 1);
    else { if (completeLevel(direction === "left" ? 7 : 8)) setFinished(true); }
  }
  if (nextLevel) return direction === "left" ? <RotationChallenge direction="right" /> : <LeftRightRotationChallenge />;
  return <RotationRound direction={direction} key={round} initialTree={rotationRounds[round]} round={round} onNext={next} onPrevious={() => setRound(value => value - 1)}
    onLevelContinue={finished ? () => setNextLevel(true) : undefined} />;
}

function RotationRound({ direction, initialTree, round, onNext, onPrevious, onLevelContinue }: { direction: RotationDirection; initialTree: TreeNode; round: number; onNext: () => void; onPrevious: () => void; onLevelContinue?: () => void }) {
  const decorationKey = useId();
  const info = rotationInfo(direction);
  const steps = tutorialSteps(direction, round);
  const [state, setState] = useState<Snapshot>({ tree: initialTree, moves: 0 });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [result, setResult] = useState<"editing" | "error" | "success">("editing");
  // Only the first tree names the cats; afterwards the player finds the unbalanced cat on their own.
  const [message, setMessage] = useState(round === 0
    ? `Ziehe die ${info.child} Kindkatze ${initialTree[direction === "left" ? "right" : "left"]!.value} nach ${info.drag} oben. Katze ${initialTree.value} ist ihr Drehpunkt.`
    : `Untersuche die Balancefaktoren: Welche Katze ist unausgeglichen? Ziehe dann ihr ${info.child}s Kind nach ${info.drag} oben.`);
  function rotate(plan: LeftRotation) {
    if (state.moves >= 1 || state.shelf || result === "success") return;
    setHistory(previous => [...previous, state]);
    codeRotation(info.level, { ...plan, direction: direction }, state.tree);
    setSelected(plan.lifted);
    setState({ tree: plan.tree, shelf: plan.shelf, slotParent: plan.pivot, moves: state.moves + 1, placements: state.placements });
    setResult("editing");
    setMessage(plan.shelf ? `Katze ${plan.lifted} ist aufgestiegen. Ihr bisheriger ${info.inner} Ast ab Katze ${plan.shelf.value} wartet auf der Ablage. Setze ihn an einem freien Platz ein. Die Prüfung folgt erst mit „Bestätigen“.`
      : `Die Rotation ist eingerastet. Katze ${plan.lifted} steht nun über Katze ${plan.pivot}. Prüfe die Balancefaktoren und bestätige.`);
  }
  function attach(tree: TreeNode, parent: number, side: BranchSide) {
    codeAttach(info.level, state.shelf?.value, parent, side);
    setSelected(state.shelf?.value);
    setHistory(previous => [...previous, state]);
    setState({ tree, moves: state.moves, placements: [...(state.placements ?? []), { expected: state.slotParent!, actual: parent, side }] }); setResult("editing");
    setMessage(`Der ganze Ast wurde ${side === "left" ? "links" : "rechts"} an Katze ${parent} eingesetzt. Prüfe jetzt die gesamte Rotation mit „Bestätigen“.`);
  }
  function confirm() {
    const issues: string[]=[];
    if(state.shelf)issues.push(`Der Ast ab Katze ${state.shelf.value} liegt noch auf der Ablage.`);
    if(!state.moves)issues.push("Es wurde keine Rotation ausgeführt.");
    for(const p of state.placements??[])if(p.actual!==p.expected||p.side!==info.attachSide)issues.push(`Der Ast wurde an Katze ${p.actual} eingesetzt. Er gehört ${info.attachName} an den früheren Drehpunkt ${p.expected}.`);
    if(!isSearchTree(state.tree))issues.push(explainTree(state.tree)!);
    const imbalance=findImbalance(state.tree);if(imbalance)issues.push(`Katze ${imbalance.value} ist noch unausgeglichen: BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${signed(imbalance.rightHeight-imbalance.leftHeight)}.`);
    if(checkPart(info.level,`rotation-${round}`,issues.length?[{tree:state.tree,title:`Baum ${round+1}`,why:issues.join(" "),shelf:state.shelf,showBalance:true}]:[]))onNext();
    else{setResult("error");setMessage(issues.join(" "));}
  }
  return <LevelScreen onLevelContinue={onLevelContinue} pseudocodeEnabled level={info.level} title={info.title} tutorialAudioId={`${info.level}.${round + 1}` as import("@/lib/tutorial-audio").TutorialAudioId} tutorialSteps={steps} showTutorialInitially={round === 0} wideWorkspace
    devBackHref={info.back} onDevBack={round > 0 ? onPrevious : undefined} onDevSkip={onNext} onConfirm={confirm} confirmDisabled={busy}
    undoDisabled={!history.length} onUndo={() => {
      if (!history.length) return;
      setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1)); setResult("editing");
      setSelected(undefined);
      setMessage("Letzten Schritt rückgängig gemacht. Du kannst erneut ziehen.");
    }}
    task={<TaskCard usesBalance level={info.level} part={round}
      todo={result === "error" && history.length ? "Mache den letzten Schritt mit „Rückgängig“ rückgängig und versuche es neu."
        : state.shelf ? <>Ziehe den Ast ab Katze <strong>{state.shelf.value}</strong> von der Ablage an den richtigen freien Platz.</>
          : state.moves === 0 ? <>Ziehe die {info.child} Kindkatze nach {info.drag} oben, bis die Rotation einrastet.</>
            : "Prüfe die Balancefaktoren und klicke auf „Bestätigen“."}
      rule={<>{direction === "left" ? "Rechtes" : "Linkes"} Kind nach {info.drag} oben ziehen. Der Elternknoten ist der Drehpunkt und rückt nach {info.drag} unten.</>} />}
    controls={<>
      <TreeProgress current={round + 1} total={3} />
      <CardMessage tone={result === "error" ? "error" : "info"}>{message}</CardMessage>
    </>}
    side={<ShelfPanel empty={!state.shelf} />}
  >
    <div className="challenge-workspace">
      <div className="challenge-tree"><RotationScene decorationKey={decorationKey} onBusyChange={setBusy} direction={direction} docked key={history.length} tree={state.tree} shelf={state.shelf} selectedValue={selected} locked={result === "success"} rotationDisabled={state.moves >= 1} onRotate={rotate} onAttach={attach} onMessage={setMessage} /></div>
    </div>
  </LevelScreen>;
}
