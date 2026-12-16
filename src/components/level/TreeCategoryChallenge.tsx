"use client";
import ErrorReview from "./ErrorReview";
import { recordCode, ORDER_CODE, BALANCE_CODE } from "@/lib/pseudocode";

import { useState } from "react";
import Link from "next/link";
import { classifyTree, explainCategory, type TreeCategory } from "@/lib/search-tree";
import { completeLevel, noteMistake } from "@/lib/progress";
import LevelScreen from "./LevelScreen";
import { useTutorialExercises } from "./TutorialExercises";
import BalanceFactorChallenge from "./BalanceFactorChallenge";
import SearchTree from "./SearchTree";
import TaskCard from "./TaskCard";
import { choiceButton, TreeProgress } from "./ControlCard";

const categories: { value: TreeCategory; title: string; hint: string }[] = [
  { value: "unordered", title: "Binärer Baum ohne Suchbaumordnung", hint: "Die Zahlen verletzen die Suchbaumregel." },
  { value: "avl", title: "Gültiger AVL-Baum", hint: "Suchbaumordnung und Höhenbalance stimmen." },
  { value: "unbalanced", title: "Unausgeglichener Suchbaum", hint: "Die Ordnung stimmt, die Höhenbalance nicht." },
];
const labels = Object.fromEntries(categories.map(category => [category.value, category.title]));
const steps = [
  "Die Katzen haben gelernt, Suchbäume korrekt aufzubauen. Allerdings sind nicht alle Suchbäume gleich gut zum Suchen geeignet. Manche Suchbäume werden mit der Zeit unausgeglichen, wodurch die Suche längere Wege brauchen kann. Deshalb verwenden wir AVL-Bäume, die zusätzlich auf eine ausgewogene Struktur achten.",
  "Untersuche die folgenden Bäume und entscheide, um welche Art von Baum es sich handelt. Achte nicht nur auf die Suchbaumregeln, sondern auch darauf, ob der Baum ausgeglichen ist. Hilf den Katzen dabei, jeden Baum der richtigen Kategorie zuzuordnen.",
  "Prüfe zuerst die Ordnung: Sind nicht alle Werte im linken Teilbaum kleiner und im rechten größer als der jeweilige Knoten, wählst du „Binärer Baum ohne Suchbaumordnung“.",
  "Stimmt die Ordnung, prüfst du die Höhen. Bei einem „Gültigen AVL-Baum“ unterscheiden sich die Höhen des linken und rechten Teilbaums an jeder Katze um höchstens eine Ebene. Wird diese Grenze irgendwo überschritten, ist es ein „Unausgeglichener Suchbaum“.",
  "Wähle für jeden der fünf Bäume die passende Kategorie. Nach deiner Auswahl erscheint direkt der nächste Baum. Mit „Rückgängig“ korrigierst du die letzte Zuordnung. Nach allen fünf Antworten klickst du auf „Bestätigen“.",
];
const buttonClass = "rounded-2xl border-2 border-line bg-cream-light px-5 py-3 font-bold transition hover:border-forest hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-forest";

