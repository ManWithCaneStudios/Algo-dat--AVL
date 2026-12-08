"use client";

import { useState } from "react";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import SearchTree from "./SearchTree";
import FindErrorChallenge from "./FindErrorChallenge";
import TaskCard from "./TaskCard";
import { explainTree, isSearchTree } from "@/lib/search-tree";
import { noteMistake } from "@/lib/progress";

const steps = [
  "Oh! Hallo! Wir könnten wirklich deine Hilfe gebrauchen! In letzter Zeit verlieren wir immer wieder Katzen, weil wir sie in unseren Bäumen nicht schnell genug finden können. Deshalb möchten wir ein besseres Ordnungssystem einführen. Dabei bin ich auf sogenannte binäre Suchbäume gestoßen.",
  "Gleich werden dir mehrere Bäume nacheinander gezeigt. Deine Aufgabe ist es, jeweils zu entscheiden, ob es sich um einen Suchbaum handelt oder nicht. Damit du das herausfinden kannst, solltest du auf zwei wichtige Regeln achten.",
  "Erstens: Der Baum ist binär. Jeder Knoten darf höchstens zwei Kindknoten besitzen. Bei uns ist jede Katze ein Knoten; ihren Wert findest du auf ihrem Halsband.",
  "Zweitens: Der Baum ist geordnet. Für jede Katze gilt: Alle Werte in ihrem linken Teilbaum sind kleiner als ihr eigener Wert, alle Werte in ihrem rechten Teilbaum sind größer. Prüfe also die gesamten Teilbäume, nicht nur die direkten Kinder!",
  "Nicht jeder binäre Baum ist automatisch ein binärer Suchbaum. Untersuche jeden der fünf Bäume und markiere ihn als „Suchbaum“ oder „Kein Suchbaum“. Deine Auswahl zeigt direkt den nächsten Baum. Mit „Rückgängig“ korrigierst du die letzte Antwort. Nach allen fünf Antworten klickst du auf „Bestätigen“.",
];
const choiceClass = "rounded-2xl border-2 border-line bg-cream-light px-6 py-3 text-lg font-bold transition hover:border-forest hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest";

export default function SearchTreeChallenge() {
  const { exampleTrees } = useTutorialExercises();
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [phase, setPhase] = useState<"answering" | "review" | "complete">("answering");
  const [nextTask, setNextTask] = useState(false);
  const finished = answers.length === exampleTrees.length;
  const current = Math.min(answers.length, exampleTrees.length - 1);
  const correct = answers.filter((answer, i) => answer === isSearchTree(exampleTrees[i])).length;

  function undo() {
    setAnswers(previous => previous.slice(0, -1));
    setPhase("answering");
  }
  function confirm() {
    if (!finished || phase !== "answering") return;
    if (correct < exampleTrees.length) noteMistake(1);
    setPhase(correct === exampleTrees.length ? "complete" : "review");
  }

  if (nextTask) return <FindErrorChallenge />;

  return (
    <LevelScreen level={1} title="Suchbäume" tutorialSteps={steps} wideWorkspace
      onDevSkip={() => setNextTask(true)}
      onUndo={undo} undoDisabled={answers.length === 0 || phase === "complete"}
      onConfirm={confirm} confirmDisabled={!finished || phase !== "answering"}
      task={<TaskCard level={1} part={0} title="Suchbäume erkennen" progress={{ current: Math.min(answers.length + 1, exampleTrees.length), total: exampleTrees.length }}
        todo={phase === "complete" ? "Alle fünf richtig! Weiter zu 1.2." : phase === "review" ? "Lies die Erklärungen und versuche es noch einmal." : finished ? "Prüfe deine fünf Antworten mit „Bestätigen“." : "Ist dieser Kratzbaum ein Suchbaum? Wähle die Antwort unter dem Baum."}
        rule="Links nur kleinere, rechts nur größere Zahlen, und zwar im ganzen Teilbaum."
        tips={["Mit „Rückgängig“ änderst du die letzte Antwort."]} />}
    >
      <div className="challenge-workspace">
        {phase === "answering" ? <>
          <div className="text-center" aria-live="polite">
            <p className="text-lg font-extrabold">{finished ? "Alle fünf Antworten sind ausgewählt" : `Baum ${current + 1} von 5`}</p>
            <div className="mt-2 flex justify-center gap-2" aria-label={`${answers.length} von 5 beantwortet`}>
              {exampleTrees.map((_, i) => <span key={i} className={`h-2 w-8 rounded-full ${i < answers.length ? "bg-forest" : "bg-sage-light"}`} />)}
            </div>
          </div>
          <div className="challenge-tree" key={current}><SearchTree tree={exampleTrees[current]} /></div>
          {finished ? <p className="rounded-2xl bg-cream-light px-5 py-3 text-center font-semibold" role="status">Bereit? Prüfe deine Antworten mit „Bestätigen“.<br /><span className="text-sm font-normal">Mit „Rückgängig“ kannst du sie noch ändern.</span></p> :
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" className={choiceClass} onClick={() => setAnswers([...answers, true])}>Suchbaum</button>
              <button type="button" className={choiceClass} onClick={() => setAnswers([...answers, false])}>Kein Suchbaum</button>
            </div>}
        </> : phase === "review" ? <div className="challenge-result" role="status">
          <h2 className="text-2xl font-extrabold">{correct} von 5 richtig</h2>
          <p>Schau dir die Regeln noch einmal an:</p>
          <ul className="space-y-3">{exampleTrees.map((tree, i) => answers[i] !== isSearchTree(tree) && <li key={i} className="rounded-xl bg-blush p-3"><strong>Baum {i + 1}: {isSearchTree(tree) ? "Suchbaum" : "Kein Suchbaum"}.</strong> {explainTree(tree) ?? "Bei jeder Katze sind alle Zahlen links kleiner und rechts größer. Auch ein einseitiger Baum kann ein Suchbaum sein."}</li>)}</ul>
          <button type="button" className={choiceClass} onClick={() => { setAnswers([]); setPhase("answering"); }}>Noch einmal versuchen</button>
          <p className="text-sm">Oder korrigiere deine Antworten mit „Rückgängig“.</p>
        </div> : <div className="challenge-result text-center" role="status">
          <p className="text-5xl" aria-hidden="true">✓</p>
          <h2 className="text-3xl font-extrabold">Alle fünf richtig!</h2>
          <p>Du erkennst jetzt binäre Suchbäume.</p>
          <button type="button" className={`${choiceClass} bg-forest text-cream-light hover:bg-forest-dark`} onClick={() => setNextTask(true)}>Weiter zu 1.2 · Fehler finden</button>
          <button type="button" className={choiceClass} onClick={() => { setAnswers([]); setPhase("answering"); }}>Aufgabe 1 wiederholen</button>
        </div>}
      </div>
    </LevelScreen>
  );
}
