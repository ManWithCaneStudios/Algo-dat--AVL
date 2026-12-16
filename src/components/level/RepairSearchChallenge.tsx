"use client";
import ErrorReview from "./ErrorReview";
import { recordCode, codeVisit, codeSwap, ORDER_CODE } from "@/lib/pseudocode";

import { useId, useEffect, useState } from "react";
import { isSearchTree, swapTreeValues, traceSearch, type TreeNode } from "@/lib/search-tree";
import { completeLevel, noteMistake, noteSwap } from "@/lib/progress";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import SearchTree from "./SearchTree";
import TreeCategoryChallenge from "./TreeCategoryChallenge";
import TaskCard from "./TaskCard";
import { CardHeading, CardMessage, cardButton, cardPrimary } from "./ControlCard";

const steps = (target: number) => [
  "Die Katzen wurden bereits in Suchbäumen einsortiert. Trotzdem kommt es noch vor, dass eine Katze nicht gefunden werden kann, obwohl sie sich im Baum befindet. Offenbar haben sich beim Aufbau Fehler eingeschlichen.",
  `Suche Katze ${target}, indem du auf „Suchen“ klickst und dem animierten Suchpfad folgst. Die Suche beginnt bei der Wurzel: Ist die gesuchte Zahl kleiner, geht sie nach links, ist sie größer, nach rechts.`,
  "Wenn die Suche fehlschlägt, untersuche den Baum und finde heraus, welche Katzen falsch sitzen. Nach der ersten Suche kannst du eine Katze auf eine andere ziehen, um ihre Plätze zu tauschen. Die Äste bleiben dabei stehen. Alternativ kannst du die beiden Katzen nacheinander anklicken.",
  "Korrigiere so die Positionen, bis die Regeln des binären Suchbaums wieder erfüllt sind. Klicke erneut auf „Suchen“, um deinen Tausch zu überprüfen. Mit „Rückgängig“ kannst du einen Tausch zurücknehmen.",
  "Die Aufgabe ist gelöst, wenn die gesuchte Katze gefunden wird und die Suchbaumordnung im gesamten Baum stimmt. Schau deshalb nicht nur auf den Suchpfad, sondern prüfe alle Katzen!",
];
type Status = "idle" | "searching" | "returning" | "failed" | "invalid" | "found";

