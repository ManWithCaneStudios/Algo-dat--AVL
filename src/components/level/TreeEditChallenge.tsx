"use client";

import { manualVisitLines, changedLinkLines } from "@/lib/pseudocode-steps";
import { recordCode } from "@/lib/pseudocode";

import { useId, useState } from "react";
import type { TreeNode } from "@/lib/search-tree";
import type { BranchSide } from "@/lib/rotation";
import { changedCats, deleteKind, signed, findNode, insertSpot, insertValue, replaceNode, replaceWithSuccessor, successorOf, unbalancedCats } from "@/lib/tree-edit";
import { attachBranch } from "@/lib/rotation";
import { checkPart, completeLevel } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import EditTreeScene, { type EditMode } from "./EditTreeScene";
import LeftRotationChallenge from "./LeftRotationChallenge";
import TaskCard from "./TaskCard";
import { BasketPanel, BoxPanel, CardHeading, CardMessage, TreeProgress } from "./ControlCard";

export type EditKind = "insert" | "delete";
type Round = { tree?: TreeNode; value: number; followPath?: boolean; mark?: "changed" | "unbalanced" };
type Snapshot = { tree?: TreeNode; mode: EditMode; path: number[]; marked: number[]; gap?: number; boxValue?: number };

const side = (value?: BranchSide) => value === "left" ? "links" : "rechts";
const sideAdj = (value?: BranchSide) => value === "left" ? "linke" : "rechte";
const list = (values: (string | number)[]) => values.length <= 1 ? String(values[0] ?? "") : `${values.slice(0, -1).join(", ")} und ${values.at(-1)}`;

