"use client";

import { useState } from "react";
import Link from "next/link";
import { getSearchPath } from "@/lib/search-tree";
import { completeLevel, noteMistake } from "@/lib/progress";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import SearchTree from "./SearchTree";
import RepairSearchChallenge from "./RepairSearchChallenge";
import TaskCard from "./TaskCard";
import { CardHeading, CardMessage, cardPrimary, TreeProgress } from "./ControlCard";

const steps = [
  "Die Katzen sind nun ordentlich einsortiert. Jetzt müssen wir lernen, sie schnell wiederzufinden. Suche die vorgegebene Zahl im Suchbaum und folge dabei dem richtigen Pfad.",
  "Jetzt wirst du versuchen, eine bestimmte Katze so zu finden, wie es auch ein Computer tun würde. Dazu gehst du Schritt für Schritt durch den Suchbaum. Beginne bei der Wurzel, also der obersten Katze.",
  "Bei jedem Knoten entscheidest du, ob du nach links oder nach rechts weitergehen musst: Ist die gesuchte Zahl kleiner als die aktuelle Zahl, gehst du zum linken Kind. Ist sie größer, gehst du zum rechten Kind. Sind beide Zahlen gleich, hast du die Katze gefunden und die Suche endet.",
  "Wähle die Katzen auf deinem Weg in der richtigen Reihenfolge aus. Am Ziel klickst du auf „Nächster Baum“, beim letzten Baum auf „Pfad prüfen“. Erst dann prüfen wir den gesamten Pfad. Falls du falsch abgebogen bist, kannst du mit „Rückgängig“ einen Schritt zurücknehmen.",
];
const buttonClass = "rounded-2xl border-2 border-line bg-cream-light px-6 py-3 text-lg font-bold transition hover:border-forest hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest";

export default function SearchPathChallenge() {
  const { pathChallenges } = useTutorialExercises();
  const [round, setRound] = useState(0);
  const [path, setPath] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [nextLevel, setNextLevel] = useState(false);
  const { tree, target } = pathChallenges[round];
  const expectedPath = getSearchPath(tree, target);
  const found = path.length === expectedPath.length && path.every((value, index) => value === expectedPath[index]);
  const current = path.at(-1);
  const checkLabel = round === pathChallenges.length - 1 ? "Pfad prüfen" : "Nächster Baum";

  function select(value: number) {
    if (complete) return;
    setPath(previous => [...previous, value]);
    setError("");
  }

  function confirm() {
    if (!path.length || complete) return;
    if (!found) {
      noteMistake(1);
      const mismatch = path.findIndex((value, index) => value !== expectedPath[index]);
      if (path[0] !== tree.value) setError(`Die Suche muss bei der Wurzel ${tree.value} beginnen. Dein Pfad startet bei ${path[0]}.`);
      else if (mismatch >= expectedPath.length) setError(`Bei Katze ${target} ist die Zahl gefunden. Danach endet die Suche; weitere Schritte gehören nicht zum Suchpfad.`);
      else if (mismatch > 0) {
        const previous = expectedPath[mismatch - 1];
        setError(`Nach Katze ${previous} bist du zu ${path[mismatch]} gegangen. ${target} ist ${target < previous ? "kleiner" : "größer"} als ${previous}: Als Nächstes kommt das ${target < previous ? "linke" : "rechte"} Kind ${expectedPath[mismatch]}.`);
      } else setError(`Dein Pfad endet zu früh bei ${current}. Die gesuchte Katze ${target} wurde noch nicht erreicht.`);
      return;
    }
    if (round === pathChallenges.length - 1) { completeLevel(1); setComplete(true); }
    else { setRound(previous => previous + 1); setPath([]); setError(""); }
  }

  if (nextLevel) return <RepairSearchChallenge />;

  return (
    <LevelScreen level={1} title="Suchpfad" tutorialSteps={steps} wideWorkspace
      devBackHref="/tutorial?part=1.2" onDevSkip={() => setNextLevel(true)}
      onUndo={() => { setPath(previous => previous.slice(0, -1)); setError(""); }}
      undoDisabled={path.length === 0 || complete}
      hideConfirm
      task={<TaskCard level={1} part={2} title="Suchpfad verfolgen"
        todo={complete ? "Level 1 geschafft! Weiter zu Level 2." : <>Suche Katze <strong>{target}</strong>: Klicke den Weg von der Wurzel bis zu ihr an, dann „{checkLabel}“.</>}
        rule="kleiner → links · größer → rechts · gleich → gefunden"
        tips={["„Rückgängig“ nimmt den letzten Schritt zurück."]} />}
      controls={<>
        <TreeProgress current={complete ? pathChallenges.length : round + 1} total={pathChallenges.length} />
        {complete ? <p role="status">Alle Suchpfade gefunden!</p> : <>
          <div role="status" aria-atomic="true">
            <CardHeading>Gesuchte Katze: {target}</CardHeading>
            <p className="mt-1">{current === undefined ? "Klicke den Suchpfad an. Starte bei der Wurzel." : <>Dein Pfad: {path.join(" → ")}</>}</p>
          </div>
          {error && <CardMessage tone="error">{error}</CardMessage>}
          <button type="button" disabled={path.length === 0} onClick={confirm} className={`${cardPrimary} w-[max(180px,calc(240*var(--u)))]`}>{checkLabel}</button>
        </>}
      </>}
    >
      <div className="challenge-workspace">
        {complete ? <div className="challenge-result text-center" role="status">
          <p className="text-5xl" aria-hidden="true">✓</p>
          <h2 className="text-3xl font-extrabold">Level 1 abgeschlossen!</h2>
          <p>Du erkennst Suchbäume, findest falsch platzierte Katzen und verfolgst den Suchalgorithmus von der Wurzel bis zum Ziel.</p>
          <button type="button" className={buttonClass} onClick={() => setNextLevel(true)}>Weiter zu Level 2</button>
          <button type="button" className={buttonClass} onClick={() => { setRound(0); setPath([]); setError(""); setComplete(false); }}>1.3 wiederholen</button>
          <Link href="/kapitel" className={buttonClass}>Zur Levelauswahl</Link>
        </div> : <div className="challenge-tree" key={round}>
          <SearchTree tree={tree} onSelectNode={select} pathValues={path} selectedValue={current} />
        </div>}
      </div>
    </LevelScreen>
  );
}
