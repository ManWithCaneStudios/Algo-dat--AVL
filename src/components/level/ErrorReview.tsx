"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { findTreeErrors, signed, type TreeNode } from "@/lib/search-tree";
import { nodeFacts } from "@/lib/tutorial-exercises";
import ResultDialog from "./ResultDialog";
import ReviewViewport from "./ReviewViewport";
import SearchTree from "./SearchTree";
export type ReviewCase = {
 geometry?: "search" | "edit" | "rotation"; tree?: TreeNode; title: string; why: string; choice?: string; correct?: string; values?: number[]; selected?: number[]; showBalance?: boolean; shelf?: TreeNode;
 /** Cats that frame the mistake (dashed ring), e.g. the right parent for an insertion. */
 references?: number[];
 /** Short labels under single cats; they replace a balance label of the same cat. */
 badges?: Record<number, string>;
 /** Cats that stay bright while the others step back. Worked out from the mistake when missing. */
 focus?: number[];
 /** The mistake is about the search-tree order: each wrong cat names the rule it breaks. Default: when `values` is missing. */
 order?: boolean;
 /** Rule to remember, shown when there is no answer to compare. Balance and order cases have one by default. */
 tip?: string;
};

const subtree = (node?: TreeNode): number[] => node ? [node.value, ...subtree(node.left), ...subtree(node.right)] : [];
const find = (node: TreeNode | undefined, value: number): TreeNode | undefined => !node ? undefined : node.value === value ? node : find(node.left, value) ?? find(node.right, value);
function pathTo(node: TreeNode | undefined, value: number): number[] | undefined {
 if (!node) return undefined;
 if (node.value === value) return [value];
 const rest = pathTo(node.left, value) ?? pathTo(node.right, value);
 return rest && [node.value, ...rest];
}

/** What the tree shows for one mistake: red rings, dashed rings for the cats that explain it, labels, and the spotlight. */
function scene(item: ReviewCase) {
 const tree = item.tree, facts = tree ? nodeFacts(tree) : [], broken = findTreeErrors(tree);
 const values = item.values ?? [...broken.map(e => e.value), ...(item.showBalance ? facts.filter(f => Math.abs(f.bf) > 1).map(f => f.node.value) : [])];
 const order = item.order ?? item.values === undefined;
 const rules = order ? broken.filter(e => values.includes(e.value)) : [];
 const references = [...new Set([...(item.references ?? []), ...rules.map(e => e.bound)])].filter(v => !values.includes(v));
 // A cat that was picked although it sits right keeps its selection glow, not a red ring.
 const ringed = order ? values.filter(v => rules.some(e => e.value === v) || !(item.selected ?? []).includes(v)) : values;
 const badges: Record<number, string> = {};
 if (item.showBalance) for (const f of facts) badges[f.node.value] = `L ${f.left} · R ${f.right} · BF ${signed(f.bf)}`;
 else if (order) {
  for (const e of rules) badges[e.value] = `muss ${e.side === "right" ? ">" : "<"} ${e.bound} sein`;
  for (const v of item.selected ?? []) if (values.includes(v) && !rules.some(e => e.value === v)) badges[v] = "sitzt richtig";
 }
 Object.assign(badges, item.badges);
 let focus = item.focus;
 if (!focus && tree && values.length) {
  const bright = new Set([...values, ...(item.selected ?? []), ...references, ...Object.keys(item.badges ?? {}).map(Number)]);
  // A balance factor depends on the whole subtree; a broken order rule on the way from the rule cat down.
  if (item.showBalance) for (const v of values) subtree(find(tree, v)).forEach(x => bright.add(x));
  for (const e of rules) { const path = pathTo(tree, e.value) ?? []; path.slice(Math.max(0, path.indexOf(e.bound))).forEach(x => bright.add(x)); }
  focus = [...bright];
 }
 if (focus && tree && subtree(tree).every(v => focus!.includes(v))) focus = undefined;
 const tip = item.tip ?? (item.showBalance ? "BF = Höhe rechts − Höhe links. Erlaubt sind nur −1, 0 und +1." : order ? "Links nur kleinere, rechts nur größere Zahlen, und zwar im ganzen Teilbaum." : undefined);
 return { values: ringed, references, badges: Object.keys(badges).length ? badges : undefined, focus, tip };
}

