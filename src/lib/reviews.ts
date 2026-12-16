import { recordCode } from "./pseudocode";
import type { ReviewCase } from "@/components/level/ErrorReview";
const submissions = new Map<number, Map<string, ReviewCase[]>>();
export function clearReviews(level: number) { submissions.delete(level); }
/** Save an answer without revealing its assessment. Resubmitting replaces it. */
export function saveSubmission(level: number, key: string, cases: ReviewCase[]) {
 recordCode(level,"Versuch speichern",["Speichere Baum, Eingaben und Auswahl als Versuch","Bewerte die gesammelten Versuche erst am Levelende"],"event");
 const saved=submissions.get(level)??new Map<string,ReviewCase[]>();
 saved.set(key,cases.map(item=>({...item,geometry:item.geometry??(level===5||level===6||level===12?"edit":level>=7&&level<=10||level===11&&key==="balance"?"rotation":"search")}))); submissions.set(level,saved);
}
export function getReviews(level: number): ReviewCase[] { return [...(submissions.get(level)?.values()??[])].flat(); }
