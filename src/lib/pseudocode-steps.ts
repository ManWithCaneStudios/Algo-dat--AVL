import { parentOf, type LeftRotation } from "./rotation";
import type { TreeNode } from "./search-tree";

const ref = (node: TreeNode | undefined) => node ? `Knoten(${node.value})` : "LEER";

/** A manual click is an observation/choice, never an automatic traversal. */
export function manualVisitLines(node: TreeNode, target: number, first: boolean, root: number, insertion = false): string[] {
  const side = target < node.value ? "left" : "right";
  return [
    ...(first ? [`Ziel ← ${target}`, `Suchstart ← Knoten(${root})`, "Pfad ← leere Liste"] : []),
    `gewählt ← Knoten(${node.value})`, "Pfad.anhängen(gewählt.wert)",
    `Ziel = gewählt.wert → ${target === node.value ? "wahr" : "falsch"}`,
    ...(target === node.value ? ["Suchziel an dieser Katze erreicht", "Pfad bleibt bis zum Bestätigen bearbeitbar"] : [
      `Ziel < gewählt.wert → ${target < node.value ? "wahr" : "falsch"}`,
      `nächsterNachRegel ← gewählt.${side === "left" ? "links" : "rechts"}`,
      `nächsterNachRegel ← ${ref(node[side])}`,
      node[side] ? "Warte auf die nächste Knotenauswahl" : insertion ? "Nächster Schritt: Einfügeplatz auswählen" : "Hier endet der Suchast am leeren Platz",
    ]),
  ];
}

export function automaticVisitLines(value: number, target: number): string[] {
  return [`aktuell ← Knoten(${value})`, "aktuell ≠ LEER → wahr", `Ziel = aktuell.wert → ${target === value ? "wahr" : "falsch"}`,
    ...(target === value ? ["gib aktuell als gefunden zurück"] : [`Ziel < aktuell.wert → ${target < value ? "wahr" : "falsch"}`, `nächster ← aktuell.${target < value ? "links" : "rechts"}`, "Setze die Suche beim nächsten Animationsschritt mit nächster fort"]),
  ];
}

export function rotationLines(plan: Pick<LeftRotation, "pivot" | "lifted" | "shelf" | "direction">, before: TreeNode): string[] {
  const side = plan.direction === "left" ? "rechts" : "links";
  const inner = side === "rechts" ? "links" : "rechts";
  const parent = parentOf(before, plan.pivot);
  return [`p ← Knoten(${plan.pivot})`, `kind ← p.${side}`, `innen ← kind.${inner}`,
    ...(parent ? [`eltern ← Knoten(${parent.value})`] : []),
    ...(plan.shelf ? [`Ablage.hinzufügen(innen)`, `kind.${inner} ← LEER`] : []),
    `p.${side} ← LEER`,
    parent ? `eltern.${parent.left?.value === plan.pivot ? "links" : "rechts"} ← kind` : "Wurzel ← kind",
    `kind.${inner} ← p`, "Höhen und BF von unten nach oben neu berechnen",
    ...(plan.shelf ? ["Innerer Ast wartet auf manuelles Einsetzen"] : []),
  ];
}

/** A concrete description of the resulting links, including deliberately
 * incorrect player choices. References are captured before applying changes. */
export function changedLinkLines(before: TreeNode | undefined, after: TreeNode | undefined): string[] {
  const nodes = (tree: TreeNode | undefined): TreeNode[] => tree ? [tree, ...nodes(tree.left), ...nodes(tree.right)] : [];
  const old = new Map(nodes(before).map(n => [n.value, n]));
  const next = nodes(after);
  const changes: string[] = [];
  const references = new Set<number>();
  if (before?.value !== after?.value) { if(after)references.add(after.value); changes.push(`Wurzel ← ${after ? `k${after.value}` : "LEER"}`); }
  for (const n of next) for (const side of ["left", "right"] as const) {
    if (old.get(n.value)?.[side]?.value !== n[side]?.value) {
      references.add(n.value); if(n[side])references.add(n[side]!.value);
      changes.push(`k${n.value}.${side === "left" ? "links" : "rechts"} ← ${n[side] ? `k${n[side]!.value}` : "LEER"}`);
    }
  }
  const lines = [...references].map(value=>`k${value} ← Knoten(${value})`);
  lines.push(...changes);
  lines.push("Höhen und BF von unten nach oben neu berechnen");
  return lines;
}