export default function RepairSearchChallenge() {
  const { repairChallenge } = useTutorialExercises();
  const decorationKey = useId();
  const [tree, setTree] = useState(repairChallenge.tree);
  const [history, setHistory] = useState<TreeNode[]>([]);
  const [path, setPath] = useState<number[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [hasSearched, setHasSearched] = useState(false);
  const [selected, setSelected] = useState<number>();
  const [message, setMessage] = useState(`Klicke auf „Suchen“ und beobachte den Weg zu Katze ${repairChallenge.target}.`);
  const [scene, setScene] = useState(0);
  const [nextLevel, setNextLevel] = useState(false);
  const running = status === "searching" || status === "returning";
  const canSwap = hasSearched && !running && status !== "found";
  const target = repairChallenge.target;

  useEffect(() => {
    if (status !== "searching") return;
    const result = traceSearch(tree, target);
    let index = 0;
    const timer = window.setInterval(() => {
      if (index < result.path.length) {
        const value = result.path[index];
        codeVisit(2, value, target);
        setPath(result.path.slice(0, ++index));
        setMessage(value === target ? `Katze ${target} erreicht!` : `${target} ist ${target < value ? "kleiner" : "größer"} als ${value}. Die Suche geht nach ${target < value ? "links" : "rechts"}.`);
      } else {
        window.clearInterval(timer);
        setHasSearched(true);
        // The very first search is meant to fail; only searches after a swap can be mistakes.
        const swapped = tree !== repairChallenge.tree;
        if(result.found) recordCode(2,"Suchbaumordnung prüfen",[...ORDER_CODE, `ordnung ← ${isSearchTree(tree)?"wahr":"falsch"}`],"check");
        if (!result.found) {
          if (swapped) noteMistake(2);
          recordCode(2, "Suche endet am leeren Platz", ["aktuell ← LEER", "Ergebnis ← NICHT GEFUNDEN", `Animation.zurückZu(Knoten(${result.path.at(-2) ?? result.path[0]}))`, "gib Ergebnis zurück"], "compare");
          setStatus("returning");
          if (result.path.length > 1) setPath(result.path.slice(0, -1));
          setMessage(`Sackgasse bei Katze ${result.path.at(-1)}: Der nächste Platz ist leer.${result.path.length > 1 ? ` Die Markierung läuft zurück zu Katze ${result.path.at(-2)}.` : ""}`);
        } else if (!isSearchTree(tree)) {
          if (swapped) noteMistake(2);
          setStatus("invalid");
          setMessage(`Katze ${target} gefunden! Aber an anderer Stelle ist die Suchbaumordnung noch verletzt. Prüfe den ganzen Baum und tausche weiter.`);
        } else {
          completeLevel(2);
          setStatus("found");
          setMessage(`Geschafft! Katze ${target} wurde gefunden und die Suchbaumordnung stimmt. Der Suchpfad führt jetzt zum richtigen Ziel.`);
        }
      }
    }, 650);
    return () => window.clearInterval(timer);
  }, [status, tree, target, repairChallenge.tree]);

  useEffect(() => {
    if (status !== "returning") return;
    const timer = window.setTimeout(() => {
      setStatus("failed");
      setMessage(`Katze ${target} wurde nicht gefunden. Die Markierung ist einen Schritt zurückgegangen. Tausche zwei Katzen, um die Suchbaumordnung wiederherzustellen, und suche erneut.`);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [status, target]);

  function swap(first: number, second: number) {
    if (!canSwap || first === second) return;
    codeSwap(2, first, second);
    noteSwap(2);
    setHistory(previous => [...previous, tree]);
    setTree(swapTreeValues(tree, first, second));
    setPath([]);
    setSelected(undefined);
    setStatus("idle");
    setScene(previous => previous + 1);
    setMessage(`Katzen ${first} und ${second} getauscht. Klicke auf „Suchen“, um den neuen Weg zu prüfen.`);
  }

  function reset() {
    recordCode(2, "Aufgabe zurücksetzen", ["Baum ← Ausgangsbaum", "Tauschverlauf ← leere Liste", "Pfad ← leere Liste", "Auswahl ← LEER", "Suchstatus ← bereit"]);
    setTree(repairChallenge.tree); setHistory([]); setPath([]); setStatus("idle");
    setHasSearched(false); setSelected(undefined); setScene(previous => previous + 1);
    setMessage(`Klicke auf „Suchen“ und beobachte den Weg zu Katze ${target}.`);
  }

  function search() {
    recordCode(2, "Suche starten", [`Ziel ← ${target}`, "aktuell ← Wurzel"]);
    setPath([]); setSelected(undefined); setScene(previous => previous + 1); setStatus("searching"); setMessage("Die Suche startet bei der Wurzel …");
  }

  if (nextLevel) return <TreeCategoryChallenge />;

  return <LevelScreen onLevelContinue={status === "found" ? () => setNextLevel(true) : undefined} pseudocodeEnabled level={2} title="Suchen & Tauschen" tutorialAudioId={"2"} tutorialSteps={steps(target)} wideWorkspace
    hideConfirm
    undoDisabled={running || history.length === 0}
    onUndo={() => {
      if (running || !history.length) return;
      setTree(history[history.length - 1]); setHistory(previous => previous.slice(0, -1));
      setPath([]); setSelected(undefined); setStatus("idle"); setScene(previous => previous + 1);
      setMessage("Letzten Tausch rückgängig gemacht. Prüfe den Baum mit „Suchen“.");
    }}
    devBackHref="/tutorial?part=1.3" onDevSkip={() => setNextLevel(true)}
    task={<TaskCard level={2} part={0} title="Suchen & Tauschen"
      todo={status === "found" ? "Geschafft! Die Suche findet die Katze wieder. Weiter zu Level 3."
        : running ? "Beobachte, welchen Weg die Suche nimmt."
          : !hasSearched ? <>Klicke auf „Suchen“ und beobachte den Weg zu Katze <strong>{target}</strong>.</>
            : status === "idle" ? "Prüfe deinen Tausch mit „Suchen“."
              : "Finde die Katzen, die falsch sitzen, und tausche sie: Ziehe eine Katze auf die andere."}
      rule="Die Suche geht bei kleineren Zahlen nach links, bei größeren nach rechts. Sitzt eine Katze falsch, verläuft sie sich."
      tips={["Statt zu ziehen kannst du zwei Katzen auch nacheinander anklicken.", "Für die Challenge zählt jeder Tausch, auch ein zurückgenommener."]} />}
    controls={<>
      <CardHeading>Gesuchte Katze: {target}</CardHeading>
      <button type="button" disabled={running} onClick={search} className={`${cardPrimary} w-[max(180px,calc(240*var(--u)))]`}>Suchen</button>
      <div className="w-full">
        <p className="font-bold">Suchpfad</p>
        <p className="mt-[max(4px,calc(8*var(--u)))] rounded-[max(10px,calc(14*var(--u)))] bg-[#f0e6dc] px-3 py-[max(6px,calc(10*var(--u)))]">{path.length ? path.join(" → ") : "Noch kein Suchpfad"}</p>
      </div>
      <CardMessage tone={status === "failed" || status === "invalid" ? "error" : status === "found" ? "success" : "info"}>{message}</CardMessage>
      {status === "found" && <div className="flex flex-wrap justify-center gap-2">
        <button type="button" onClick={() => setNextLevel(true)} className={cardPrimary}>Weiter zu Level 3</button>
        <button type="button" onClick={reset} className={cardButton}>Aufgabe wiederholen</button>
      </div>}
    </>}
  >
    <div className="challenge-workspace">
    {(status === "invalid" || (status === "failed" && tree !== repairChallenge.tree)) && <ErrorReview key={message} cases={[{tree,title:"Die Suche funktioniert noch nicht",why:message}]} retryLabel="Tausch korrigieren" onRetry={()=>setStatus("idle")} />}
      <div className="challenge-tree">
        <SearchTree decorationKey={decorationKey} key={scene} tree={tree} pathValues={path}
          selectedValues={selected !== undefined ? [selected] : path.length ? [path[path.length - 1]] : []}
          interactionDisabled={!canSwap}
          onSwapNodes={canSwap ? swap : undefined}
          onSelectNode={value => {
            if (!canSwap) return;
            if (selected === value) setSelected(undefined);
            else if (selected !== undefined) swap(selected, value);
            else { setSelected(value); setMessage(`Katze ${value} ausgewählt. Wähle ihre Tauschpartnerin oder ziehe sie auf eine andere Katze.`); }
          }} />
      </div>
    </div>
  </LevelScreen>;
}
