"use client";

import { useState } from "react";
import type { TreeNode } from "@/lib/search-tree";
import type { BranchSide } from "@/lib/rotation";
import { changedCats, deleteKind, findNode, insertSpot, insertValue, liftOnlyChild, predecessorOf, replaceNode, replaceWithSuccessor, signed, spotBounds, subtreeValues, successorOf, unbalancedCats } from "@/lib/tree-edit";
import { nodeFacts } from "@/lib/tutorial-exercises";
import { completeLevel, noteMistake } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import EditTreeScene, { type EditMode } from "./EditTreeScene";
import LeftRotationChallenge from "./LeftRotationChallenge";

export type EditKind = "insert" | "delete";
type Round = { tree?: TreeNode; value: number; followPath?: boolean; mark?: "changed" | "unbalanced" };
type Snapshot = { tree?: TreeNode; mode: EditMode; path: number[]; marked: number[]; gap?: number; boxValue?: number };

const side = (value?: BranchSide) => value === "left" ? "links" : "rechts";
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
        "Ziehe zuerst die Katze in die Transportbox und dann den Nachfolger auf den leeren Platz. Dabei werden ganze Teilbäume umgehängt und viele Balancefaktoren ändern sich: Hier ist die Gefahr einer Unwucht am größten.",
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
  function next() {
    if (round < steps[step].length - 1) setRound(value => value + 1);
    else if (step < steps.length - 1) { setStep(value => value + 1); setRound(0); }
    else { completeLevel(kind === "insert" ? 5 : 6); setNextLevel(true); }
  }
  const hasPrevious = round > 0 || step > 0;
  function previous() {
    if (round > 0) setRound(value => value - 1);
    else if (step > 0) { setRound(steps[step - 1].length - 1); setStep(value => value - 1); }
  }
  if (nextLevel) return kind === "insert" ? <TreeEditChallenge kind="delete" /> : <LeftRotationChallenge />;
  return <EditRound key={`${step}-${round}`} kind={kind} step={step} round={round} count={steps[step].length} data={steps[step][round]}
    onNext={next} onPrevious={hasPrevious ? previous : undefined} />;
}

