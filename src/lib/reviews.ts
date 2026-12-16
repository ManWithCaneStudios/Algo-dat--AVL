import { recordCode } from "./pseudocode";
import type { ReviewCase } from "@/components/level/ErrorReview";
const submissions = new Map<number, Map<string, ReviewCase[]>>();
export function clearReviews(level: number) { submissions.delete(level); }
/** Save the answer of a finished part; it is checked right away. Resubmitting replaces it. */
export function saveSubmission(level: number, key: string, cases: ReviewCase[]): ReviewCase[] {
 recordCode(level,"Versuch prüfen",["Vergleiche Baum, Eingaben und Auswahl mit der richtigen Lösung",cases.length?"Fehler gefunden → zeige sofort die Fehlerauswertung":"alles richtig → weiter zur nächsten Aufgabe"],"check");
 const saved=submissions.get(level)??new Map<string,ReviewCase[]>();
 const stored=cases.map(item=>({...item,geometry:item.geometry??(level===5||level===6||level===12?"edit":level>=7&&level<=10||level===11&&key==="balance"?"rotation":"search")}));
 saved.set(key,stored); submissions.set(level,saved);
 return stored;
}
export function getReviews(level: number): ReviewCase[] { return [...(submissions.get(level)?.values()??[])].flat(); }
