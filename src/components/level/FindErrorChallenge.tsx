"use client";

import { useState } from "react";
import { findTreeErrors } from "@/lib/search-tree";
import { noteMistake } from "@/lib/progress";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import SearchTree from "./SearchTree";
import SearchPathChallenge from "./SearchPathChallenge";
import TaskCard from "./TaskCard";
import { CardHeading, cardPrimary, TreeProgress } from "./ControlCard";

const steps = [
  "Gut gemacht! Jetzt wissen die Katzen schon besser, wie ein binärer Suchbaum aussehen muss. Allerdings passieren beim Einordnen noch immer Fehler. Manchmal landet eine Katze an der falschen Stelle und bringt die Ordnung des gesamten Suchbaums durcheinander.",
  "Die Katzen haben versucht, einige Suchbäume selbst aufzubauen, aber dabei sind ihnen Fehler unterlaufen. Untersuche jeden Baum genau und überprüfe, ob alle Knoten die Regeln eines binären Suchbaums erfüllen. Hilf den Katzen, indem du die fehlerhaften Knoten anklickst. Es können auch mehrere sein.",
  "Denke auch an die Vorfahren: Die Suchbaumregel gilt für den gesamten linken und rechten Teilbaum. Markiere alle falsch platzierten Katzen. Ein erneuter Klick wählt eine Katze wieder ab.",
  "Mit „Nächster Baum“ übernimmst du deine Auswahl; beim letzten Baum heißt der Knopf „Auswahl übernehmen“. Nach fünf Bäumen prüfst du deine Antworten mit „Bestätigen“. Mit „Rückgängig“ kannst du deine Auswahl korrigieren.",
];
const buttonClass = "rounded-2xl border-2 border-line bg-cream-light px-6 py-3 text-lg font-bold transition hover:border-forest hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest";

