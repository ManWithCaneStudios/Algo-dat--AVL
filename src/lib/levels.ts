/** Overview of all tutorial levels, used by the chapter selection and the pause menu. */
export type LevelInfo = { level: number; title: string; description: string; parts: string[] };
export type ChapterInfo = { chapter: number; title: string; subtitle: string; levels: number[] };

export const LEVELS: LevelInfo[] = [
  { level: 1, title: "Suchbäume", description: "Erkenne Suchbäume, finde verirrte Katzen und folge dem Suchpfad.", parts: ["Suchbäume erkennen", "Fehler finden", "Suchpfad verfolgen"] },
  { level: 2, title: "Suchen & Tauschen", description: "Die Suche scheitert: Tausche Katzen, bis die Ordnung wieder stimmt.", parts: ["Suchen & Tauschen"] },
  { level: 3, title: "Bäume einordnen", description: "Suchbaum, AVL-Baum oder unausgeglichen? Ordne die Kratzbäume ein.", parts: ["Bäume einordnen"] },
  { level: 4, title: "Balancefaktor", description: "Bestimme Teilbaumhöhen und berechne den Balancefaktor selbst.", parts: ["Von unten nach oben", "Blätter vorbereitet", "Selbstständig rechnen"] },
  { level: 5, title: "Einfügen", description: "Setze neue Katzen an ihren Platz und beobachte, was sich verändert.", parts: ["Zahl einfügen", "Folgen des Einfügens", "Extremfall"] },
  { level: 6, title: "Löschen", description: "Katzen ziehen aus: Blatt, ein Kind oder zwei Kinder.", parts: ["Katze löschen", "Ein Kind", "Zwei Kinder"] },
  { level: 7, title: "Linksrotation", description: "Ein rechtslastiger Kratzbaum wird mit einer Drehung aufgerichtet.", parts: ["Die erste Rotation", "Ast umsetzen", "Teilbaum mitnehmen"] },
  { level: 8, title: "Rechtsrotation", description: "Das Spiegelbild: Linkslastige Kratzbäume wieder ausbalancieren.", parts: ["Die erste Rotation", "Ast umsetzen", "Teilbaum mitnehmen"] },
  { level: 9, title: "Links-Rechts-Rotation", description: "Ein Knick im linken Ast braucht zwei Drehungen.", parts: ["Der Knick", "Ein Ast", "Zwei Äste"] },
  { level: 10, title: "Rechts-Links-Rotation", description: "Der Knick auf der rechten Seite, gespiegelt.", parts: ["Der Knick", "Ein Ast", "Zwei Äste"] },
  { level: 11, title: "Der Chaos-Kratzbaum", description: "Ausgeglichen ist nicht gleich sortiert: Rotieren und Tauschen.", parts: ["Ausgleichen", "Reihenfolge"] },
  { level: 12, title: "Freies Spiel", description: "Dein eigener Kratzbaum: einfügen, löschen, suchen, drehen.", parts: ["Freies Spiel"] },
];

export const CHAPTERS: ChapterInfo[] = [
  { chapter: 1, title: "Ordnung im Kratzbaum", subtitle: "Binäre Suchbäume verstehen", levels: [1, 2, 3] },
  { chapter: 2, title: "Gleichgewicht", subtitle: "Balancefaktor, Einfügen und Löschen", levels: [4, 5, 6] },
  { chapter: 3, title: "Rotationen", subtitle: "Wackelnde Kratzbäume wieder aufrichten", levels: [7, 8, 9, 10] },
  { chapter: 4, title: "Meisterprüfung", subtitle: "Alles zusammen anwenden", levels: [11, 12] },
];

export const LEVEL_COUNT = LEVELS.length;
export const levelHref = (level: number) => `/tutorial/level-${level}`;
export const levelInfo = (level: number) => LEVELS.find(info => info.level === level)!;