export default function TreeCategoryChallenge() {
  const { categoryTrees } = useTutorialExercises();
  const [answers, setAnswers] = useState<TreeCategory[]>([]);
  const [nextLevel, setNextLevel] = useState(false);
  const [phase, setPhase] = useState<"answering" | "review" | "complete">("answering");
  const finished = answers.length === categoryTrees.length;
  const current = Math.min(answers.length, categoryTrees.length - 1);
  const correct = answers.filter((answer, index) => answer === classifyTree(categoryTrees[index])).length;

  function reset() { setAnswers([]); setPhase("answering"); }
  function choose(category: TreeCategory) {
    recordCode(3, "Baum einordnen", [`Auswahl ← ${labels[category]}`, "Antworten.anhängen(Auswahl)"]);
    setAnswers(previous => previous.length < categoryTrees.length ? [...previous, category] : previous);
  }

  if (nextLevel) return <BalanceFactorChallenge />;

  return <LevelScreen onLevelContinue={phase === "complete" ? () => setNextLevel(true) : undefined} level={3} title="Bäume einordnen" tutorialAudioId={"3"} tutorialSteps={steps} wideWorkspace
    devBackHref="/tutorial?part=2" onDevSkip={() => setNextLevel(true)}
    onUndo={() => { setAnswers(previous => previous.slice(0, -1)); setPhase("answering"); }}
    undoDisabled={answers.length === 0 || phase === "complete"}
    onConfirm={() => {
      if (!finished || phase !== "answering") return;
      recordCode(3, "Kategorien prüfen", [...ORDER_CODE, ...BALANCE_CODE, "falls NICHT ordnung: Kategorie ← ohne Suchbaumordnung", "sonst falls balanciert: Kategorie ← AVL-Baum", "sonst: Kategorie ← unausgeglichener Suchbaum"], "check");
      if (correct === categoryTrees.length) completeLevel(3); else noteMistake(3);
      setPhase(correct === categoryTrees.length ? "complete" : "review");
    }}
    confirmDisabled={!finished || phase !== "answering"}
    task={<TaskCard level={3} part={0} title="Bäume einordnen"
      todo={phase === "complete" ? "Alle fünf richtig! Weiter zu Level 4." : phase === "review" ? "Lies die Erklärungen und versuche es noch einmal." : finished ? "Prüfe deine Zuordnung mit „Bestätigen“." : "Wähle unter dem Baum die passende Kategorie."}
      rule="AVL-Baum = Suchbaumordnung + an jeder Katze unterscheiden sich die Teilbaumhöhen um höchstens 1."
      tips={["Prüfe zuerst die Ordnung, dann die Höhen.", "Mit „Rückgängig“ änderst du die letzte Zuordnung."]} />}
    controls={<>
      <TreeProgress current={Math.min(answers.length + 1, categoryTrees.length)} total={categoryTrees.length} />
      {phase === "answering" && finished && <p role="status">Alle fünf Bäume sind eingeordnet. Prüfe deine Zuordnung mit „Bestätigen“.<span className="mt-1 block text-[0.85em] text-ink/70">Mit „Rückgängig“ kannst du sie noch korrigieren.</span></p>}
      {phase === "review" && <p role="status">{correct} von 5 richtig. Die Erklärungen stehen beim Baum.</p>}
      {phase === "complete" && <p role="status">Alle fünf richtig eingeordnet!</p>}
    </>}
  >
    <div className="challenge-workspace">
      {phase === "answering" ? <>
        <div className="challenge-tree" key={current}><SearchTree tree={categoryTrees[current]} /></div>
        {!finished && <div className="row-start-3 flex flex-wrap justify-center gap-[max(8px,calc(20*var(--u)))]" role="group" aria-label="Baumkategorien">
          {categories.map(category => <button key={category.value} type="button" title={category.hint}
            className={`${choiceButton} w-full text-[max(0.875rem,calc(20*var(--u)))] sm:w-[max(170px,calc(262*var(--u)))]`} onClick={() => choose(category.value)}>
            {category.title}
          </button>)}
        </div>}
      </> : phase === "review" ? <ErrorReview cases={categoryTrees.flatMap((tree,index)=>answers[index]===classifyTree(tree)?[]:[{tree,title: `Baum ${index+1}`,choice: labels[answers[index]],correct: labels[classifyTree(tree)],why: explainCategory(tree),showBalance:true}])} onRetry={reset} /> : <div className="challenge-result text-center" role="status">
        <p className="text-5xl" aria-hidden="true">✓</p>
        <h2 className="text-3xl font-extrabold">Alle fünf richtig eingeordnet!</h2>
        <p>Du unterscheidest jetzt Suchbaumordnung und Höhenbalance. Ein AVL-Baum erfüllt beide Bedingungen.</p>
        <button type="button" className={buttonClass} onClick={() => setNextLevel(true)}>Weiter zu Level 4</button>
        <button type="button" className={buttonClass} onClick={reset}>Level 3 wiederholen</button>
        <Link href="/kapitel" className={buttonClass}>Zur Levelauswahl</Link>
      </div>}
    </div>
  </LevelScreen>;
}
