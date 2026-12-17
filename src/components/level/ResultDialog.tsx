"use client";
import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import { playStarSound } from "@/lib/audio";

const STAR = "32,3 40.5,23 62,25 45.5,39.5 50,61 32,49.5 14,61 18.5,39.5 2,25 23.5,23";
/** Directions of the little stars that burst out of an earned star. */
const SPARKS = [0, 50, 105, 160, 210, 260, 310];
const STAR_START = 450, STAR_GAP = 620, STAR_LANDING = 280;

/**
 * Result card of a level or a part of it. On a win the sign swings in on its ropes, the stars drop in one
 * after the other, earned ones fill with gold and burst into little stars, and the mentor cat hops.
 * The brief star reward stays synchronized with its chimes; reduced motion suppresses the
 * surrounding card, sign and mentor movement, while retaining the requested reward animation.
 */
/** `children` appear under the text, e.g. the paw prints of the mistakes on a loss. */
export default function ResultDialog({ won, title, text, stars, onContinue, onClose, onRetry, messageTitle, children }: { won:boolean; title:string; text:string; messageTitle?:string; stars?:number; onContinue:()=>void; onClose?:()=>void; onRetry?:()=>void; children?:ReactNode }) {
 const ref=useRef<HTMLDialogElement>(null);
 const starId = useId();
 const sounded = useRef(new Set<number>());
 useEffect(()=>{const el=ref.current;const previous=document.activeElement as HTMLElement|null;el?.showModal();return()=>{el?.close();previous?.focus();};},[]);
 const earned=stars??0;
 // The cat hops once the last star has landed.
 const hopDelay=`${won&&stars!==undefined ? STAR_START + Math.max(0, earned - 1) * STAR_GAP + STAR_LANDING + 180 : 600}ms`;
 return <dialog ref={ref} className={`result-dialog ${won?"result-win":"result-loss"}`} aria-labelledby="result-title" onCancel={e=>{e.preventDefault();(onClose??onContinue)();}}>
 <div className="result-card">
 <Image src="/assets/plant-small.png" alt="" width={480} height={843} className="result-plant" />
 <header className="result-sign"><h2 id="result-title">{title}</h2></header>
 {won&&stars!==undefined&&<div className="result-stars" role="img" aria-label={`${earned} von 2 Sternen`}>
  {([1,2] as const).map((n,i)=><span key={n} className={`result-star ${n<=earned?"result-star-earned":""}`} style={{"--i":i,"--star-delay":`${STAR_START+i*STAR_GAP}ms`,"--star-impact":`${STAR_START+i*STAR_GAP+STAR_LANDING}ms` } as CSSProperties}>
   <svg width="92" height="92" viewBox="0 0 64 64" aria-hidden="true" overflow="visible">
    <polygon points={STAR} stroke="#f0aa43" strokeWidth="1.6" strokeLinejoin="miter" fill="#f3eee2"/>
   </svg>
   {n<=earned&&<>
    <span className="result-star-impact" aria-hidden="true" onAnimationStart={e=>{if(e.target===e.currentTarget && !sounded.current.has(n)){sounded.current.add(n);playStarSound(n);}}} />
    <svg className="result-star-art" width="92" height="92" viewBox="0 0 64 64" aria-hidden="true" overflow="visible">
     <defs><clipPath id={`${starId}-${n}`}><polygon points={STAR}/></clipPath></defs>
     <polygon points={STAR} stroke="#f0aa43" strokeWidth="1.6" strokeLinejoin="miter" fill="#f4df7c"/>
     <g clipPath={`url(#${starId}-${n})`}><path className="result-star-shine" d="M-30 -8 H-18 L24 72 H12 Z" fill="#fffdf3" opacity=".8" /></g>
    </svg>
   </>}
   {n<=earned&&SPARKS.map(a=><svg key={a} className="result-spark" style={{"--a":`${a}deg`} as CSSProperties} width="18" height="18" viewBox="0 0 64 64" aria-hidden="true"><polygon points={STAR} fill="#f4df7c" stroke="#f0aa43" strokeWidth="3"/></svg>)}
  </span>)}
 </div>}
 <section className="result-paper"><div className="result-message"><p className="text-lg font-extrabold">{messageTitle ?? (won?"Gut gemacht!":"Noch nicht ganz richtig")}</p><p className="mt-3 text-sm leading-relaxed">{text}</p>{children}</div>
 <div style={!onRetry ? { paddingRight: 0, justifyContent: "center" } : undefined} className={`mt-5 flex flex-wrap justify-center gap-3 ${!onRetry ? "result-single-action" : ""}`}>{onRetry&&<button className="code-history-button" onClick={onRetry}>{won?"Wiederholen":"Korrigieren"}</button>}<button className="code-history-button code-history-next" onClick={onContinue}>{won?"Weiter":"Fehler ansehen"}</button></div></section>
 <span className={`result-mentor ${won ? "" : "result-mentor-sad"}`} style={{"--hop":hopDelay} as CSSProperties} role="img" aria-label={won ? "Mentorkatze" : "Traurige Mentorkatze"}>
   <Image src={won ? "/assets/cat-tutor.png" : "/assets/cat-tutor-sad.png"} alt="" width={won ? 900 : 1011} height={won ? 1415 : 1555} style={{width:"100%",height:"auto",display:"block"}} />
 </span>
 </div></dialog>;
}
