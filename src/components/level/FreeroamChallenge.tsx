"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { RefreshCw, RotateCcw, Search } from "lucide-react";
import { explainTree, findImbalance, isSearchTree, traceSearch } from "@/lib/search-tree";
import type { BranchSide } from "@/lib/rotation";
import { attachInventory, generateFreeroam, insertBasket, removeCat, rotateUp, swapCats, treeValues, type FreeroamState } from "@/lib/freeroam";
import { completeLevel } from "@/lib/progress";
import { useTutorialExercises } from "./TutorialExercises";
import LevelScreen from "./LevelScreen";
import FreeroamScene from "./FreeroamScene";

const steps = [
  "Geschafft, die Katzen haben ihr Zuhause gefunden! Ab jetzt bist du selbst für den Kratzbaum verantwortlich. Hier gibt es keine festen Aufgaben mehr: Zeig, was du gelernt hast.",
  "Einfügen: Im Katzenkorb wartet immer eine neue Katze, die ein Zuhause sucht. Ziehe sie auf einen freien Platz (+). Löschen: Muss eine Katze ausziehen, ziehst du sie in die Transportbox. Ihre Äste landen dann auf der Ablage.",
  "Suchen: Über die Lupe gibst du eine Zahl ein, und die Suche zeigt dir den Weg durch den Baum. Rotieren: Ziehe eine Katze schräg nach oben auf ihren Elternknoten, genau wie in den letzten Leveln. Ihr innerer Ast wartet danach auf der Ablage.",
  "Tauschen: Ziehe eine Katze auf eine andere. Alles geht auch per Klick: erst auswählen, dann Partnerkatze, freien Platz oder Transportbox anklicken. Mit Pfeil nach oben drehst du eine ausgewählte Katze.",
  "Äste auf der Ablage ziehst du als Ganzes an einen freien Platz. Mit „Rückgängig“, „Zurücksetzen“ und „Neuer Baum“ kannst du jederzeit neu anfangen. „Prüfen“ sagt dir, ob dein Kratzbaum ein gültiger AVL-Baum ist.",
  "Und denk daran: Reihenfolge beachten, Gleichgewicht prüfen, rechtzeitig drehen. Dann ist jeder Kratzbaum ein sicheres Zuhause.",
];
const sideName = (side?: BranchSide) => side === "left" ? "links" : "rechts";