const LEVELS = {
  insert: {
    level: 5, title: "Einfügen", back: "/tutorial?part=4.3",
    steps: [
      { title: "Zahl einfügen", steps: [
        "Gute Nachrichten: Im Katzenkorb wartet eine neue Katze, die ein Zuhause sucht! Sie darf aber nicht irgendwo sitzen. Damit man sie später schnell wiederfindet, bekommt sie genau den Platz, an dem die Suche nach ihr enden würde.",
        "Deshalb gehst du zuerst den Suchpfad ab, wie in Level 1: Beginne bei der Wurzel. Ist die neue Zahl kleiner, geht es nach links, ist sie größer, nach rechts. Klicke die Katzen auf diesem Weg nacheinander an.",
        "Irgendwann ist der nächste Platz leer. Genau dort zieht die neue Katze ein: Ziehe sie aus dem Katzenkorb auf diesen freien Platz (+). Du kannst auch erst die Katze im Korb und dann den Platz anklicken.",
        "Sitzt die Katze richtig, bringt dich „Bestätigen“ zum nächsten Baum. Mit „Rückgängig“ nimmst du einen Schritt zurück. Falls du Hilfe brauchst, drück jederzeit auf den Hilfe-Knopf mit dem Fragezeichen.",
      ] },
      { title: "Folgen des Einfügens", steps: [
        "Die neue Katze sitzt. Aber hat sich dadurch am Kratzbaum etwas verändert? Unter jeder Katze siehst du ab jetzt ihren Balancefaktor, wie in Level 4: BF = Höhe rechts − Höhe links.",
        "Schau dir die Werte gut an und setze dann die neue Katze an ihren Platz. Danach werden alle Balancefaktoren neu berechnet.",
        "Markiere anschließend alle Katzen, deren Balancefaktor sich durch das Einfügen verändert hat. Die neue Katze selbst zählt nicht mit, denn vorher hatte sie noch keinen Balancefaktor. „Bestätigen“ prüft deine Markierungen.",
      ] },
      { title: "Extremfall", steps: [
        "Jetzt wird es spannend: Manchmal bringt schon eine einzige neue Katze den ganzen Kratzbaum ins Wanken.",
        "Setze die neue Katze wieder an ihren Platz und beobachte danach die Balancefaktoren. Erlaubt sind nur −1, 0 und +1.",
        "Markiere alle Katzen, die jetzt die AVL-Regel verletzen, also einen Balancefaktor unter −1 oder über +1 haben. Wie man das Gleichgewicht wiederherstellt, lernst du ab Level 7.",
      ] },
    ],
  },
  delete: {
    level: 6, title: "Löschen", back: "/tutorial?part=5.3",
    steps: [
      { title: "Katze löschen", steps: [
        "Manchmal muss eine Katze auch ausziehen. Dann wird sie aus dem Kratzbaum gelöscht und kommt in die Transportbox.",
        "Am einfachsten ist eine Katze ohne Kinder, ein Blatt: Ziehe sie in die Transportbox, oder klicke erst sie und dann die Box an. Ihr Platz bleibt danach einfach leer.",
        "Behalte die Balancefaktoren im Blick. Auch wenn nur ein Blatt verschwindet, kann eine Katze darüber ins Wanken geraten. Wenn ich dich darum bitte, markierst du die Katzen, die danach die AVL-Regel verletzen.",
      ] },
      { title: "Löschen mit einem Kind", steps: [
        "Diesmal hat die Katze, die auszieht, ein Kind. Wenn sie geht, bleibt ihr Platz leer, aber ihr Kind hängt noch daran.",
        "Damit der Kratzbaum zusammenhält, muss eine Katze nachrücken. Bei einem einzigen Kind ist das einfach: Das Kind rückt mitsamt seinem ganzen Ast auf den leeren Platz. Die Suchbaumordnung bleibt erhalten, denn der Ast lag schon auf der richtigen Seite.",
        "Ziehe zuerst die Katze in die Transportbox. Ziehe danach die Katze, die nachrücken soll, auf den leeren Platz, oder klicke sie an.",
      ] },
      { title: "Löschen mit zwei Kindern", steps: [
        "Der schwierigste Fall: Die Katze, die auszieht, hat zwei Kinder. Beide passen nicht gleichzeitig auf ihren Platz.",
        "Hier rückt der Nachfolger nach: die kleinste Katze im rechten Teilbaum. Du findest ihn, indem du vom leeren Platz einmal nach rechts und dann so weit wie möglich nach links gehst. Er ist größer als alle Katzen links und kleiner als alle anderen rechts, deshalb passt er genau auf den leeren Platz.",
        "Hat der Nachfolger selbst noch ein rechtes Kind, rückt es an seine alte Stelle nach, genau wie beim Löschen mit einem Kind.",
        "Ziehe zuerst die Katze in die Transportbox und dann den Nachfolger auf den leeren Platz. Danach können sich die Balancefaktoren auf dem ganzen Weg vom alten Platz des Nachfolgers bis zur Wurzel ändern.",
      ] },
    ],
  },
} as const;

export default function TreeEditChallenge({ kind, initialStep = 0 }: { kind: EditKind; initialStep?: number }) {
  const exercises = useTutorialExercises();
  const steps: Round[][] = kind === "insert" ? exercises.insertRounds : exercises.deleteRounds;
  const [step, setStep] = useState(initialStep);
  const [round, setRound] = useState(0);
  const [nextLevel, setNextLevel] = useState(false);
  const [finished, setFinished] = useState(false);
  // The last tree stays behind the "geschafft" dialog; its "Weiter" opens the next level.
  function next() {
    if (round < steps[step].length - 1) setRound(value => value + 1);
    else if (step < steps.length - 1) { setStep(value => value + 1); setRound(0); }
    else { if (completeLevel(kind === "insert" ? 5 : 6)) setFinished(true); }
  }
  const hasPrevious = round > 0 || step > 0;
  function previous() {
    if (round > 0) setRound(value => value - 1);
    else if (step > 0) { setRound(steps[step - 1].length - 1); setStep(value => value - 1); }
  }
  if (nextLevel) return kind === "insert" ? <TreeEditChallenge kind="delete" /> : <LeftRotationChallenge />;
  return <EditRound key={`${step}-${round}`} kind={kind} step={step} round={round} count={steps[step].length} data={steps[step][round]}
        onNext={next} onPrevious={hasPrevious ? previous : undefined} onLevelContinue={finished ? () => setNextLevel(true) : undefined} />;
}