export default function FindErrorChallenge() {
  const { errorTrees } = useTutorialExercises();
  const [answers, setAnswers] = useState<number[][]>([]);
  const [phase, setPhase] = useState<"answering" | "review" | "complete">("answering");
  const [nextTask, setNextTask] = useState(false);
  const [selection, setSelection] = useState<number[]>([]);
  const [history, setHistory] = useState<number[][]>([]);
  const finished = answers.length === errorTrees.length;
  const current = Math.min(answers.length, errorTrees.length - 1);
  function isCorrect(values: number[], index: number) {
    const expected = errorTrees[index].wrongValues;
    return values.length === expected.length && expected.every(value => values.includes(value));
  }
  const correct = answers.filter(isCorrect).length;

  function toggle(value: number) {
    setHistory(previous => [...previous, selection]);
    setSelection(previous => previous.includes(value) ? previous.filter(item => item !== value) : [...previous, value]);
  }

  function undo() {
    if (history.length) {
      setSelection(history[history.length - 1]);
      setHistory(previous => previous.slice(0, -1));
    } else if (answers.length) {
      setSelection(answers[answers.length - 1]);
      setAnswers(previous => previous.slice(0, -1));
    }
    setPhase("answering");
  }

  function reset() {
    setAnswers([]);
    setSelection([]);
    setHistory([]);
    setPhase("answering");
  }

  if (nextTask) return <SearchPathChallenge />;

  return (
    <LevelScreen level={1} title="Fehler finden" tutorialSteps={steps} wideWorkspace
      devBackHref="/tutorial?part=1.1" onDevSkip={() => setNextTask(true)}
      onUndo={undo}
      undoDisabled={(answers.length === 0 && history.length === 0) || phase === "complete"}
      onConfirm={() => {
        if (!finished || phase !== "answering") return;
        if (correct < errorTrees.length) noteMistake(1);
        setPhase(correct === errorTrees.length ? "complete" : "review");
      }}
      confirmDisabled={!finished || phase !== "answering"}
      task={<TaskCard level={1} part={1} title="Fehler finden"
        todo={phase === "complete" ? "Alle Fehler gefunden! Weiter zu 1.3." : phase === "review" ? "Lies die Erklärungen und versuche es noch einmal." : finished ? "Prüfe deine Auswahl mit „Bestätigen“." : <>Klicke alle Katzen an, die falsch sitzen. Dann „{current === errorTrees.length - 1 ? "Auswahl übernehmen" : "Nächster Baum"}“.</>}
        rule="Prüfe auch die Vorfahren: Die Regel gilt für den ganzen Teilbaum."
        tips={["Ein zweiter Klick wählt eine Katze wieder ab.", "Es können auch mehrere Katzen falsch sitzen."]} />}
      controls={<>
        <TreeProgress current={Math.min(answers.length + 1, errorTrees.length)} total={errorTrees.length} />
        {phase === "answering" && !finished && <>
          <div role="status" aria-atomic="true">
            <CardHeading>{selection.length > 1 ? "Ausgewählte Katzen" : "Ausgewählte Katze"}</CardHeading>
            <p className="mt-1">{selection.length ? selection.join(", ") : "Noch keine Katze ausgewählt"}</p>
          </div>
          <button type="button" disabled={selection.length === 0} className={`${cardPrimary} w-[max(180px,calc(240*var(--u)))]`}
            onClick={() => { if (selection.length) { setAnswers(previous => [...previous, selection]); setSelection([]); setHistory([]); } }}>
            {current === errorTrees.length - 1 ? "Auswahl übernehmen" : "Nächster Baum"}
          </button>
        </>}
        {phase === "answering" && finished && <p role="status">Alle fünf Bäume sind bearbeitet. Prüfe deine Auswahl mit „Bestätigen“.<span className="mt-1 block text-[0.85em] text-ink/70">Mit „Rückgängig“ kannst du deine letzte Auswahl korrigieren.</span></p>}
        {phase === "review" && <p role="status">{correct} von 5 richtig. Die Erklärungen stehen beim Baum.</p>}
        {phase === "complete" && <p role="status">Alle Fehler gefunden!</p>}
      </>}
    >
      <div className="challenge-workspace">
        {phase === "answering" ? <>
          <div className="challenge-tree" key={current}>
            <SearchTree tree={errorTrees[current].tree}
              onSelectNode={finished ? undefined : toggle}
              selectedValues={finished ? answers[current] : selection} />
          </div>
        </> : phase === "review" ? <div className="challenge-result" role="status">
          <h2 className="text-2xl font-extrabold">{correct} von 5 richtig</h2>
          <p>Diese Katzen haben sich verirrt:</p>
          <ul className="space-y-3">{errorTrees.map(({ tree, wrongValues }, i) => !isCorrect(answers[i], i) &&
            <li key={i} className="rounded-xl bg-blush p-3"><strong>Baum {i + 1}: {wrongValues.length === 1 ? "Katze" : "Katzen"} {wrongValues.join(", ")}.</strong> Gewählt: {answers[i].join(", ")}. {findTreeErrors(tree).map(error => error.explanation).join(" ")}</li>
          )}</ul>
          <button type="button" className={buttonClass} onClick={reset}>Noch einmal versuchen</button>
          <p className="text-sm">Oder korrigiere deine Auswahl mit „Rückgängig“.</p>
        </div> : <div className="challenge-result text-center" role="status">
          <p className="text-5xl" aria-hidden="true">✓</p>
          <h2 className="text-3xl font-extrabold">Alle Fehler gefunden!</h2>
          <p>Du hast in allen fünf Bäumen alle falsch platzierten Katzen erkannt.</p>
          <p className="rounded-2xl bg-blush p-5">1.2 · Fehler finden abgeschlossen</p>
          <button type="button" className={`${buttonClass} bg-forest text-cream-light hover:bg-forest-dark`} onClick={() => setNextTask(true)}>Weiter zu 1.3 · Suchpfad verfolgen</button>
          <button type="button" className={buttonClass} onClick={reset}>1.2 wiederholen</button>
        </div>}
      </div>
    </LevelScreen>
  );
}