export default function FreeroamChallenge() {
  const { freeroamSeed } = useTutorialExercises();
  const [initial, setInitial] = useState(() => generateFreeroam(freeroamSeed));
  const [state, setState] = useState<FreeroamState>(initial);
  const [history, setHistory] = useState<FreeroamState[]>([]);
  const [message, setMessage] = useState("Probiere alles aus: einfügen, löschen, suchen, drehen und tauschen.");
  const [warning, setWarning] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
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
  function fail(error: unknown) { setWarning(true); setMessage(error instanceof Error ? error.message : "Das hat nicht geklappt."); }

  function insert(parent?: number, side?: BranchSide) {
    try { apply(insertBasket(state, parent, side), parent === undefined ? `Katze ${state.basket} sitzt jetzt ganz oben.` : `Katze ${state.basket} sitzt jetzt ${sideName(side)} an Katze ${parent}. Im Korb wartet schon die nächste.`); } catch (error) { fail(error); }
  }
  function attach(index: number, parent?: number, side?: BranchSide) {
    const branch = state.inventory[index];
    try { apply(attachInventory(state, index, parent, side), `Der Ast ab Katze ${branch.value} hängt jetzt ${parent === undefined ? "ganz oben" : `${sideName(side)} an Katze ${parent}`}.`); } catch (error) { fail(error); }
  }
  function remove(value: number) {
    const { state: next, orphans } = removeCat(state, value);
    apply(next, `Katze ${value} ist in die Transportbox gestiegen.${orphans.length ? ` ${orphans.length === 1 ? `Ihr Ast ab Katze ${orphans[0].value} wartet` : `Ihre Äste ab Katze ${orphans.map(o => o.value).join(" und ")} warten`} auf der Ablage.` : ""}`);
  }
  function swap(first: number, second: number) {
    if (!treeValues(state.tree).includes(first) || !treeValues(state.tree).includes(second)) return;
    apply(swapCats(state, first, second), `Katzen ${first} und ${second} haben die Plätze getauscht.`);
  }
  function rotate(value: number) {
    const rotation = rotateUp(state, value);
    if (!rotation) return;
    setScene(previous => previous + 1);
    apply(rotation.state, `${rotation.direction === "left" ? "Linksrotation" : "Rechtsrotation"}: Katze ${value} ist über Katze ${rotation.pivot} aufgestiegen.${rotation.orphan ? ` Ihr innerer Ast ab Katze ${rotation.orphan.value} wartet auf der Ablage. Setze ihn wieder ein.` : ""}`);
  }

  function search(event: FormEvent) {
    event.preventDefault();
    const target = Number(query);
    if (!Number.isInteger(target) || query.trim() === "") { setWarning(true); setMessage("Gib eine ganze Zahl ein, um eine Katze zu suchen."); return; }
    stopSearch();
    if (!state.tree) { setWarning(true); setMessage("Der Kratzbaum ist leer. Hier gibt es noch niemanden zu finden."); return; }
    const result = traceSearch(state.tree, target);
    let index = 0;
    setSearching(true); setWarning(false); setMessage(`Die Suche nach Katze ${target} startet bei der Wurzel …`);
    timer.current = window.setInterval(() => {
      if (index < result.path.length) {
        const value = result.path[index];
        setPath(result.path.slice(0, ++index));
        setMessage(value === target ? `Katze ${target} erreicht!` : `${target} ist ${target < value ? "kleiner" : "größer"} als ${value}. Die Suche geht nach ${target < value ? "links" : "rechts"}.`);
        return;
      }
      window.clearInterval(timer.current);
      setSearching(false);
      if (result.found) { setFound(target); setMessage(`Gefunden! Katze ${target} sitzt am Ende des Wegs ${result.path.join(" → ")}. Das waren ${result.path.length} Schritte.`); return; }
      setWarning(true);
      setMessage(treeValues(state.tree).includes(target)
        ? `Sackgasse bei Katze ${result.path.at(-1)}: Katze ${target} sitzt zwar im Baum, aber die Suche findet sie nicht. Die Suchbaumordnung ist verletzt. Tausche die falsch sitzenden Katzen.`
        : state.inventory.some(item => treeValues(item).includes(target))
          ? `Sackgasse bei Katze ${result.path.at(-1)}: Katze ${target} wartet noch auf der Ablage und sitzt gar nicht im Baum.`
          : `Sackgasse bei Katze ${result.path.at(-1)}: Eine Katze ${target} gibt es in diesem Kratzbaum nicht. Hier wäre ihr Platz, falls sie einzieht.`);
    }, 600);
  }

  function check() {
    stopSearch();
    const imbalance = findImbalance(state.tree);
    const problems = [
      !state.tree && "Der Kratzbaum ist leer.",
      state.inventory.length > 0 && `Auf der Ablage ${state.inventory.length === 1 ? "wartet noch ein Ast" : `warten noch ${state.inventory.length} Äste`}.`,
      state.tree && !isSearchTree(state.tree) && `Die Suchbaumordnung ist verletzt: ${explainTree(state.tree)}`,
      imbalance && `Katze ${imbalance.value} ist aus dem Gleichgewicht: BF = ${imbalance.rightHeight} − ${imbalance.leftHeight} = ${imbalance.rightHeight - imbalance.leftHeight}. Eine passende Rotation hilft.`,
    ].filter(Boolean) as string[];
    setWarning(problems.length > 0);
    // Freies Spiel counts as finished once the player built (changed) a valid AVL tree.
    if (!problems.length && history.length) completeLevel(12);
    setMessage(problems.length ? problems.join(" ") : `Perfekt! Dein Kratzbaum mit ${treeValues(state.tree).length} Katzen ist ein gültiger AVL-Baum: richtig sortiert und überall im Gleichgewicht. Die Katzen schnurren zufrieden.`);
  }
  function reset() {
    stopSearch(); setHistory(previous => [...previous, state]); setState(initial); setScene(previous => previous + 1);
    setWarning(false); setMessage("Der Kratzbaum ist wieder im Ausgangszustand. Mit „Rückgängig“ holst du deinen letzten Stand zurück.");
  }
  function newTree() {
    stopSearch();
    const next = generateFreeroam(state.seed + 7919);
    setInitial(next); setState(next); setHistory([]); setScene(previous => previous + 1);
    setWarning(false); setMessage("Ein neuer Kratzbaum ist gewachsen. Viel Spaß beim Ausprobieren!");
  }

  const tree = state.tree;
  const imbalance = findImbalance(tree);
  const ordered = !tree || isSearchTree(tree);
  const status = [
    { label: "Suchbaum-Ordnung", ok: ordered },
    { label: "Gleichgewicht", ok: !imbalance },
    { label: "Ablage leer", ok: state.inventory.length === 0 },
  ];

  return <LevelScreen level={12} title="Freies Spiel" tutorialSteps={steps} wideWorkspace confirmLabel="Prüfen"
    onConfirm={check} confirmDisabled={searching}
    undoDisabled={!history.length || searching} onUndo={() => {
      if (!history.length) return;
      stopSearch(); setState(history[history.length - 1]); setHistory(previous => previous.slice(0, -1)); setScene(previous => previous + 1);
      setWarning(false); setMessage("Letzten Schritt rückgängig gemacht.");
    }}
    devBackHref="/tutorial?part=11"
    task={<div className="space-y-3 text-sm leading-relaxed">
      <p className="text-base font-extrabold">12 · Dein eigener Kratzbaum</p>
      <ul className="space-y-1 rounded-xl bg-blush p-3">
        <li><strong>Einfügen:</strong> Katze aus dem Korb auf einen freien Platz (+) ziehen</li>
        <li><strong>Löschen:</strong> Katze in die Transportbox ziehen</li>
        <li><strong>Suchen:</strong> Lupe, Zahl eingeben</li>
        <li><strong>Drehen:</strong> Katze schräg nach oben auf ihren Elternknoten ziehen</li>
        <li><strong>Tauschen:</strong> Katze auf eine andere Katze ziehen</li>
        <li><strong>Ablage:</strong> Ast an einen freien Platz ziehen</li>
      </ul>
      <ul className="space-y-1" aria-label="Zustand des Kratzbaums">
        {status.map(item => <li key={item.label} className="flex items-center gap-2"><span aria-hidden="true" className={`inline-flex size-5 items-center justify-center rounded-full text-xs font-bold ${item.ok ? "bg-forest text-cream-light" : "bg-[#f7ddc4] text-[#8a4b1f]"}`}>{item.ok ? "✓" : "!"}</span>{item.label}: {item.ok ? "in Ordnung" : "noch nicht"}</li>)}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={reset} disabled={searching} className="inline-flex items-center gap-1.5 rounded-xl border border-forest px-3 py-1.5 font-bold text-forest hover:bg-sage-light disabled:opacity-50"><RotateCcw aria-hidden="true" className="size-4" />Zurücksetzen</button>
        <button type="button" onClick={newTree} disabled={searching} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 font-bold text-cream-light hover:bg-forest-dark disabled:opacity-50"><RefreshCw aria-hidden="true" className="size-4" />Neuer Baum</button>
      </div>
      <p className="text-xs">Klick-Alternative: Katze, Korb oder Ast auswählen, dann Ziel anklicken. Pfeil nach oben dreht eine ausgewählte Katze.</p>
    </div>}
  >
    <div className="challenge-workspace">
      <div className="flex flex-wrap items-center justify-center gap-3 text-center">
        <p className="text-lg font-extrabold">{treeValues(tree).length} Katzen im Kratzbaum</p>
        {searchOpen
          ? <form onSubmit={search} className="flex items-center gap-2" role="search">
            <label className="sr-only" htmlFor="freeroam-search">Gesuchte Katze</label>
            <input id="freeroam-search" autoFocus type="number" min={0} max={999} value={query} onChange={event => setQuery(event.target.value)} placeholder="Zahl" className="w-24 rounded-xl border-2 border-line bg-white px-3 py-1.5 text-base focus:border-forest focus:outline-none" />
            <button type="submit" disabled={searching} className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3 py-1.5 font-bold text-cream-light hover:bg-forest-dark disabled:opacity-50"><Search aria-hidden="true" className="size-4" />Suchen</button>
          </form>
          : <button type="button" onClick={() => setSearchOpen(true)} aria-label="Katze suchen" className="inline-flex items-center gap-1.5 rounded-xl border-2 border-line bg-cream-light px-3 py-1.5 font-bold hover:bg-white"><Search aria-hidden="true" className="size-5" />Suchen</button>}
        {path.length > 0 && <p className="w-full text-sm">Weg: {path.join(" → ")}</p>}
      </div>
      {/* Keep clear of the help and code buttons that reach into the wide workspace on large screens. */}
      <div className="challenge-tree lg:mr-[calc(60*var(--u))]">
        <FreeroamScene key={scene} state={state} pathValues={path} foundValue={found} locked={searching}
          onInsert={insert} onAttach={attach} onDelete={remove} onSwap={swap} onRotate={rotate}
          onMessage={text => { setWarning(false); setMessage(text); }} />
      </div>
      <div className={`rounded-2xl border px-4 py-3 text-center text-sm ${warning ? "border-amber-700/30 bg-[#fff0d6]" : "border-line bg-cream-light"}`} role="status" aria-atomic="true">
        <p>{message}</p>
      </div>
    </div>
  </LevelScreen>;
}