function EditRound({ kind, step, round, count, data, onNext, onPrevious, onLevelContinue }: { kind: EditKind; step: number; round: number; count: number; data: Round; onNext: () => void; onPrevious?: () => void; onLevelContinue?: () => void }) {
  const info = LEVELS[kind];
  const stepInfo = info.steps[step];
  const decorationKey = useId();
  const { value } = data;
  const before = data.tree;
  const spot = insertSpot(before, value);
  const [state, setState] = useState<Snapshot>({ tree: before, mode: kind === "insert" ? data.followPath ? "path" : "place" : "delete", path: [], marked: [] });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [message, setMessage] = useState(kind === "insert"
    ? data.followPath ? `Suche den Platz für Katze ${value}: Klicke zuerst die Wurzel an.` : `Katze ${value} wartet im Katzenkorb auf ihren Platz.`
    : `Katze ${value} zieht aus. Die Transportbox steht schon bereit.`);
  const [details, setDetails] = useState<string[]>([]);
  const [tone, setTone] = useState<"info" | "error" | "success">("info");

  const { showBalance } = useSettings();
  function say(text: string, kindOfMessage: "info" | "error" | "success" = "info", lines: string[] = []) {
    void kindOfMessage;
    setMessage(text); setTone("info"); setDetails(lines);
  }
  function update(next: Snapshot) { setHistory(previous => [...previous, state]); setState(next); }
  // After a change the player either marks cats or is done.
  const afterChange = data.mark ? "mark" as const : "done" as const;
  const markTask = data.mark === "changed" ? "Markiere alle Katzen, deren Balancefaktor sich verändert hat." : "Markiere alle Katzen, die jetzt die AVL-Regel verletzen.";

  // ── Insertion ──
  function followPath(cat: number) {
    const current=findNode(state.tree,cat);if(!current)return;
    recordCode(info.level,"Einfügepfad auswählen",manualVisitLines(current,value,state.path.length===0,state.tree!.value,true),"compare");
    const path=[...state.path,cat],next=current[value<cat?"left":"right"];
    update({...state,path,mode:next?"path":"place"});
    say(next?"Wähle die nächste Katze auf deinem Suchweg.":"Wähle jetzt den Einfügeplatz für die neue Katze.");
  }
  function insert(parent?: number, slotSide?: BranchSide) {
    if (state.mode !== "place" || !state.tree) return;
    recordCode(info.level, `Katze ${value} einfügen`, [`neu ← Knoten(${value}, links = LEER, rechts = LEER)`, parent === undefined ? "Wurzel ← neu" : `Knoten(${parent}).${slotSide === "left" ? "links" : "rechts"} ← neu`, "Höhen und BF auf dem Vorfahrenpfad neu berechnen"], "change");
    update({ ...state, tree: parent === undefined ? {value} : attachBranch(state.tree,parent,slotSide!,{value}), mode: afterChange });
    if (data.mark) say(`Katze ${value} sitzt ${side(slotSide)} an Katze ${parent}. Die Balancefaktoren sind neu berechnet. ${markTask}`);
    else say("Katze eingesetzt. Mit „Bestätigen“ prüfst du deinen Versuch.");
  }

  // ── Deletion ──
  function remove(cat: number) {
    if (state.mode !== "delete" || !state.tree) return;

    const target = findNode(state.tree, cat)!;
    const kindOfDelete = deleteKind(target);
    recordCode(info.level, `Katze ${cat} löschen`, [`k ← Knoten(${cat})`, kindOfDelete === "leaf" ? (state.tree.value===cat ? "Wurzel ← LEER" : "Ersetze k an seinem bisherigen Elternplatz durch LEER") : "Platz von k als Lücke markieren; Kindverbindungen für das Nachrücken behalten", "Transportbox ← k.wert", ...(kindOfDelete === "leaf" ? ["Höhen und BF der Vorfahren neu berechnen"] : [])], "change");
    if (kindOfDelete === "leaf") {
      const tree = replaceNode(state.tree, cat);
      update({ ...state, tree, mode: afterChange, boxValue: cat });
      if (data.mark) say(`Katze ${cat} ist ausgezogen. Weil sie keine Kinder hatte, bleibt ihr Platz einfach leer. Die Balancefaktoren sind neu berechnet. ${markTask}`);
      else say(`Katze ${cat} ist ausgezogen. Weil sie keine Kinder hatte, bleibt ihr Platz einfach leer.${unbalancedCats(tree).length ? "" : " Alle Balancefaktoren liegen weiter zwischen −1 und +1: Dieses Löschen bringt den Baum nicht aus dem Gleichgewicht."}`, "info");
      return;
    }
    update({ ...state, gap: cat, mode: "fill", boxValue: cat });
    say(kindOfDelete === "one" ? `Katze ${cat} ist ausgezogen, aber ihr Kind hängt noch an ihrem leeren Platz. Welche Katze rückt nach?`
      : `Katze ${cat} ist ausgezogen und hat zwei Kinder hinterlassen. Welche Katze rückt auf den leeren Platz nach?`);
  }
  function fill(cat: number) {
    if(state.mode!=="fill"||state.gap===undefined||!state.tree||cat===state.gap)return;
    const chosen=findNode(state.tree,cat);if(!chosen)return;
    let without:TreeNode|undefined;
    if(chosen.left&&chosen.right)without=replaceWithSuccessor(state.tree,cat).tree;
    else without=replaceNode(state.tree,cat,chosen.left??chosen.right);
    const gapNode=findNode(without,state.gap);if(!gapNode||!without)return;
    const tree=replaceNode(without,state.gap,{...gapNode,value:cat});
    recordCode(info.level,"Katze nachrücken lassen",[`gewählt ← Knoten(${cat})`, `Lücke ← Platz der entfernten Katze ${state.gap}`, "Löse gewählt am bisherigen Platz; seine übrigen Kinder bleiben im Baum", ...changedLinkLines(state.tree,tree)],"change");
    update({...state,tree,gap:undefined,mode:afterChange});say(data.mark?markTask:"Katze nachgerückt. Mit „Bestätigen“ prüfst du deinen Versuch.");
  }

  // ── Marking ──
  function toggleMark(cat: number) {
    recordCode(info.level, "Katze markieren / abwählen", [`Auswahl.umschalten(${cat})`]);
    update({ ...state, marked: state.marked.includes(cat) ? state.marked.filter(item => item !== cat) : [...state.marked, cat] });
  }
  /** What went wrong with the insertion, said as precisely as the state allows. */
  function insertIssue() {
    const place=`der freie ${sideAdj(spot.side)} Platz an Katze ${spot.parent}`;
    return findNode(state.tree,value)?`Katze ${value} wurde nicht am Ende ihres Suchpfads eingefügt. Richtig ist ${place}.`:`Katze ${value} wartet noch im Katzenkorb. Ihr Platz ist ${place}.`;
  }
  /** What went wrong with the deletion: still there, the wrong cat, an empty seat, or the wrong cat moved up. */
  function deleteIssue() {
    const target=before&&findNode(before,value);
    if(!target)return `Katze ${value} sollte gelöscht werden.`;
    const kindOfDelete=deleteKind(target),moving=kindOfDelete==="one"?(target.left??target.right)!.value:kindOfDelete==="two"?successorOf(target):undefined;
    const rule=kindOfDelete==="one"?`Auf ihren Platz rückt ihr einziges Kind ${moving} mit seinem ganzen Ast nach.`:kindOfDelete==="two"?`Auf ihren Platz rückt der Nachfolger ${moving} nach, die kleinste Katze im rechten Teilbaum.`:"Als Blatt hinterlässt sie einfach einen leeren Platz.";
    if(state.boxValue===undefined)return `Katze ${value} sitzt noch im Kratzbaum. Ziehe sie in die Transportbox.`;
    if(state.boxValue!==value)return `In die Transportbox ist Katze ${state.boxValue} gezogen. Ausziehen sollte Katze ${value}.`;
    if(state.gap!==undefined)return `Der Platz von Katze ${value} ist noch leer. ${rule}`;
    return `Nach dem Löschen von Katze ${value} ist die falsche Katze nachgerückt. ${rule}`;
  }
  function confirm() {
    let expected:TreeNode|undefined;
    if(kind==="insert")expected=insertValue(before,value);
    else if(before){const target=findNode(before,value)!;expected=target.left&&target.right?replaceWithSuccessor(before,value).tree:replaceNode(before,value,target.left??target.right);}
    const equal=(a:TreeNode|undefined,b:TreeNode|undefined):boolean=>!a||!b?a===b:a.value===b.value&&equal(a.left,b.left)&&equal(a.right,b.right);
    const issues:string[]=[];
    const misplaced=!equal(state.tree,expected)||state.gap!==undefined;
    if(misplaced)issues.push(kind==="insert"?insertIssue():deleteIssue());
    if(data.followPath&&(state.path.length!==spot.path.length||state.path.some((v,i)=>v!==spot.path[i])))issues.push(`Dein Suchpfad: ${state.path.join(" → ")||"leer"}. Richtig ist ${spot.path.join(" → ")}: kleinere Werte führen nach links, größere nach rechts.`);
    const changed=changedCats(before,expected),wanted=data.mark==="changed"?changed.map(c=>c.value):unbalancedCats(expected).map(c=>c.value);
    if(data.mark){for(const cat of wanted.filter(v=>!state.marked.includes(v))){const c=changed.find(c=>c.value===cat);issues.push(data.mark==="changed"?`Katze ${cat} fehlt: BF vorher ${c?signed(c.before):"?"}, danach ${c?signed(c.after):"?"}.`:`Katze ${cat} fehlt: Ihr BF liegt außerhalb von −1 bis +1.`);}for(const cat of state.marked.filter(v=>!wanted.includes(v)))issues.push(`Katze ${cat} wurde zu Unrecht markiert.`);}
    // In the review the cat in question gets a red ring; for an insertion the right parent shows where it belongs.
    const present=misplaced&&!!findNode(state.tree,value),hint=misplaced&&kind==="insert"&&spot.parent!==undefined;
    const right=checkPart(info.level,`edit-${step}-${round}`,issues.length?[{tree:state.tree,title:`${info.title} · Teil ${step+1}, Baum ${round+1}`,why:issues.join(" "),selected:state.marked,values:[...new Set([...wanted,...state.marked,...(present?[value]:[])])],showBalance:!!data.mark,correct:data.mark?`Zu markieren: ${wanted.join(", ")||"keine Katze"}`:undefined,
      references:hint?[spot.parent!]:undefined,tip:hint?"Eine neue Katze folgt ihrem Suchpfad bis zum ersten freien Platz.":undefined,badges:misplaced?{...(present?{[value]:kind==="insert"?"falscher Platz":"sollte weg"}:{}),...(hint?{[spot.parent!]:`hier ${spot.side==="left"?"links":"rechts"} einfügen`}:{})}:undefined}]:[]);
    if(right)onNext();
    else{setMessage(`${issues.join(" ")} Korrigiere es mit „Rückgängig“ und bestätige erneut.`);setTone("error");setDetails([]);}
  }
  function clickCat(cat: number) {
    if (state.mode === "path") followPath(cat);
    else if (state.mode === "mark") toggleMark(cat);
  }

  const showBadges = state.mode !== "fill" && (kind === "delete" || step > 0);
  const header = kind === "insert" ? `Füge Katze ${value} ein` : `Lösche Katze ${value}`;
  const status = state.mode === "path" ? `Suchpfad: ${state.path.length ? state.path.join(" → ") : "beginne bei der Wurzel"}`
    : state.mode === "place" ? "Katze aus dem Korb auf den richtigen freien Platz ziehen"
      : state.mode === "delete" ? "Katze in die Transportbox ziehen"
        : state.mode === "fill" ? "Welche Katze rückt auf den leeren Platz nach?"
          : state.mode === "mark" ? (data.mark === "changed" ? "Katzen mit verändertem Balancefaktor markieren" : "Katzen markieren, die die AVL-Regel verletzen")
            : "Bereit zum Prüfen";
  const goal = kind === "insert"
    ? ["kleiner → links, größer → rechts. Die neue Katze sitzt dort, wo die Suche nach ihr endet.", "BF = Höhe rechts − Höhe links. Zulässig sind −1, 0 und +1.", "Ein BF unter −1 oder über +1 verletzt die AVL-Regel."][step]
    : ["Ohne Kinder bleibt der Platz einfach leer.", "Mit einem Kind rückt das Kind samt seinem ganzen Ast nach.", "Mit zwei Kindern rückt der Nachfolger nach: die kleinste Katze im rechten Teilbaum."][step];

  return <LevelScreen onLevelContinue={onLevelContinue} pseudocodeEnabled level={info.level} title={info.title} tutorialAudioId={`${info.level}.${step + 1}` as import("@/lib/tutorial-audio").TutorialAudioId} tutorialSteps={[...stepInfo.steps]} showTutorialInitially={round === 0} wideWorkspace
    confirmLabel="Bestätigen" onConfirm={confirm} confirmDisabled={false}
    undoDisabled={!history.length} onUndo={() => {
      if (!history.length) return;
      setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1));
      say("Letzten Schritt rückgängig gemacht.");
    }}
    devBackHref={info.back} onDevBack={onPrevious} onDevSkip={onNext}
    task={<TaskCard usesBalance={kind === "delete" || step > 0} level={info.level} part={step}
      todo={state.mode === "path" ? <>Klicke den Suchpfad für Katze <strong>{value}</strong> von der Wurzel an. Am Ende wartet ihr freier Platz.</>
        : state.mode === "place" ? <>Ziehe Katze <strong>{value}</strong> aus dem Korb auf ihren freien Platz (+).</>
          : state.mode === "delete" ? <>Ziehe Katze <strong>{value}</strong> in die Transportbox.</>
            : state.mode === "fill" ? "Ziehe die Katze, die nachrücken soll, auf den leeren Platz."
              : state.mode === "mark" ? <>{markTask} Dann „Bestätigen“.</>
                : "Prüfe deinen Versuch mit „Bestätigen“."}
      rule={goal} />}
    controls={<>
      <TreeProgress current={round + 1} total={count} />
      <div>
        <CardHeading>{header}</CardHeading>
        <p className="mt-1">{status}</p>
        {state.mode === "mark" && <p className="mt-1 text-[0.9em] font-semibold">Markiert: {state.marked.length ? list(state.marked) : "noch keine Katze"}</p>}
      </div>
      <CardMessage tone={tone === "error" ? "error" : tone === "success" ? "success" : "info"}>
        <p>{message}</p>
        {details.length > 0 && <ul className="mt-1 space-y-0.5 text-[0.9em]">{details.map(line => <li key={line}>{line}</li>)}</ul>}
      </CardMessage>
    </>}
    side={kind === "insert" ? <BasketPanel empty={state.mode !== "path" && state.mode !== "place"} /> : <BoxPanel />}
  >
    <div className="challenge-workspace">
      <div className="challenge-tree">
        <EditTreeScene decorationKey={decorationKey} key={history.length} docked tree={state.tree} mode={state.mode} gap={state.gap} badges={showBadges && showBalance}
          basket={kind === "insert" ? state.mode === "path" || state.mode === "place" ? value : null : undefined}
          showBox={kind === "delete"} boxValue={state.boxValue}
          pathValues={state.mode === "path" || state.mode === "place" ? state.path : []} markedValues={state.marked}
          highlightValue={kind === "insert" && state.mode !== "path" && state.mode !== "place" ? value : undefined}
          onCatClick={clickCat} onInsert={insert} onDelete={remove} onFillGap={fill} onMessage={text => say(text)} />
      </div>
    </div>
  </LevelScreen>;
}
