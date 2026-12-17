"use client";
import ErrorReview from "./ErrorReview";
import { recordCode, codeVisit, codeSwap, codeRotation, codeAttach, ORDER_CODE, BALANCE_CODE } from "@/lib/pseudocode";

import { useId, useEffect, useRef, useState, type FormEvent } from "react";
import { RefreshCw, RotateCcw, Search } from "lucide-react";
import { explainTree, findImbalance, isSearchTree, signed, traceSearch, type TreeNode } from "@/lib/search-tree";
import type { BranchSide } from "@/lib/rotation";
import { attachInventory, generateFreeroam, insertBasket, removeCat, rotateUp, swapCats, treeValues, type FreeroamState } from "@/lib/freeroam";
import { completeLevel, noteTool, useAttempt } from "@/lib/progress";
import { CHALLENGES, challengePassed, type Tool } from "@/lib/challenges";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import FreeroamScene from "./FreeroamScene";
import TaskCard from "./TaskCard";
import { BasketPanel, BoxPanel, CardHeading, CardMessage, cardButtonSmall, cardIconPrimary, ShelfPanel } from "./ControlCard";

const steps = [
  "Geschafft, die Katzen haben ihr Zuhause gefunden! Ab jetzt bist du selbst für den Kratzbaum verantwortlich. Hier gibt es keine festen Aufgaben mehr: Zeig, was du gelernt hast.",
  "Einfügen: Im Katzenkorb wartet immer eine neue Katze, die ein Zuhause sucht. Ziehe sie auf einen freien Platz (+). Löschen: Muss eine Katze ausziehen, ziehst du sie in die Transportbox. Ihre Äste landen dann auf der Ablage.",
  "Suchen: Über die Lupe gibst du eine Zahl ein, und die Suche zeigt dir den Weg durch den Baum. Rotieren: Ziehe eine Katze schräg nach oben auf ihren Elternknoten, genau wie in den letzten Leveln. Ihr innerer Ast wartet danach auf der Ablage.",
  "Tauschen: Ziehe eine Katze auf eine andere. Alles geht auch per Klick: erst auswählen, dann Partnerkatze, freien Platz oder Transportbox anklicken. Mit Pfeil nach oben drehst du eine ausgewählte Katze.",
  "Äste auf der Ablage ziehst du als Ganzes an einen freien Platz. Mit „Rückgängig“, „Zurücksetzen“ und „Neuer Baum“ kannst du jederzeit neu anfangen. „Prüfen“ sagt dir, ob dein Kratzbaum ein gültiger AVL-Baum ist.",
  "Und denk daran: Reihenfolge beachten, Gleichgewicht prüfen, rechtzeitig drehen. Dann ist jeder Kratzbaum ein sicheres Zuhause.",
];
const sideName = (side?: BranchSide) => side === "left" ? "links" : "rechts";
const TOOL_HELP: { tool: Tool; label: string; help: string }[] = [
  { tool: "insert", label: "Einfügen", help: "Korb → freier Platz (+)" },
  { tool: "delete", label: "Löschen", help: "Katze → Transportbox" },
  { tool: "search", label: "Suchen", help: "Lupe, Zahl eingeben" },
  { tool: "rotate", label: "Drehen", help: "Katze schräg auf ihren Elternknoten" },
  { tool: "swap", label: "Tauschen", help: "Katze auf eine andere Katze" },
];

const sameTree = (a?: TreeNode, b?: TreeNode): boolean => !a || !b ? a === b : a.value === b.value && sameTree(a.left, b.left) && sameTree(a.right, b.right);

