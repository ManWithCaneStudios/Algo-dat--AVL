import sheet from "../../../public/assets/tree-parts.png";
import smallPlant from "../../../public/assets/plant-small.png";
import largePlant from "../../../public/assets/plant.png";
import { persistentDecorations, type DecorationLayout } from "@/lib/tree-decoration";

/** Existing transparent art, with SVG viewports selecting the cave/toy from
 * the original sprite sheet. Decorative only: never captures input. */
export default function TreeDecorations({ hidden = false, sessionKey, fixedSeats = false, ...layout }: DecorationLayout & { hidden?: boolean; sessionKey: string; fixedSeats?: boolean }) {
  return <g aria-hidden="true" pointerEvents="none" visibility={hidden ? "hidden" : "visible"} data-tree-decorations="">
    {persistentDecorations(sessionKey, layout, fixedSeats).map((d, index) => {
      const plant = d.kind === "small-plant" ? smallPlant : largePlant;
      const crop = d.kind === "cave" ? "4 1158 348 260" : "612 997 94 212";
      return <g key={`${d.owner ?? "base"}-${index}`} data-tree-decoration={d.kind} data-owner={d.owner} data-x={d.x} data-y={d.y} data-width={d.width} data-height={d.height} transform={`translate(${d.x} ${d.y})`}>
        <g transform={d.mirrored ? `translate(${d.width} 0) scale(-1 1)` : undefined}>
          {d.kind === "cave" || d.kind === "toy" ? <svg width={d.width} height={d.height} viewBox={crop} overflow="hidden" preserveAspectRatio="none"><image href={sheet.src} width={1353} height={1430} /></svg> : <image href={plant.src} width={d.width} height={d.height} />}
          {d.kind === "toy" && <g stroke="#6e5031" strokeWidth="1.2" fill="none"><path d={`M${d.width * .51} 2 V12`} /><circle cx={d.width * .51} cy={1.5} r={1.7} fill="#c49a70" /></g>}
        </g>
      </g>;
    })}
  </g>;
}
