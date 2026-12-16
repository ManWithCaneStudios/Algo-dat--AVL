/** Supplied recordings, assigned by topic rather than the older file numbering. */
export type TutorialRecording = { src: string; title: string };

export const RECORDINGS = {
  "intro-1": {
    "src": "/audio/tutorial/intro-1.mp3",
    "title": "Einführung in Suchbäume"
  },
  "task-1-1": {
    "src": "/audio/tutorial/task-1-1.mp3",
    "title": "Suchbäume erkennen"
  },
  "task-1-2": {
    "src": "/audio/tutorial/task-1-2.mp3",
    "title": "Fehler finden"
  },
  "task-1-3": {
    "src": "/audio/tutorial/task-1-3.mp3",
    "title": "Suchpfad verfolgen"
  },
  "intro-2": {
    "src": "/audio/tutorial/intro-2.mp3",
    "title": "Fehlerhafte Suchbäume reparieren"
  },
  "task-2-1": {
    "src": "/audio/tutorial/task-2-1.mp3",
    "title": "Suchbaum analysieren und reparieren"
  },
  "task-2-2": {
    "src": "/audio/tutorial/task-2-2.mp3",
    "title": "Mehrere Fehler finden"
  },
  "intro-3": {
    "src": "/audio/tutorial/intro-3.mp3",
    "title": "Suchbaum oder AVL-Baum?"
  },
  "task-3-1": {
    "src": "/audio/tutorial/task-3-1.mp3",
    "title": "Baum einordnen"
  },
  "intro-4": {
    "src": "/audio/tutorial/intro-4.mp3",
    "title": "Balancefaktoren verstehen"
  },
  "task-4-1": {
    "src": "/audio/tutorial/task-4-1.mp3",
    "title": "Balancefaktoren berechnen"
  },
  "task-4-2": {
    "src": "/audio/tutorial/task-4-2.mp3",
    "title": "Unausgeglichene Knoten finden"
  },
  "intro-edit": {
    "src": "/audio/tutorial/intro-edit.mp3",
    "title": "Einfügen und Löschen"
  },
  "task-insert": {
    "src": "/audio/tutorial/task-insert.mp3",
    "title": "Katze einfügen"
  },
  "task-insert-bf": {
    "src": "/audio/tutorial/task-insert-bf.mp3",
    "title": "Folgen des Einfügens erkennen"
  },
  "task-insert-extreme": {
    "src": "/audio/tutorial/task-insert-extreme.wav",
    "title": "Extremfälle"
  },
  "task-delete-leaf": {
    "src": "/audio/tutorial/task-delete-leaf.mp3",
    "title": "Katze ohne Kinder löschen"
  },
  "task-delete-child": {
    "src": "/audio/tutorial/task-delete-child.mp3",
    "title": "Katze mit einem Kind löschen"
  },
  "task-delete-children": {
    "src": "/audio/tutorial/task-delete-children.mp3",
    "title": "Katze mit zwei Kindern löschen"
  },
  "intro-left": {
    "src": "/audio/tutorial/intro-left.mp3",
    "title": "Die Linksrotation"
  },
  "task-left-1": {
    "src": "/audio/tutorial/task-left-1.mp3",
    "title": "Linksrotation kennenlernen"
  },
  "task-left-2": {
    "src": "/audio/tutorial/task-left-2.mp3",
    "title": "Linksrotation durchführen"
  },
  "task-left-3": {
    "src": "/audio/tutorial/task-left-3.mp3",
    "title": "Weitere Kratzbäume ausbalancieren"
  },
  "intro-right": {
    "src": "/audio/tutorial/intro-right.mp3",
    "title": "Die Rechtsrotation"
  },
  "task-right-1": {
    "src": "/audio/tutorial/task-right-1.mp3",
    "title": "Rechtsrotation kennenlernen"
  },
  "task-right-2": {
    "src": "/audio/tutorial/task-right-2.mp3",
    "title": "Rechtsrotation durchführen"
  },
  "task-right-3": {
    "src": "/audio/tutorial/task-right-3.mp3",
    "title": "Weitere Kratzbäume ausbalancieren"
  },
  "intro-chaos": {
    "src": "/audio/tutorial/intro-chaos.mp3",
    "title": "Nicht jedes Problem löst sich durch Rotation"
  },
  "task-chaos-rotate": {
    "src": "/audio/tutorial/task-chaos-rotate.mp3",
    "title": "Kratzbaum ausbalancieren"
  },
  "task-chaos-search": {
    "src": "/audio/tutorial/task-chaos-search.mp3",
    "title": "Die verschwundene Katze"
  },
  "task-chaos-swap-old": {
    "src": "/audio/tutorial/task-chaos-swap-old.mp3",
    "title": "Wieder Ordnung einbringen (ältere Nummerierung)"
  },
  "intro-lr": {
    "src": "/audio/tutorial/intro-lr.wav",
    "title": "Die Links-Rechts-Rotation"
  },
  "task-lr-1": {
    "src": "/audio/tutorial/task-lr-1.wav",
    "title": "Links-Rechts-Rotation kennenlernen"
  },
  "task-lr-2": {
    "src": "/audio/tutorial/task-lr-2.wav",
    "title": "Links-Rechts-Rotation durchführen"
  },
  "task-lr-3": {
    "src": "/audio/tutorial/task-lr-3.wav",
    "title": "Weitere Kratzbäume ausbalancieren"
  },
  "intro-rl": {
    "src": "/audio/tutorial/intro-rl.wav",
    "title": "Die Rechts-Links-Rotation"
  },
  "task-rl-1": {
    "src": "/audio/tutorial/task-rl-1.wav",
    "title": "Rechts-Links-Rotation kennenlernen"
  },
  "task-rl-2": {
    "src": "/audio/tutorial/task-rl-2.wav",
    "title": "Rechts-Links-Rotation durchführen"
  },
  "task-rl-3": {
    "src": "/audio/tutorial/task-rl-3.wav",
    "title": "Weitere Kratzbäume ausbalancieren"
  },
  "task-chaos-swap": {
    "src": "/audio/tutorial/task-chaos-swap.wav",
    "title": "Wieder Ordnung einbringen"
  },
  "intro-workshop": {
    "src": "/audio/tutorial/intro-workshop.mp3",
    "title": "Freeroam-Werkstatt"
  }
} satisfies Record<string, TutorialRecording>;

