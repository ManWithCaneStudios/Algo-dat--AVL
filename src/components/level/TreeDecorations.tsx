import sheet from "../../../public/assets/tree-parts.png";
import vine from "../../../public/assets/plant-small.png";
import { persistentDecorations, type DecorationLayout } from "@/lib/tree-decoration";

/** Existing transparent art only: the cave and the pompom toy are cut from the tree-parts sheet, the
 * vine is plant-small. Decorative only: never captures input, and fades out while the tree needs the room. */
const CROP = { cave: "4 1158 348 260", toy: "612 997 94 212" };

export default function TreeDecorations({ hidden = false, sessionKey, fixedSeats = false, ...layout }: DecorationLayout & { hidden?: boolean; sessionKey: string; fixedSeats?: boolean }) {
  return <g aria-hidden="true" pointerEvents="none" visibility={hidden ? "hidden" : "visible"} data-tree-decorations="">
    {persistentDecorations(sessionKey, layout, fixedSeats).map((d, index) =>
      <g key={`${d.owner ?? "base"}-${d.kind}-${index}`} className="tree-decoration" data-tree-decoration={d.kind} data-owner={d.owner} data-visible={d.visible}
        transform={`translate(${d.x} ${d.y})`} opacity={d.visible ? 1 : 0}>
        <g transform={d.mirrored ? `translate(${d.width} 0) scale(-1 1)` : undefined}>
          {d.kind === "vine"
            ? <image href={vine.src} width={d.width} height={d.height} />
            : <svg width={d.width} height={d.height} viewBox={CROP[d.kind]} overflow="hidden" preserveAspectRatio="none"><image href={sheet.src} width={1353} height={1430} /></svg>}
        </g>
      </g>)}
  </g>;
}
