/**
 * Star challenges: every level has two stars. The first one is for finishing the level, the second
 * one for its challenge. A challenge sets limits for the current attempt (mistakes, "Rückgängig",
 * swaps) or asks for tools to be used.
 */
export type Tool = "insert" | "delete" | "search" | "rotate" | "swap";
export const TOOLS: { tool: Tool; label: string }[] = [
  { tool: "insert", label: "Einfügen" },
  { tool: "delete", label: "Löschen" },
  { tool: "search", label: "Suchen" },
  { tool: "rotate", label: "Drehen" },
  { tool: "swap", label: "Tauschen" },
];

/** What happened in the current attempt of a level. */
export type Attempt = { level?: number; mistakes: number; undos: number; swaps: number; tools: Tool[] };
export const EMPTY_ATTEMPT: Attempt = { mistakes: 0, undos: 0, swaps: 0, tools: [] };

export type Challenge = { title: string; text: string; /** First star, if not just "Level abschließen" */ goal?: string; maxMistakes?: number; maxUndos?: number; maxSwaps?: number; tools?: Tool[] };

// A wrong "Bestätigen" costs the star just like "Rückgängig": the first attempt has to be right.
const firstTry = { title: "Erster Anlauf", text: "Gleiche jeden Baum beim ersten Bestätigen richtig aus, ohne „Rückgängig“.", maxMistakes: 0, maxUndos: 0 };
const knick = { title: "Knick-Profi", text: "Löse jeden Knick beim ersten Bestätigen richtig, ohne „Rückgängig“.", maxMistakes: 0, maxUndos: 0 };

export const CHALLENGES: Record<number, Challenge> = {
  1: { title: "Scharfer Blick", text: "Löse alle drei Teile ohne einen einzigen Fehler.", maxMistakes: 0 },
  2: { title: "Ein Tausch genügt", text: "Repariere den Kratzbaum mit nur einem Tausch.", maxSwaps: 1 },
  3: { title: "Auf den ersten Blick", text: "Ordne alle fünf Bäume beim ersten Prüfen richtig ein.", maxMistakes: 0 },
  4: { title: "Rechenprofi", text: "Bestätige alle drei Bäume beim ersten Mal richtig.", maxMistakes: 0 },
  5: { title: "Treffsicher", text: "Setze jede Katze ohne Fehlversuch ein und markiere richtig.", maxMistakes: 0 },
  6: { title: "Sauberer Umzug", text: "Lass jede Katze ohne Fehlversuch ausziehen und nachrücken.", maxMistakes: 0 },
  7: firstTry,
  8: firstTry,
  9: knick,
  10: knick,
  11: { title: "Chaos im Griff", text: "Ohne Fehler und ohne „Rückgängig“ ausgleichen, dann mit nur einem Tausch reparieren.", maxMistakes: 0, maxUndos: 0, maxSwaps: 1 },
  12: { goal: "Gültigen AVL-Baum prüfen", title: "Werkzeugkasten", text: "Benutze alle fünf Werkzeuge und prüfe danach einen gültigen AVL-Baum.", tools: TOOLS.map(item => item.tool) },
};

export type ChallengeStatus = {
  /** running: still possible · failed: missed in this attempt · ready: all conditions met so far */
  state: "running" | "failed" | "ready";
  /** Short counters, e.g. "0 Fehler", "1/1 Tausch", "3/5 Werkzeuge" */
  counters: string[];
};

export function challengeStatus(challenge: Challenge, attempt: Attempt): ChallengeStatus {
  const counters: string[] = [];
  let failed = false;
  if (challenge.maxMistakes !== undefined) {
    counters.push(`${attempt.mistakes} Fehler`);
    failed ||= attempt.mistakes > challenge.maxMistakes;
  }
  if (challenge.maxUndos !== undefined) {
    counters.push(`${attempt.undos}× Rückgängig`);
    failed ||= attempt.undos > challenge.maxUndos;
  }
  if (challenge.maxSwaps !== undefined) {
    counters.push(`${attempt.swaps}/${challenge.maxSwaps} ${challenge.maxSwaps === 1 ? "Tausch" : "Tausche"}`);
    failed ||= attempt.swaps > challenge.maxSwaps;
  }
  let complete = true;
  if (challenge.tools) {
    const used = challenge.tools.filter(tool => attempt.tools.includes(tool)).length;
    counters.push(`${used}/${challenge.tools.length} Werkzeuge`);
    complete = used === challenge.tools.length;
  }
  return { state: failed ? "failed" : challenge.tools ? (complete ? "ready" : "running") : "running", counters };
}

/** Whether the challenge is passed when the level is finished with this attempt. */
export function challengePassed(challenge: Challenge, attempt: Attempt): boolean {
  const status = challengeStatus(challenge, attempt);
  return status.state !== "failed" && (!challenge.tools || status.state === "ready");
}
