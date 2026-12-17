"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
/** `compact`: a lower view, when more (e.g. the shelf) has to fit below the tree. */
export default function ReviewViewport({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
 const frame=useRef<HTMLDivElement>(null);
 const content=useRef<HTMLDivElement>(null);

 const drag=useRef<{id:number;x:number;y:number} | undefined>(undefined);
 const [view,setView]=useState({x:0,y:0,scale:1});
 const fit=useCallback(()=>{
  const el=frame.current,body=content.current;if(!el||!body||!el.clientWidth||!el.clientHeight)return;
  const width=body.offsetWidth,height=body.offsetHeight;if(!width||!height)return;
  const scale=Math.min(1,(el.clientWidth-24)/width,(el.clientHeight-24)/height);
  el.scrollLeft=0;el.scrollTop=0;
  setView({scale,x:(el.clientWidth-width*scale)/2,y:(el.clientHeight-height*scale)/2});
 },[]);
 useEffect(()=>{const observer=new ResizeObserver(fit);if(frame.current)observer.observe(frame.current);if(content.current)observer.observe(content.current);fit();return()=>observer.disconnect();},[fit]);
 function zoom(factor:number,x?:number,y?:number){
  const rect=frame.current?.getBoundingClientRect();if(!rect)return;
  const px=x??rect.width/2,py=y??rect.height/2;
  setView(v=>{const scale=Math.max(.01,Math.min(3,v.scale*factor));const ratio=scale/v.scale;return {scale,x:px-(px-v.x)*ratio,y:py-(py-v.y)*ratio};});
 }
 useEffect(()=>{const el=frame.current;if(!el)return;function wheel(e:WheelEvent){e.preventDefault();const rect=el!.getBoundingClientRect();zoom(Math.exp(-Math.max(-100,Math.min(100,e.deltaY))*.003),e.clientX-rect.left,e.clientY-rect.top);}el.addEventListener("wheel",wheel,{passive:false});return()=>el.removeEventListener("wheel",wheel);},[]);
 const button="code-history-button";
 return <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col">
 <div ref={frame} className={`error-review-tree ${compact ? "error-review-tree-compact" : ""}`} role="region" aria-label="Baumansicht verschieben und zoomen" tabIndex={0}
 style={{overflow:"auto",flex:"none",touchAction:"none",userSelect:"none",cursor:"grab",borderRadius:10}}
 onPointerDown={e=>{if(e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.style.cursor="grabbing";}}
 onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const x=e.clientX-d.x,y=e.clientY-d.y;drag.current={id:d.id,x:e.clientX,y:e.clientY};setView(v=>({...v,x:v.x+x,y:v.y+y}));}}
 onPointerUp={e=>{drag.current=undefined;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);e.currentTarget.style.cursor="grab";}}
 onPointerCancel={()=>{drag.current=undefined;if(frame.current)frame.current.style.cursor="grab";}}
 onKeyDown={e=>{const delta:Record<string,[number,number]>={ArrowLeft:[25,0],ArrowRight:[-25,0],ArrowUp:[0,25],ArrowDown:[0,-25]};if(delta[e.key]){e.preventDefault();const [x,y]=delta[e.key];setView(v=>({...v,x:v.x+x,y:v.y+y}));}}}>
 <div ref={content} inert style={{position:"relative",width:"max-content",height:"max-content",pointerEvents:"none",transformOrigin:"0 0",transform:`translate(${view.x}px, ${view.y}px) scale(${view.scale})`}}>{children}</div>
 </div>
 <div className="mt-auto flex items-center justify-center gap-2 pt-2" role="group" aria-label="Baumansicht steuern">
 <button className={button} style={{minWidth:36}} aria-label="Baum verkleinern" disabled={view.scale<=.01} onClick={()=>zoom(1/1.2)}><Minus size={16}/></button>
 <output className="text-xs tabular-nums" aria-label="Zoomstufe">{Math.round(view.scale*100)} %</output>
 <button className={button} style={{minWidth:36}} aria-label="Baum vergrößern" disabled={view.scale>=3} onClick={()=>zoom(1.2)}><Plus size={16}/></button>
 <button className={button} style={{minWidth:36}} aria-label="Ansicht zurücksetzen" onClick={fit}><RotateCcw size={16}/></button>
 </div></div>;
}
