"use client";
import { saveSubmission } from "@/lib/reviews";
import ResultDialog from "./ResultDialog";
import ErrorReview from "./ErrorReview";
import { recordCode, ORDER_CODE } from "@/lib/pseudocode";

import { useState } from "react";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import SearchTree from "./SearchTree";
import FindErrorChallenge from "./FindErrorChallenge";
import TaskCard from "./TaskCard";
import { CardHeading, cardButton, TreeProgress } from "./ControlCard";
import { explainTree, isSearchTree } from "@/lib/search-tree";

const steps = [
  "Oh! Hallo! Wir könnten wirklich deine Hilfe gebrauchen! In letzter Zeit verlieren wir immer wieder Katzen, weil wir sie in unseren Bäumen nicht schnell genug finden können. Deshalb möchten wir ein besseres Ordnungssystem einführen. Dabei bin ich auf sogenannte binäre Suchbäume gestoßen.",
  "Gleich werden dir mehrere Bäume nacheinander gezeigt. Deine Aufgabe ist es, jeweils zu entscheiden, ob es sich um einen Suchbaum handelt oder nicht. Damit du das herausfinden kannst, solltest du auf zwei wichtige Regeln achten.",
  "Erstens: Der Baum ist binär. Jeder Knoten darf höchstens zwei Kindknoten besitzen. Bei uns ist jede Katze ein Knoten; ihren Wert findest du auf ihrem Halsband.",
  "Zweitens: Der Baum ist geordnet. Für jede Katze gilt: Alle Werte in ihrem linken Teilbaum sind kleiner als ihr eigener Wert, alle Werte in ihrem rechten Teilbaum sind größer. Prüfe also die gesamten Teilbäume, nicht nur die direkten Kinder!",
  "Nicht jeder binäre Baum ist automatisch ein binärer Suchbaum. Untersuche jeden der fünf Bäume und markiere ihn als „Suchbaum“ oder „Kein Suchbaum“. Deine Auswahl zeigt direkt den nächsten Baum. Mit „Rückgängig“ korrigierst du die letzte Antwort. Nach allen fünf Antworten klickst du auf „Bestätigen“.",
];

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
    
    recordCode(1, "Suchbaumantworten prüfen", [...ORDER_CODE, `richtige Antworten ← ${correct} von ${exampleTrees.length}`], "check");
    saveSubmission(1, "recognize", exampleTrees.flatMap((tree,i)=>answers[i]===isSearchTree(tree)?[]:[{tree,title: `Suchbäume erkennen · Baum ${i+1}`,choice:answers[i]?"Suchbaum":"Kein Suchbaum",correct:isSearchTree(tree)?"Suchbaum":"Kein Suchbaum",why:explainTree(tree)??"Alle Werte links sind kleiner, alle rechts größer."}])); setNextTask(true);
  }

  if (nextTask) return <FindErrorChallenge />;

  return (
    <LevelScreen level={1} title="Suchbäume" tutorialAudioId={"1.1"} tutorialSteps={steps} wideWorkspace
      onDevSkip={() => setNextTask(true)}
      onUndo={undo} undoDisabled={answers.length === 0 || phase === "complete"}
      onConfirm={confirm} confirmDisabled={!finished || phase !== "answering"}
      task={<TaskCard level={1} part={0} title="Suchbäume erkennen"
        todo={phase === "complete" ? "Alle fünf richtig! Weiter zu 1.2." : phase === "review" ? "Lies die Erklärungen und versuche es noch einmal." : finished ? "Prüfe deine fünf Antworten mit „Bestätigen“." : "Ist dieser Kratzbaum ein Suchbaum? Triff deine Entscheidung unten in der Karte."}
        rule="Links nur kleinere, rechts nur größere Zahlen, und zwar im ganzen Teilbaum."
        tips={["Mit „Rückgängig“ änderst du die letzte Antwort."]} />}
      controls={<>
        <TreeProgress current={Math.min(answers.length + 1, exampleTrees.length)} total={exampleTrees.length} />
        {phase === "answering" && !finished && <>
          <CardHeading>Deine Entscheidung</CardHeading>
          <div className="grid w-full grid-cols-2 gap-[max(8px,calc(10*var(--u)))]">
            <button type="button" className={cardButton} onClick={() => { recordCode(1, "Als Suchbaum einordnen", ["antwort ← Suchbaum", "Antworten.anhängen(antwort)"]); setAnswers([...answers, true]); }}>Suchbaum</button>
            <button type="button" className={cardButton} onClick={() => { recordCode(1, "Als keinen Suchbaum einordnen", ["antwort ← Kein Suchbaum", "Antworten.anhängen(antwort)"]); setAnswers([...answers, false]); }}>Kein Suchbaum</button>
          </div>
        </>}
        {phase === "answering" && finished && <p role="status">Alle fünf Antworten sind ausgewählt. Prüfe sie mit „Bestätigen“.<span className="mt-1 block text-[0.85em] text-ink/70">Mit „Rückgängig“ kannst du sie noch ändern.</span></p>}
        {phase === "review" && <p role="status">{correct} von 5 richtig. Die Erklärungen stehen beim Baum.</p>}
        {phase === "complete" && <p role="status">Alle fünf richtig!</p>}
      </>}
    >
      <div className="challenge-workspace">
        {phase === "answering" ? <>
          <div className="challenge-tree" key={current}><SearchTree tree={exampleTrees[current]} /></div>
        </> : phase === "review" ? <ErrorReview cases={exampleTrees.flatMap((tree,i)=>answers[i]===isSearchTree(tree)?[]:[{tree,title: `Baum ${i+1}`,choice: answers[i]?"Suchbaum":"Kein Suchbaum",correct: isSearchTree(tree)?"Suchbaum":"Kein Suchbaum",why: explainTree(tree)??"Alle Werte links sind kleiner, alle rechts größer. Diese Regel gilt an jeder Katze im gesamten Teilbaum."}])} onRetry={()=>{setAnswers([]);setPhase("answering");}} /> : <ResultDialog won title="Suchbäume erkannt!" text="Alle fünf Antworten sind richtig. Du erkennst jetzt binäre Suchbäume. Weiter geht es mit Fehler finden." onContinue={()=>setNextTask(true)} />}
      </div>
    </LevelScreen>
  );
}
