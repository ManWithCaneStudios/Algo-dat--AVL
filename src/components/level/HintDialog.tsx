"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
export default function HintDialog({ hints, onClose, onTutorial }: { hints: string[]; onClose: () => void; onTutorial?: () => void }) {
 const [index,setIndex]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=dialog.current;const previous=document.activeElement as HTMLElement|null;el?.showModal();return()=>{el?.close();previous?.focus();};},[]);
 return <dialog ref={dialog} onCancel={event=>{event.preventDefault();onClose();}} onClick={event=>{if(event.target===event.currentTarget)onClose();}} className="hint-dialog" aria-labelledby="hint-title">
 <section className="hint-bulb">
 <svg className="hint-bulb-shape" viewBox="0 0 600 520" preserveAspectRatio="none" aria-hidden="true"><path d="M300 24 C95 24 12 70 12 192 C12 298 100 310 160 374 L440 374 C500 310 588 298 588 192 C588 70 505 24 300 24Z" fill="#f6dfa6" stroke="#d3ba83"/><path d="M160 374H440V407Q440 419 428 419H172Q160 419 160 407Z M185 419H415V442Q415 454 403 454H197Q185 454 185 442Z M190 454H410Q398 478 370 478H230Q202 478 190 454Z" fill="#e7b786" stroke="#ce9b6c"/><path d="M300 5V-12 M180 15L164-3 M420 15L436-3" stroke="#f6dfa6" strokeWidth="2"/></svg>
 <button className="hint-close" aria-label="Hinweise schließen" onClick={onClose}><X size={24}/></button>
 <h2 id="hint-title" className="text-center text-2xl font-extrabold">Hinweise</h2>
 <div className="hint-paper" aria-live="polite"><p className="text-center text-base leading-relaxed">{hints[index]}</p></div>
 {hints.length>1&&<p className="mt-2 text-center text-xs font-bold text-ink/60">Tipp {index+1} von {hints.length}</p>}
 <nav className="mt-4 flex justify-center gap-3" aria-label="Hinweise durchblättern"><button className="code-history-button" disabled={index===0} onClick={()=>setIndex(index-1)}>Zurück</button><button className="code-history-button code-history-next" disabled={index===hints.length-1} onClick={()=>setIndex(index+1)}>Weiter</button></nav>
 {onTutorial&&<button className="mx-auto mt-2 block rounded px-2 py-1 text-xs hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-forest" onClick={onTutorial}>Tutorial wiederholen</button>}
 </section></dialog>;
}