/** Paw prints of the mistakes: shown on the loss card and as the way through the review. */
function Paw({ active, className, style }: { active?: boolean; className?: string; style?: CSSProperties }) {
 return <Image src={active ? "/assets/paw-active.png" : "/assets/paw.png"} alt="" width={400} height={400} className={className} style={style} draggable={false} />;
}

/**
 * Review of wrong answers: the mentor cat explains each mistake in a speech bubble while the tree puts the
 * cats involved in the spotlight. The paw prints at the bottom lead from one mistake to the next.
 * `onClose`: what closing the screen (X, Escape) does; without it the review can be opened again by its button.
 */
export default function ErrorReview({ cases, onRetry, onClose, retryLabel = "Erneut versuchen" }: { cases: ReviewCase[]; onRetry: () => void; onClose?: () => void; retryLabel?: string }) {
 const [stage, setStage] = useState<"loss" | "review">("loss");
 const [open, setOpen] = useState(true), [index, setIndex] = useState(0), [direction, setDirection] = useState(1);
 const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));
 const ref = useRef<HTMLDialogElement>(null), retryRef = useRef<HTMLButtonElement>(null);
 const close = () => onClose ? onClose() : setOpen(false);
 // Start on the button that leads on: the next mistake, or trying again.
 useEffect(() => { const el = ref.current; if (open && stage === "review") { el?.showModal(); el?.querySelector<HTMLElement>("[data-start]")?.focus({ preventScroll: true }); } else el?.close(); return () => el?.close(); }, [open, stage]);
 const item = cases[Math.min(index, cases.length - 1)];
 if (!item) return null;
 const { values, references, badges, focus, tip } = scene(item);
 const last = index === cases.length - 1;
 function go(next: number) {
  if (next < 0 || next >= cases.length || next === index) return;
  setDirection(next > index ? 1 : -1); setIndex(next); setSeen(previous => new Set(previous).add(next));
  // The "next" button switches off on the last mistake; keep the keyboard focus in play.
  if (next === cases.length - 1 && document.activeElement?.hasAttribute("data-next")) requestAnimationFrame(() => retryRef.current?.focus({ preventScroll: true }));
 }
 const count = cases.length === 1 ? "1 Fehler" : `${cases.length} Fehler`;
 return <>
 {!open && <button type="button" className="code-history-button error-review-reopen" onClick={() => setOpen(true)}><Paw active className="error-review-reopen-paw" />Fehlerauswertung öffnen</button>}
 {open && stage === "loss" && <ResultDialog won={false} title="Schau noch einmal hin" text={`Wir schauen uns gemeinsam an, was nicht gepasst hat und warum. ${cases.length > 1 ? "Du kannst die Fehler anschließend einzeln durchgehen." : "Der Baum zeigt dir gleich die betroffene Stelle."}`} onContinue={() => setStage("review")} onClose={close}>
  <div className="result-paws" role="img" aria-label={count}>
   {cases.slice(0, 6).map((_, i) => <Paw key={i} className="result-paw" style={{ "--i": i } as CSSProperties} />)}
   {cases.length > 6 && <span className="result-paw-more">+{cases.length - 6}</span>}
   <span className="result-paw-count" style={{ "--i": Math.min(cases.length, 6) } as CSSProperties}>{count}</span>
  </div>
 </ResultDialog>}
 <dialog ref={ref} className="error-review" aria-labelledby="error-review-title" onCancel={e => { e.preventDefault(); close(); }}>
 <div className="error-review-card">
 <Image src="/assets/plant-small.png" alt="" width={480} height={843} className="result-plant" />
 <header className="error-review-header"><h2 id="error-review-title">Fehlerauswertung</h2></header>
 <div className="error-review-body">
 <section className="error-review-picture" aria-label="Baum mit Fehlerstellen">
  <div className="error-review-title"><h3>{item.title}</h3>{cases.length > 1 && <span className="error-review-count" aria-live="polite">Fehler {index + 1} von {cases.length}</span>}</div>
  <div key={index} className="error-review-stage" style={{ "--dir": direction } as CSSProperties}>
  <ReviewViewport compact={!!item.shelf}>{item.tree ? <SearchTree naturalSize geometry={item.geometry} tree={item.tree} interactionDisabled errorValues={values} referenceValues={references} focusValues={focus} selectedValues={item.selected} nodeBadges={badges} badgeScale={item.showBalance ? 1.15 : 1.45} /> : <p className="p-8 text-center">Der Kratzbaum ist leer. Es sitzt noch keine Katze darin.</p>}</ReviewViewport>
  </div>
  {item.tree && (values.length > 0 || references.length > 0 || !!item.selected?.length) && <p className="error-review-legend" aria-hidden="true">
   {values.length > 0 && <span><i className="error-review-key error-review-key-error" />Fehlerstelle</span>}
   {references.length > 0 && <span><i className="error-review-key error-review-key-reference" />Hinweis</span>}
   {!!item.selected?.length && <span><i className="error-review-key error-review-key-selected" />deine Auswahl</span>}
  </p>}
  {item.shelf && <div className="error-review-shelf"><strong>Noch auf der Ablage: Ast ab Katze {item.shelf.value}</strong><div inert className="error-review-shelf-tree"><SearchTree tree={item.shelf} interactionDisabled /></div></div>}
 </section>
 <section className="error-review-explanation" aria-label="Erklärung zum Fehler">
  <h3 className="error-review-question">Was war falsch?</h3>
  {item.choice && <div className="review-answer review-answer-wrong"><span className="review-answer-icon"><X size={16} strokeWidth={3} /></span><div><strong>Deine Antwort</strong><p className="review-answer-text">{item.choice}</p></div></div>}
  {!item.choice && !item.correct && tip && <p className="error-review-tip"><strong>Merke:</strong> {tip}</p>}
  {item.correct && <div className="review-answer review-answer-right"><span className="review-answer-icon"><Check size={16} strokeWidth={3} /></span><div><strong>So ist es richtig</strong><p className="review-answer-text">{item.correct}</p></div></div>}
  <figure className="review-mentor-scene">
   <blockquote key={index} className="review-bubble" aria-label="Erklärung der Mentorkatze"><p>{item.why}</p></blockquote>
   <Image key={`cat-${index}`} src="/assets/cat-tutor.png" alt="Mentorkatze" width={900} height={1415} className="review-mentor" />
  </figure>
 </section></div>
 <footer className={`error-review-footer ${cases.length > 1 ? "" : "error-review-footer-single"}`}>
  {cases.length > 1 && <nav className="review-steps" aria-label="Fehler durchblättern">
   <button type="button" className="code-history-button" aria-label="Vorheriger Fehler" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft size={16} aria-hidden="true" /><span className="review-step-label">Zurück</span></button>
   <ol className="review-paws">{cases.map((c, i) => <li key={i}>
    <button type="button" className="review-paw" style={{ "--i": i } as CSSProperties} aria-label={`Fehler ${i + 1}: ${c.title}`} aria-current={i === index ? "step" : undefined} data-seen={seen.has(i)} onClick={() => go(i)}><Paw active={i === index || seen.has(i)} /></button>
   </li>)}</ol>
   <button type="button" data-next data-start className={`code-history-button ${last ? "" : "code-history-next"}`} disabled={last} aria-label="Nächster Fehler" onClick={() => go(index + 1)}><span className="review-step-label">Nächster Fehler</span><ChevronRight size={16} aria-hidden="true" /></button>
  </nav>}
  <button ref={retryRef} type="button" data-start={cases.length === 1 || undefined} className={`code-history-button review-retry ${last || seen.size === cases.length ? "code-history-next review-retry-ready" : ""}`} onClick={onRetry}>{retryLabel}</button>
 </footer>
 </div>
 </dialog></>;
}
