/*
 * Bausteine der Steuerungskarte unter dem Aufgaben-Panel: Fortschritt, Überschriften, Rückmeldungen
 * und Buttons im Stil der Blaupause.
 */

/** „Baum 2/5“ mit Segmenten; die Segmente bis zum aktuellen Baum sind gefüllt. */
export function TreeProgress({ current, total, label = "Baum" }: { current: number; total: number; label?: string }) {
  return (
    <div className="flex flex-col items-center gap-[max(6px,calc(10*var(--u)))]" role="group" aria-label={`${label} ${current} von ${total}`}>
      <p aria-hidden="true" className="text-[max(1.0625rem,calc(26*var(--u)))] leading-none font-extrabold">{label} {current}/{total}</p>
      <div aria-hidden="true" className="flex gap-[max(5px,calc(10*var(--u)))]">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={`h-[max(4px,calc(6*var(--u)))] rounded-full ${total <= 3 ? "w-[max(44px,calc(90*var(--u)))]" : "w-[max(30px,calc(57*var(--u)))]"} ${index < current ? "bg-forest" : "bg-[#d7d3c5]"}`} />
        ))}
      </div>
    </div>
  );
}

export function CardHeading({ children }: { children: React.ReactNode }) {
  return <p className="text-[max(1rem,calc(24*var(--u)))] leading-tight font-extrabold">{children}</p>;
}

/** Rückmeldung der Szene; der Ton färbt den Kasten wie bisher unter dem Baum. */
export function CardMessage({ tone = "info", children, live = true }: { tone?: "info" | "error" | "success"; children: React.ReactNode; live?: boolean }) {
  return (
    <div role={live ? "status" : undefined} aria-atomic={live || undefined}
      className={`w-full rounded-[max(12px,calc(20*var(--u)))] border px-[max(10px,calc(18*var(--u)))] py-[max(8px,calc(12*var(--u)))] text-[0.85em] leading-snug text-ink ${tone === "error" ? "border-amber-700/30 bg-[#fff0d6]" : tone === "success" ? "border-[#b5c646] bg-[#f1f5d8]" : "border-transparent bg-[#f0e6dc]"}`}>
      {children}
    </div>
  );
}

const buttonBase =
  "inline-flex items-center justify-center gap-[0.4em] rounded-[max(14px,calc(22*var(--u)))] " +
  "transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] disabled:cursor-not-allowed " +
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest";
const regular = "min-h-[max(40px,calc(60*var(--u)))] px-[1em]";
const outline = "border-2 border-[#d6d2c5] bg-[#f9f2e9] text-ink hover:border-[#bfb8a5] hover:bg-white disabled:border-transparent disabled:bg-[#e3e0d6] disabled:text-ink/45";
/** Umrandeter Button der Karte (z. B. „Suchbaum“ / „Kein Suchbaum“) */
export const cardButton = `${buttonBase} ${regular} ${outline} font-semibold`;
/** Kleinere Nebenaktion, z. B. „Zurücksetzen“ */
export const cardButtonSmall = `${buttonBase} min-h-[max(36px,calc(50*var(--u)))] px-[0.9em] ${outline} font-semibold`;
/** Antwortknopf unter dem Baum (z. B. die Kategorien in Level 3) */
export const choiceButton = `${buttonBase} ${regular} ${outline} py-[0.35em] leading-tight font-normal`;
/** Hauptaktion der Karte (z. B. „Suchen“, „Nächster Baum“) */
const primary = "bg-forest font-semibold text-cream-light shadow-[0_6px_18px_-8px_rgba(47,74,59,0.6)] hover:bg-forest-dark disabled:bg-[#e3e0d6] disabled:text-ink/45 disabled:shadow-none";
export const cardPrimary = `${buttonBase} ${regular} ${primary}`;
/** Quadratischer Icon-Button neben einem Eingabefeld (Lupe beim Suchen) */
export const cardIconPrimary = `${buttonBase} ${primary} h-[max(40px,calc(56*var(--u)))] w-[max(52px,calc(78*var(--u)))] shrink-0`;

/*
 * Karten der Seitenleiste unter Hilfe/Code. Die Flächen `[data-dock]` sind nur der Untergrund:
 * Katzen, Äste und die Transportbox zeichnet die Szene genau dort hinein (siehe sceneDock.ts).
 */
const dockArea = "relative flex items-end justify-center rounded-[max(10px,calc(16*var(--u)))] bg-[#f0e6dc] p-[max(6px,calc(10*var(--u)))] " +
  "text-center text-[max(0.8125rem,calc(17*var(--u)))] leading-snug text-ink/60";

function SideCard({ title, grow = false, compact = false, children }: { title: string; grow?: boolean; compact?: boolean; children: React.ReactNode }) {
  return (
    <section aria-label={title} className={`side-card ${compact ? "side-card-compact" : ""} ${grow ? "lg:min-h-0 lg:flex-1" : ""}`}>
      <h2 className={`text-center leading-tight font-bold ${compact ? "text-[max(0.9375rem,calc(22*var(--u)))]" : "text-[max(1rem,calc(26*var(--u)))]"}`}>{title}</h2>
      {children}
    </section>
  );
}

/** Ablagestapel: Hier wartet ein Ast nach einer Rotation oder einem Löschen. */
export function ShelfPanel({ empty, hint = "Platz für einen ganzen Ast", grow = false }: { empty: boolean; hint?: string; grow?: boolean }) {
  return (
    <SideCard title="Ablagestapel" grow={grow}>
      <div data-dock="shelf" className={`${dockArea} border-2 border-dashed border-[#bdb5a6] ${grow ? "min-h-[max(90px,calc(120*var(--u)))] lg:flex-1" : "h-[max(150px,calc(240*var(--u)))]"}`}>
        {empty && <p>{hint}</p>}
      </div>
    </SideCard>
  );
}

/** Katzenkorb: Die neue Katze wartet hier auf ihren Platz. `compact` lässt im Freien Spiel Raum für die Ablage. */
export function BasketPanel({ empty = false, compact = false }: { empty?: boolean; compact?: boolean }) {
  return (
    <SideCard title="Katzenkorb" compact={compact}>
      <div data-dock="basket" className={`${dockArea} ${compact ? "h-[max(80px,calc(110*var(--u)))]" : "h-[max(96px,calc(150*var(--u)))]"}`}>
        {empty && <p className="self-center">Der Korb ist leer</p>}
      </div>
    </SideCard>
  );
}

/** Transportbox: Wer auszieht, kommt hier hinein. */
export function BoxPanel({ compact = false }: { compact?: boolean }) {
  return (
    <SideCard title="Transportbox" compact={compact}>
      <div data-dock="box" className={`${dockArea} ${compact ? "h-[max(64px,calc(84*var(--u)))]" : "h-[max(76px,calc(115*var(--u)))]"}`} />
    </SideCard>
  );
}