export default function FreeroamChallenge() {
  const { freeroamSeed } = useTutorialExercises();
  const decorationKey = useId();
  const attempt = useAttempt(12);
  const [initial, setInitial] = useState(() => generateFreeroam(freeroamSeed));
  const [state, setState] = useState<FreeroamState>(initial);
  const [history, setHistory] = useState<FreeroamState[]>([]);
  const [message, setMessage] = useState("Probiere alles aus: einfügen, löschen, suchen, drehen und tauschen.");
  const [warning, setWarning] = useState(false);
  const [query, setQuery] = useState("");
  const [path, setPath] = useState<number[]>([]);
  const [found, setFound] = useState<number>();
  const [searching, setSearching] = useState(false);
  const [scene, setScene] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);

  function stopSearch() { window.clearInterval(timer.current); setSearching(false); setPath([]); setFound(undefined); }
  function apply(next: FreeroamState, text: string) {
    stopSearch();
    setHistory(previous => [...previous, state]);
    setState(next);
    const orderProblem = next.tree && !isSearchTree(next.tree) ? explainTree(next.tree) : undefined;
    setWarning(!!orderProblem);
    setMessage(orderProblem ? `${text} Achtung: ${orderProblem}` : text);
  }
  function fail(error: unknown) { recordCode(12, "Aktion abgelehnt", [error instanceof Error ? error.message : "Aktion nicht möglich", "Baum bleibt unverändert"], "check"); setWarning(true); setMessage(error instanceof Error ? error.message : "Das hat nicht geklappt."); }

  function insert(parent?: number, side?: BranchSide) {
    try { const next = insertBasket(state, parent, side); apply(next, parent === undefined ? `Katze ${state.basket} sitzt jetzt ganz oben.` : `Katze ${state.basket} sitzt jetzt ${sideName(side)} an Katze ${parent}. Im Korb wartet schon die nächste.`); recordCode(12, "Katze einfügen", [`neu ← Knoten(${state.basket}, links = LEER, rechts = LEER)`, parent === undefined ? "Wurzel ← neu" : `Knoten(${parent}).${side === "left" ? "links" : "rechts"} ← neu`, `Korb ← Knoten(${next.basket})`, "Höhen und BF neu berechnen"], "change"); noteTool(12, "insert"); } catch (error) { fail(error); }
  }
  function attach(index: number, parent?: number, side?: BranchSide) {
    const branch = state.inventory[index];
    try { apply(attachInventory(state, index, parent, side), `Der Ast ab Katze ${branch.value} hängt jetzt ${parent === undefined ? "ganz oben" : `${sideName(side)} an Katze ${parent}`}.`); codeAttach(12, branch.value, parent, side); } catch (error) { fail(error); }
  }
  function remove(value: number) {
    const { state: next, orphans } = removeCat(state, value);
    recordCode(12, `Katze ${value} herausnehmen`, [`k ← Knoten(${value})`, "Lege die vorhandenen Kindteilbäume auf die Ablage", "Ersetze k an seinem bisherigen Platz durch LEER", "Höhen und BF neu berechnen", "// In der Werkstatt werden Kinder zunächst nicht automatisch nachgerückt."], "change");
    noteTool(12, "delete");
    apply(next, `Katze ${value} ist in die Transportbox gestiegen.${orphans.length ? ` ${orphans.length === 1 ? `Ihr Ast ab Katze ${orphans[0].value} wartet` : `Ihre Äste ab Katze ${orphans.map(o => o.value).join(" und ")} warten`} auf der Ablage.` : ""}`);
  }
  function swap(first: number, second: number) {
    if (!treeValues(state.tree).includes(first) || !treeValues(state.tree).includes(second)) return;
    codeSwap(12, first, second);
    noteTool(12, "swap");
    apply(swapCats(state, first, second), `Katzen ${first} und ${second} haben die Plätze getauscht.`);
  }
  function rotate(value: number) {
    const rotation = rotateUp(state, value);
    if (!rotation) return;
    codeRotation(12, { pivot: rotation.pivot, lifted: value, shelf: rotation.orphan, direction: rotation.direction }, state.tree!);
    noteTool(12, "rotate");
    setScene(previous => previous + 1);
    apply(rotation.state, `${rotation.direction === "left" ? "Linksrotation" : "Rechtsrotation"}: Katze ${value} ist über Katze ${rotation.pivot} aufgestiegen.${rotation.orphan ? ` Ihr innerer Ast ab Katze ${rotation.orphan.value} wartet auf der Ablage. Setze ihn wieder ein.` : ""}`);
  }

  function search(event: FormEvent) {
    event.preventDefault();
    const target = Number(query);
    if (!Number.isInteger(target) || query.trim() === "") { setWarning(true); setMessage("Gib eine ganze Zahl ein, um eine Katze zu suchen."); return; }
    stopSearch();
    if (!state.tree) { recordCode(12,"Suche im leeren Baum",[`Ziel ← ${target}`,"aktuell ← LEER","gib NICHT GEFUNDEN zurück"],"compare"); setWarning(true); setMessage("Der Kratzbaum ist leer. Hier gibt es noch niemanden zu finden."); return; }
    recordCode(12, "Suche starten", [`Ziel ← ${target}`, "aktuell ← Wurzel"]);
    const result = traceSearch(state.tree, target);
    noteTool(12, "search");
    let index = 0;
    setSearching(true); setWarning(false); setMessage(`Die Suche nach Katze ${target} startet bei der Wurzel …`);
    timer.current = window.setInterval(() => {
      if (index < result.path.length) {
        const value = result.path[index];
        codeVisit(12, value, target);
        setPath(result.path.slice(0, ++index));
        setMessage(value === target ? `Katze ${target} erreicht!` : `${target} ist ${target < value ? "kleiner" : "größer"} als ${value}. Die Suche geht nach ${target < value ? "links" : "rechts"}.`);
        return;
      }
      window.clearInterval(timer.current);
      setSearching(false);
      if (result.found) { setFound(target); setMessage(`Gefunden! Katze ${target} sitzt am Ende des Wegs ${result.path.join(" → ")}. Das waren ${result.path.length} Schritte.`); return; }
      recordCode(12, "Suche ohne Treffer", ["aktuell ← LEER", "gib NICHT GEFUNDEN zurück"], "compare");
      setWarning(true);
      setMessage(treeValues(state.tree).includes(target)
        ? `Sackgasse bei Katze ${result.path.at(-1)}: Katze ${target} sitzt zwar im Baum, aber die Suche findet sie nicht. Die Suchbaumordnung ist verletzt. Tausche die falsch sitzenden Katzen.`
        : state.inventory.some(item => treeValues(item).includes(target))
          ? `Sackgasse bei Katze ${result.path.at(-1)}: Katze ${target} wartet noch auf der Ablage und sitzt gar nicht im Baum.`
          : `Sackgasse bei Katze ${result.path.at(-1)}: Eine Katze ${target} gibt es in diesem Kratzbaum nicht. Hier wäre ihr Platz, falls sie einzieht.`);
    }, 600);
  }

  const [review, setReview] = useState(false);
  // Stars already shown in this visit: the "geschafft" dialog only returns when the result improves.
  const [shownStars, setShownStars] = useState(0);
  function check() {
    stopSearch();
    recordCode(12, "AVL-Baum prüfen", [...ORDER_CODE, ...BALANCE_CODE, "nichtLeer ← Wurzel ≠ LEER", "gültig ← nichtLeer UND ordnung UND balanciert UND Ablage ist leer", "Levelabschluss ← gültig UND Baum ≠ Ausgangsbaum"], "check");
    const imbalance = findImbalance(state.tree);
    const problems = [
      !state.tree && "Der Kratzbaum ist leer.",
      state.inventory.length > 0 && `Auf der Ablage ${state.inventory.length === 1 ? "wartet noch ein Ast" : `warten noch ${state.inventory.length} Äste`}.`,
      state.tree && !isSearchTree(state.tree) && `Die Suchbaumordnung ist verletzt: ${explainTree(state.tree)}`,
      imbalance && `Katze ${imbalance.value} ist aus dem Gleichgewicht: BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${signed(imbalance.rightHeight - imbalance.leftHeight)}. Eine passende Rotation hilft.`,
    ].filter(Boolean) as string[];
    setWarning(problems.length > 0);
    setReview(problems.length > 0);
    // Freies Spiel counts as finished once the player's own changes give a valid AVL tree:
    // "Zurücksetzen" or undoing back to the start tree does not count as a change.
    const changed = !sameTree(state.tree, initial.tree);
    if (!problems.length && changed) {
      const earned = challengePassed(CHALLENGES[12], attempt) ? 2 : 1;
      if (earned > shownStars) { completeLevel(12); setShownStars(earned); }
    }
    setMessage(problems.length ? problems.join(" ") : `Perfekt! Dein Kratzbaum mit ${treeValues(state.tree).length} Katzen ist ein gültiger AVL-Baum: richtig sortiert und überall im Gleichgewicht. Die Katzen schnurren zufrieden.${changed ? "" : " Für den Stern verändere ihn zuerst selbst und prüfe dann erneut."}`);
  }
  function reset() {
    recordCode(12, "Baum zurücksetzen", ["Zustand ← Ausgangszustand", "// Bisheriger Zustand bleibt rückgängig machbar."]);
    stopSearch(); setHistory(previous => [...previous, state]); setState(initial); setScene(previous => previous + 1);
    setWarning(false); setMessage("Der Kratzbaum ist wieder im Ausgangszustand. Mit „Rückgängig“ holst du deinen letzten Stand zurück.");
  }
  function newTree() {
    recordCode(12, "Neuer Baum", ["Zustand ← erzeuge gültigen AVL-Übungsbaum", "Verlauf der Baumzustände ← leere Liste", "Ablage ← leere Liste", "Korb ← neue freie Katze"]);
    stopSearch();
    const next = generateFreeroam(state.seed + 7919);
    setInitial(next); setState(next); setHistory([]); setScene(previous => previous + 1);
    setWarning(false); setMessage("Ein neuer Kratzbaum ist gewachsen. Viel Spaß beim Ausprobieren!");
  }

  const tree = state.tree;
  const imbalance = findImbalance(tree);
  const ordered = !tree || isSearchTree(tree);
  const status = [
    { label: "Ordnung", ok: ordered },
    { label: "Gleichgewicht", ok: !imbalance },
    { label: "Ablage leer", ok: state.inventory.length === 0 },
  ];

  return <LevelScreen pseudocodeEnabled level={12} title="Freies Spiel" tutorialAudioId={"12"} tutorialSteps={steps} wideWorkspace confirmLabel="Prüfen"
    onConfirm={check} confirmDisabled={searching}
    undoDisabled={!history.length || searching} onUndo={() => {
      if (!history.length) return;
      stopSearch(); setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1)); setScene(previous => previous + 1);
      setWarning(false); setMessage("Letzten Schritt rückgängig gemacht.");
    }}
    devBackHref="/tutorial?part=11"
    task={<TaskCard usesBalance level={12} part={0}
      todo={!history.length ? "Verändere den Kratzbaum mit den Werkzeugen unten. Ist er ein gültiger AVL-Baum, klicke auf „Prüfen“."
        : tree && ordered && !imbalance && state.inventory.length === 0 ? "Dein Kratzbaum sieht gut aus. Klicke auf „Prüfen“!" : "Baue einen gültigen AVL-Baum und klicke dann auf „Prüfen“."}
      footer={<>
        <ul className="space-y-1 rounded-xl bg-blush px-[0.8em] py-[0.6em] text-[0.88em]" aria-label="Werkzeuge">
          {TOOL_HELP.map(item => {
            const used = attempt.tools.includes(item.tool);
            return <li key={item.tool} className="flex items-start gap-2">
              <span aria-hidden="true" className={`mt-0.5 flex size-[1.15em] shrink-0 items-center justify-center rounded-full text-[0.75em] font-bold ${used ? "bg-forest text-cream-light" : "border-2 border-forest/35"}`}>{used ? "✓" : ""}</span>
              <span><strong>{item.label}:</strong> {item.help}<span className="sr-only">{used ? " (schon benutzt)" : ""}</span></span>
            </li>;
          })}
          <li className="flex items-start gap-2 pl-[calc(1.15em+0.5rem)]"><span><strong>Ablage:</strong> Ast → freier Platz</span></li>
        </ul>
      </>} />}
    controls={<>
      <form onSubmit={search} className="flex w-full flex-col items-center gap-[max(6px,calc(10*var(--u)))]" role="search" aria-label="Katze suchen">
        <label htmlFor="freeroam-search"><CardHeading>Katze suchen</CardHeading></label>
        <div className="flex w-full gap-[max(8px,calc(16*var(--u)))]">
          <input id="freeroam-search" type="number" min={0} max={999} value={query} onChange={event => setQuery(event.target.value)} placeholder="Katzennummer"
            className="h-[max(40px,calc(56*var(--u)))] min-w-0 flex-1 rounded-[max(12px,calc(18*var(--u)))] border-2 border-transparent bg-[#f0e6dc] px-[0.8em] text-center placeholder:text-ink/50 focus:border-forest focus:outline-none" />
          <button type="submit" disabled={searching} aria-label="Suchen" className={cardIconPrimary}>
            <Search aria-hidden="true" strokeWidth={2.5} className="size-[max(20px,calc(30*var(--u)))]" />
          </button>
        </div>
      </form>
      {path.length > 0 && <p>Weg: {path.join(" → ")}</p>}
      <div className="flex flex-col items-center gap-[max(4px,calc(8*var(--u)))]">
        <p className="font-bold">{treeValues(tree).length} Katzen im Kratzbaum</p>
        <ul className="flex flex-wrap justify-center gap-1.5 text-[0.82em] font-semibold" aria-label="Zustand des Kratzbaums">
          {status.map(item => <li key={item.label} className={`flex items-center gap-1 rounded-full px-2 py-0.5 ${item.ok ? "bg-[#dfe8d0] text-forest" : "bg-[#f7ddc4] text-[#8a4b1f]"}`}><span aria-hidden="true">{item.ok ? "✓" : "!"}</span>{item.label}<span className="sr-only">: {item.ok ? "in Ordnung" : "noch nicht"}</span></li>)}
        </ul>
      </div>
      <CardMessage tone={warning ? "error" : "info"}>{message}</CardMessage>
      <div className="flex flex-wrap justify-center gap-2 text-[0.9em]">
        <button type="button" onClick={reset} disabled={searching} className={cardButtonSmall}><RotateCcw aria-hidden="true" className="size-[1.1em]" />Zurücksetzen</button>
        <button type="button" onClick={newTree} disabled={searching} className={cardButtonSmall}><RefreshCw aria-hidden="true" className="size-[1.1em]" />Neuer Baum</button>
      </div>
    </>}
    side={<>
      <BasketPanel compact />
      <BoxPanel compact />
      <ShelfPanel empty={!state.inventory.length} hint="Übrige Äste landen hier" grow />
    </>}
  >
    <div className="challenge-workspace">
    {review && warning && <ErrorReview key={message} cases={[{tree:state.tree,title:"Dein Kratzbaum",why:message,showBalance:true,shelf:state.inventory[0]}]} retryLabel="Baum bearbeiten" onRetry={()=>setReview(false)} />}
      <div className="challenge-tree">
        <FreeroamScene decorationKey={`${decorationKey}-${initial.seed}`} key={scene} docked state={state} pathValues={path} foundValue={found} locked={searching}
          onInsert={insert} onAttach={attach} onDelete={remove} onSwap={swap} onRotate={rotate}
          onMessage={text => { setWarning(false); setMessage(text); }} />
      </div>
    </div>
  </LevelScreen>;
}