function EditRound({ kind, step, round, count, data, onNext, onPrevious }: { kind: EditKind; step: number; round: number; count: number; data: Round; onNext: () => void; onPrevious?: () => void }) {
  const info = LEVELS[kind];
  const stepInfo = info.steps[step];
  const { value } = data;
  const before = data.tree;
  const spot = insertSpot(before, value);
  const [state, setState] = useState<Snapshot>({ tree: before, mode: kind === "insert" ? data.followPath ? "path" : "place" : "delete", path: [], marked: [] });
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [message, setMessage] = useState(kind === "insert"
    ? data.followPath ? `Suche den Platz für Katze ${value}: Klicke zuerst die Wurzel an.` : `Setze Katze ${value} an ihren Platz im Kratzbaum.`
    : `Katze ${value} zieht aus. Ziehe sie in die Transportbox.`);
  const [details, setDetails] = useState<string[]>([]);
  const [tone, setTone] = useState<"info" | "error" | "success">("info");

  const { showBalance } = useSettings();
  function say(text: string, kindOfMessage: "info" | "error" | "success" = "info", lines: string[] = []) {
    if (kindOfMessage === "error") noteMistake(info.level);
    setMessage(text); setTone(kindOfMessage); setDetails(lines);
  }
  function update(next: Snapshot) { setHistory(previous => [...previous, state]); setState(next); }
  // After a change the player either marks cats or is done.
  const afterChange = data.mark ? "mark" as const : "done" as const;
  const markTask = data.mark === "changed" ? "Markiere alle Katzen, deren Balancefaktor sich verändert hat." : "Markiere alle Katzen, die jetzt die AVL-Regel verletzen.";

  // ── Insertion ──
  function followPath(cat: number) {
    const expected = spot.path[state.path.length];
    if (cat === expected) {
      const path = [...state.path, cat];
      const done = path.length === spot.path.length;
      update({ ...state, path, mode: done ? "place" : "path" });
      say(done ? `${value} ist ${value < cat ? "kleiner" : "größer"} als ${cat}, und ${side(spot.side)} von Katze ${cat} ist der Platz frei. Hier endet die Suche: Setze Katze ${value} dort ein.`
        : `${value} ist ${value < cat ? "kleiner" : "größer"} als ${cat}: Die Suche geht nach ${value < cat ? "links" : "rechts"} weiter.`);
    } else if (state.path.includes(cat)) say(`Katze ${cat} liegt schon auf deinem Weg. Wähle die nächste Katze darunter.`);
    else if (!state.path.length) say(`Die Suche beginnt immer bei der Wurzel, der obersten Katze ${spot.path[0]}.`, "error");
    else {
      const last = state.path.at(-1)!;
      say(`${value} ist ${value < last ? "kleiner" : "größer"} als ${last}. Als Nächstes kommt deshalb das ${value < last ? "linke" : "rechte"} Kind von Katze ${last}, nicht Katze ${cat}.`, "error");
    }
  }
  function insert(parent?: number, slotSide?: BranchSide) {
    if (state.mode !== "place" || !state.tree) return;
    if (parent !== spot.parent || slotSide !== spot.side) {
      const bounds = spotBounds(state.tree, parent!, slotSide!);
      const reason = bounds.below !== undefined && value > bounds.below ? `Hier müsste die Zahl kleiner als ${bounds.below} sein, ${value} ist aber größer.`
        : bounds.above !== undefined && value < bounds.above ? `Hier müsste die Zahl größer als ${bounds.above} sein, ${value} ist aber kleiner.` : "";
      say(`Dieser Platz passt nicht. ${reason} Folge dem Suchpfad von der Wurzel: kleiner → links, größer → rechts.`, "error");
      return;
    }
    update({ ...state, tree: insertValue(state.tree, value), mode: afterChange });
    if (data.mark) say(`Katze ${value} sitzt ${side(slotSide)} an Katze ${parent}. Die Balancefaktoren sind neu berechnet. ${markTask}`);
    else say(`Richtig! Katze ${value} sitzt ${side(slotSide)} an Katze ${parent}, genau am Ende des Suchpfads ${spot.path.join(" → ")}. Klicke auf „Weiter“.`, "success");
  }

  // ── Deletion ──
  function remove(cat: number) {
    if (state.mode !== "delete" || !state.tree) return;
    if (cat !== value) { say(`Das ist Katze ${cat}. Ausziehen soll Katze ${value}.`, "error"); return; }
    const target = findNode(state.tree, value)!;
    const kindOfDelete = deleteKind(target);
    if (kindOfDelete === "leaf") {
      const tree = replaceNode(state.tree, value);
      update({ ...state, tree, mode: afterChange, boxValue: value });
      if (data.mark) say(`Katze ${value} ist ausgezogen. Weil sie keine Kinder hatte, bleibt ihr Platz einfach leer. Die Balancefaktoren sind neu berechnet. ${markTask}`);
      else say(`Katze ${value} ist ausgezogen. Weil sie keine Kinder hatte, bleibt ihr Platz einfach leer.${unbalancedCats(tree).length ? "" : " Alle Balancefaktoren liegen weiter zwischen −1 und +1: Dieses Löschen bringt den Baum nicht aus dem Gleichgewicht."}`, "success");
      return;
    }
    update({ ...state, gap: value, mode: "fill", boxValue: value });
    say(kindOfDelete === "one" ? `Katze ${value} ist ausgezogen, aber ihr Kind hängt noch an ihrem leeren Platz. Welche Katze rückt nach?`
      : `Katze ${value} ist ausgezogen und hat zwei Kinder hinterlassen. Welche Katze rückt auf den leeren Platz nach?`);
  }
  function fill(cat: number) {
    if (state.mode !== "fill" || state.gap === undefined || !state.tree) return;
    const target = findNode(state.tree, state.gap)!;
    if (deleteKind(target) === "one") {
      const child = (target.left ?? target.right)!;
      if (cat !== child.value) {
        say(subtreeValues(child).includes(cat) ? `Katze ${cat} sitzt weiter unten im Ast. Nachrücken kann nur das direkte Kind, Katze ${child.value}: Es bringt seinen ganzen Ast mit.`
          : `Katze ${cat} gehört nicht zum Ast unter dem leeren Platz. Nachrücken kann nur das Kind der ausgezogenen Katze.`, "error");
        return;
      }
      update({ ...state, tree: liftOnlyChild(state.tree, state.gap), gap: undefined, mode: afterChange });
      const moved = `Katze ${cat} ist mitsamt ihrem Ast nachgerückt. Die Suchbaumordnung bleibt erhalten, denn der ganze Ast lag schon auf der richtigen Seite.`;
      say(data.mark ? `${moved} ${markTask}` : moved, data.mark ? "info" : "success");
      return;
    }
    const successor = successorOf(target)!, predecessor = predecessorOf(target)!;
    if (cat !== successor) {
      say(cat === predecessor ? `Katze ${cat} ist der Vorgänger, die größte Katze im linken Teilbaum. Er würde auch passen, gesucht ist hier aber der Nachfolger: die kleinste Katze im rechten Teilbaum.`
        : subtreeValues(target.right).includes(cat) ? `Katze ${cat} ist nicht die kleinste Katze im rechten Teilbaum. Gehe vom leeren Platz einmal nach rechts und dann so weit wie möglich nach links.`
          : subtreeValues(target.left).includes(cat) ? `Katze ${cat} kommt aus dem linken Teilbaum. Auf dem leeren Platz säße sie über größeren Katzen links von ihr. Gesucht ist der Nachfolger: die kleinste Katze im rechten Teilbaum.`
            : `Katze ${cat} gehört nicht zu den Ästen unter dem leeren Platz.`, "error");
      return;
    }
    const result = replaceWithSuccessor(state.tree, state.gap);
    update({ ...state, tree: result.tree, gap: undefined, mode: afterChange });
    const moved = `Katze ${successor} ist als Nachfolger auf den leeren Platz gerückt${result.movedUp !== undefined ? `, und ihr rechtes Kind ${result.movedUp} ist an ihre alte Stelle nachgerückt` : ""}. Sie ist größer als alle Katzen links und kleiner als alle anderen rechts.`;
    say(data.mark ? `${moved} ${markTask}` : moved, data.mark ? "info" : "success");
  }

  // ── Marking ──
  function toggleMark(cat: number) {
    if (kind === "insert" && data.mark === "changed" && cat === value) { say("Die neue Katze hatte vorher noch keinen Balancefaktor. Sie zählt deshalb nicht mit."); return; }
    update({ ...state, marked: state.marked.includes(cat) ? state.marked.filter(item => item !== cat) : [...state.marked, cat] });
  }
  function checkMarks() {
    const bfNow = new Map(nodeFacts(state.tree!).map(f => [f.node.value, f.bf]));
    const bfBefore = new Map(before ? nodeFacts(before).map(f => [f.node.value, f.bf]) : []);
    const changed = changedCats(before, state.tree);
    const expected = data.mark === "changed" ? changed.map(c => c.value) : unbalancedCats(state.tree).map(c => c.value);
    const missing = expected.filter(cat => !state.marked.includes(cat));
    const extra = state.marked.filter(cat => !expected.includes(cat));
    const describe = (cat: number) => {
      const change = changed.find(c => c.value === cat);
      if (data.mark === "unbalanced") return `Katze ${cat}: BF ${signed(bfNow.get(cat)!)} liegt außerhalb von −1 bis +1.`;
      if (!change) return "";
      return change.previous === cat ? `Katze ${cat}: vorher BF ${signed(change.before)}, jetzt ${signed(change.after)}.`
        : `Katze ${cat} sitzt jetzt auf dem Platz von Katze ${change.previous}: dort war BF ${signed(change.before)}, jetzt ${signed(change.after)}.`;
    };
    if (missing.length || extra.length) {
      say("Noch nicht ganz richtig:", "error", [
        ...missing.map(cat => `Nicht markiert · ${describe(cat)}`),
        ...extra.map(cat => data.mark === "changed" ? `Zu Unrecht markiert · Katze ${cat}: BF ${signed(bfNow.get(cat)!)}, unverändert.` : `Zu Unrecht markiert · Katze ${cat}: BF ${signed(bfNow.get(cat)!)} ist zulässig.`),
      ]);
      return;
    }
    update({ ...state, mode: "done" });
    if (data.mark === "unbalanced") {
      const unbalanced = unbalancedCats(state.tree);
      const reachesRoot = unbalanced.some(cat => cat.value === state.tree!.value);
      const lines = unbalanced.map(cat => `Katze ${cat.value}: BF ${signed(cat.bf)}${bfBefore.has(cat.value) ? ` (vorher ${signed(bfBefore.get(cat.value)!)})` : ""}`);
      say(kind === "insert"
        ? `Richtig! ${unbalanced.length > 1 ? "Gleich mehrere Katzen verletzen" : `Katze ${unbalanced[0].value} verletzt`} jetzt die AVL-Regel. ${reachesRoot ? "Eine Änderung ganz unten im Baum kann sich bis hinauf zur Wurzel auswirken." : "Eine einzige neue Katze reicht dafür schon."}`
        : `Richtig! Vorher war Katze ${unbalanced[0].value} mit BF ${signed(bfBefore.get(unbalanced[0].value)!)} schon an der Grenze. Das gelöschte Blatt hat sie endgültig aus dem Gleichgewicht gebracht.`, "success", lines);
      return;
    }
    const lines = changed.map(c => c.previous === c.value ? `Katze ${c.value}: ${signed(c.before)} → ${signed(c.after)}` : `Platz von Katze ${c.previous}, jetzt Katze ${c.value}: ${signed(c.before)} → ${signed(c.after)}`);
    if (kind === "insert") {
      const ancestors = spot.path;
      const stopsEarly = changed.length < ancestors.length;
      say(`Richtig! Verändert haben sich nur Katzen auf dem Weg von der neuen Katze zur Wurzel.${stopsEarly ? " Weiter oben blieb die Höhe des Teilbaums gleich, deshalb ändert sich dort nichts mehr." : " Hier hat das Einfügen bis zur Wurzel gewirkt."}`, "success", lines);
    } else say(step === 2 ? "Richtig! Beim Löschen mit zwei Kindern werden Teilbäume umgehängt, und viele Balancefaktoren ändern sich gleichzeitig. Hier ist die Gefahr einer Unwucht am größten."
      : "Richtig! Auch wenn nur ein Kind nachrückt, können sich mehrere Balancefaktoren auf einmal ändern.", "success", lines);
  }

  function confirm() {
    if (state.mode === "done") onNext();
    else if (state.mode === "mark") checkMarks();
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
            : "Geschafft!";
  const goal = kind === "insert"
    ? [<><strong>Suchbaumregel:</strong> kleiner → links, größer → rechts. Die neue Katze sitzt dort, wo die Suche nach ihr endet.</>, <><strong>BF = rechts − links</strong><br />Zulässig: −1, 0 und +1</>, <><strong>Zulässig:</strong> −1, 0 und +1<br />Alles darüber oder darunter verletzt die AVL-Regel.</>][step]
    : [<><strong>Blatt löschen:</strong> Die Katze hat keine Kinder, ihr Platz bleibt einfach leer.</>, <><strong>Ein Kind:</strong> Das Kind rückt mitsamt seinem Ast auf den leeren Platz.</>, <><strong>Zwei Kinder:</strong> Der Nachfolger rückt nach, die kleinste Katze im rechten Teilbaum.</>][step];

  return <LevelScreen level={info.level} title={info.title} tutorialSteps={[...stepInfo.steps]} showTutorialInitially={round === 0} wideWorkspace
    confirmLabel={state.mode === "done" ? "Weiter" : "Bestätigen"} onConfirm={confirm} confirmDisabled={state.mode !== "done" && state.mode !== "mark"}
    undoDisabled={!history.length} onUndo={() => {
      if (!history.length) return;
      setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1));
      say("Letzten Schritt rückgängig gemacht.");
    }}
    devBackHref={info.back} onDevBack={onPrevious} onDevSkip={onNext}
    task={<div className="space-y-3 text-sm leading-relaxed">
      <p className="text-base font-extrabold">{info.level}.{step + 1} · {stepInfo.title}</p>
      <div className="rounded-xl bg-blush p-3">{goal}</div>
      <p>{state.mode === "path" ? `Klicke den Suchpfad für Katze ${value} von der Wurzel an. Am Ende des Weges ist ihr freier Platz.`
        : state.mode === "place" ? `Ziehe Katze ${value} aus dem Katzenkorb auf ihren freien Platz (+), oder klicke erst sie und dann den Platz an.`
          : state.mode === "delete" ? `Ziehe Katze ${value} in die Transportbox, oder klicke erst sie und dann die Box an.`
            : state.mode === "fill" ? "Ziehe die Katze, die nachrücken soll, auf den leeren Platz, oder klicke sie an."
              : state.mode === "mark" ? `${markTask} Klicke sie an und prüfe mit „Bestätigen“.`
                : "Weiter geht es mit „Weiter“."}</p>
      {state.mode === "mark" && <p>Markiert: {state.marked.length ? list(state.marked) : "noch keine Katze"}.</p>}
      {showBadges && <p className="text-xs">BF = Höhe rechts − Höhe links. {showBalance ? "Die Werte werden automatisch berechnet." : "Die Anzeige ist in den Einstellungen ausgeschaltet: Rechne selbst."}</p>}
      <p className="text-xs">Tastatur: Katze mit Tab wählen und Enter drücken; danach Platz oder Transportbox ebenso.</p>
    </div>}
  >
    <div className="challenge-workspace">
      <div className="text-center"><p className="text-lg font-extrabold">Baum {round + 1} von {count} · {header}</p><p className="mt-1 text-sm">{status}</p></div>
      {/* Keep clear of the help and code buttons that reach into the wide workspace on large screens. */}
      <div className="challenge-tree lg:mr-[calc(60*var(--u))]">
        <EditTreeScene key={history.length} tree={state.tree} mode={state.mode} gap={state.gap} badges={showBadges && showBalance}
          basket={kind === "insert" ? state.mode === "path" || state.mode === "place" ? value : null : undefined}
          showBox={kind === "delete"} boxValue={state.boxValue}
          pathValues={state.mode === "path" || state.mode === "place" ? state.path : []} markedValues={state.marked}
          highlightValue={kind === "insert" && state.mode !== "path" && state.mode !== "place" ? value : undefined}
          onCatClick={clickCat} onInsert={insert} onDelete={remove} onFillGap={fill} onMessage={text => say(text)} />
      </div>
      <div className={`rounded-2xl border px-4 py-3 text-center text-sm ${tone === "error" ? "border-amber-700/30 bg-[#fff0d6]" : tone === "success" ? "border-[#b5c646] bg-[#f1f5d8]" : "border-line bg-cream-light"}`} role="status" aria-atomic="true">
        <p>{message}</p>
        {details.length > 0 && <ul className="mt-1 space-y-0.5 text-xs">{details.map(line => <li key={line}>{line}</li>)}</ul>}
      </div>
    </div>
  </LevelScreen>;
}