export type TutorialAudioId = keyof typeof TUTORIAL_AUDIO;

/** New recordings contain exactly one text card each. Supplied filenames use
 * the bare level number for the first part, then .1 and .2 for subsequent parts. */
function cards(fileLevel: string, count: number, title: string): TutorialRecording[] {
  return Array.from({ length: count }, (_, index) => ({
    src: `/audio/tutorial/cards/level-${fileLevel}-card-${index + 1}.mp3`,
    title: `${title} – Karte ${index + 1}`,
  }));
}

const CARD_AUDIO = {
  "1.1": cards("1", 5, "Suchbäume erkennen"),
  "1.2": cards("1.1", 4, "Fehler finden"),
  "1.3": cards("1.2", 4, "Suchpfad verfolgen"),
  "2": cards("2", 5, "Suchen & Tauschen"),
  "3": cards("3", 5, "Bäume einordnen"),
  "4": cards("4", 5, "Balancefaktoren verstehen"),
  "5.1": cards("5", 4, "Zahl einfügen"),
  "5.2": cards("5.1", 3, "Folgen des Einfügens"),
  "5.3": cards("5.2", 3, "Extremfall"),
  "6.1": cards("6", 3, "Katze löschen"),
  "6.2": cards("6.1", 3, "Löschen mit einem Kind"),
  "6.3": cards("6.2", 4, "Löschen mit zwei Kindern"),
  "7.1": cards("7", 5, "Linksrotation"),
  "7.2": cards("7", 5, "Linksrotation"),
  "7.3": cards("7", 5, "Linksrotation"),
  "8.1": cards("8", 5, "Rechtsrotation"),
  "8.2": cards("8", 5, "Rechtsrotation"),
  "8.3": cards("8", 5, "Rechtsrotation"),
  "9.1": cards("9", 5, "Links-Rechts-Rotation"),
  "9.2": cards("9", 5, "Links-Rechts-Rotation"),
  "9.3": cards("9", 5, "Links-Rechts-Rotation"),
  "10.1": cards("10", 5, "Rechts-Links-Rotation"),
  "10.2": cards("10", 5, "Rechts-Links-Rotation"),
  "10.3": cards("10", 5, "Rechts-Links-Rotation"),
  "11.rotate": cards("11", 4, "Chaos-Kratzbaum ausgleichen"),
  "11.swap": cards("11.1", 4, "Suchbaumordnung wiederherstellen"),
  "12": cards("12", 6, "Freies Spiel"),
};

export const TUTORIAL_AUDIO = CARD_AUDIO satisfies Record<string, TutorialRecording[]>;

/** Each card has its own clip. Later rotation rounds change only their first
 * card; no recording was supplied for those round-specific introductions. */
export function recordingForPage(id: TutorialAudioId, page: number): TutorialRecording | undefined {
  if (page === 0 && /^(7|8|9|10)\.[23]$/.test(id)) return undefined;
  return TUTORIAL_AUDIO[id][page];
}