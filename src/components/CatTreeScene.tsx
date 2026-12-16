/**
 * Dekorative Szene der Startseite nach dem Design: Salbei- und Sandfläche im Hintergrund, die Pfosten des
 * Kratzbaums als Asset (posts.png, schon im Design angeordnet), die Plattformen darüber sowie
 * Pflanze und Katze als Bild-Assets.
 *
 * Alle Koordinaten beziehen sich auf die 1920x1080-Blaupause.
 */

type Rect = { x: number; y: number; w: number; h: number };

// Horizontale Plattformen (liegen über den Pfosten und verdecken deren obere Enden)
const platforms: Rect[] = [
  { x: 1462, y: 103, w: 346, h: 46 }, // oben, mit Pflanze
  { x: 1273, y: 324, w: 479, h: 69 }, // reicht bis unter den kurzen Pfosten darüber (keine Lücke)
  { x: 1402, y: 593, w: 350, h: 64 },
  { x: 1030, y: 775, w: 532, h: 64 }, // Plattform der Katze
  { x: 900, y: 929, w: 308, h: 65 },
];

export default function CatTreeScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {/* Hintergrund: Salbei-Kreis, rechts von seiner Mitte bis zum Rand gefüllt, davor der Sandkreis */}
      <circle cx={1525} cy={407} r={446} className="fill-sage" />
      <rect x={1525} y={0} width={395} height={1080} className="fill-sage" />
      <circle cx={1230} cy={949} r={349} className="fill-sand" />

      {/* Kratzbaum: alle Pfosten in einem Asset (1091x1364), darüber die Plattformen */}
      <image href="/assets/posts.png" x={944} y={140} width={761.5} height={952} />
      {platforms.map((p, i) => (
        <rect
          key={i}
          x={p.x}
          y={p.y}
          width={p.w}
          height={p.h}
          rx={10}
          strokeWidth={2.5}
          className="fill-wood stroke-outline"
        />
      ))}

      {/* Hängepflanze auf der obersten Plattform (Asset 372x785) */}
      <image href="/assets/plant.png" x={1498} y={5} width={274} height={578} />

      {/* Katze auf der großen Plattform (Asset 482x808) */}
      <image href="/assets/cat.png" x={1152} y={435} width={206} height={346} />
    </svg>
  );
}
