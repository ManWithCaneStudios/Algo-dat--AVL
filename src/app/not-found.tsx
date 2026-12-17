import type { Metadata } from "next";
import PlaceholderPage from "@/components/PlaceholderPage";

export const metadata: Metadata = { title: "Seite nicht gefunden · AVL Tutorial" };

/** Shown for every address that does not exist, e.g. /tutorial/level-13. */
export default function NotFound() {
  return (
    <PlaceholderPage
      title="Hier sitzt keine Katze"
      text="Diese Seite gibt es leider nicht. Vielleicht hat sich die Adresse verlaufen, so wie eine Katze im falschen Teilbaum."
    />
  );
}
