"use client";
import { useEffect, useRef, useState } from "react";
import { findTreeErrors, signed, type TreeNode } from "@/lib/search-tree";
import { nodeFacts } from "@/lib/tutorial-exercises";
import ResultDialog from "./ResultDialog";
import ReviewViewport from "./ReviewViewport";
import SearchTree from "./SearchTree";
export type ReviewCase = { geometry?: "search" | "edit" | "rotation"; tree?: TreeNode; title: string; why: string; choice?: string; correct?: string; values?: number[]; selected?: number[]; showBalance?: boolean; shelf?: TreeNode };
/** `onClose`: what closing the screen (X, Escape) does; without it the review can be opened again by its button. */
export default function ErrorReview({ cases, onRetry, onClose, retryLabel = "Erneut versuchen" }: { cases: ReviewCase[]; onRetry: () => void; onClose?: () => void; retryLabel?: string }) {
 const [stage,setStage]=useState<"loss"|"review">("loss");
 const [open,setOpen]=useState(true),[index,setIndex]=useState(0);
 const ref=useRef<HTMLDialogElement>(null);
 const close=()=>onClose?onClose():setOpen(false);
 useEffect(()=>{const el=ref.current;if(open && stage === "review")el?.showModal();else el?.close();return()=>el?.close();},[open,stage]);
 const item=cases[Math.min(index,cases.length-1)];
 if(!item)return null;
 const facts=item.tree ? nodeFacts(item.tree) : [];
 const values=item.values??[...findTreeErrors(item.tree).map(e=>e.value),...(item.showBalance?facts.filter(f=>Math.abs(f.bf)>1).map(f=>f.node.value):[])];
 return <><button type="button" className="code-history-button" onClick={()=>setOpen(true)}>Fehlerauswertung öffnen</button>
 {open && stage === "loss" && <ResultDialog won={false} title="Schau noch einmal hin" text={ `Wir schauen uns gemeinsam an, was nicht gepasst hat und warum. ${cases.length > 1 ? "Du kannst die Fehler anschließend einzeln durchgehen." : "Der Baum zeigt dir gleich die betroffene Stelle."}`} onContinue={()=>setStage("review")} onClose={close} />}
 <dialog ref={ref} className="error-review" aria-labelledby="error-review-title" onCancel={e=>{e.preventDefault();close();}}>
 <header className="error-review-header"><h2 id="error-review-title">Fehlerauswertung</h2></header>
 <div className="error-review-body">
 <section className="error-review-picture" aria-label="Baum mit Fehlerstellen"><h3 className="font-extrabold">{item.title}</h3><ReviewViewport key={index}>{item.tree ? <SearchTree naturalSize geometry={item.geometry} tree={item.tree} interactionDisabled errorValues={values} selectedValues={item.selected} nodeBadges={item.showBalance?Object.fromEntries(facts.map(f=>[f.node.value,`L ${f.left} · R ${f.right} · BF ${signed(f.bf)}`])):undefined}/> : <p className="p-8 text-center">Der Kratzbaum ist leer. Es sitzt noch keine Katze darin.</p>}</ReviewViewport>
 {item.shelf&&<div className="rounded-lg bg-blush p-2 text-sm"><strong>Noch auf der Ablage: Ast ab Katze {item.shelf.value}</strong><div inert style={{position:"relative",height:240,overflow:"auto",pointerEvents:"none"}}><SearchTree tree={item.shelf} interactionDisabled /></div></div>}
</section>
 <section className="error-review-explanation" aria-label="Erklärung zum Fehler"><h3 className="font-extrabold">Was war falsch?</h3><p className="text-xs font-bold" aria-live="polite">Fehler {index+1} von {cases.length}</p>
 {item.choice&&<div className="error-review-note"><strong>Deine Antwort</strong><p>{item.choice}</p></div>}
 {item.correct&&<div className="error-review-note"><strong>So ist es richtig</strong><p>{item.correct}</p></div>}
 <div className="error-review-note"><strong>Warum?</strong><p className="mt-1">{item.why}</p></div>
 <nav className="mt-auto flex justify-center gap-2 pt-3" aria-label="Fehler durchblättern"><button className="code-history-button" disabled={index===0} onClick={()=>setIndex(index-1)}>Zurück</button><button className="code-history-button code-history-next" disabled={index===cases.length-1} onClick={()=>setIndex(index+1)}>Nächster</button></nav>
 </section></div>
 <footer className="flex justify-center p-4"><button className="code-history-button code-history-next" onClick={onRetry}>{retryLabel}</button></footer>
 </dialog></>;
}
