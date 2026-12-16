"use client";

import { useId } from "react";

type Props = {
  x?: number | string; y?: number | string;
  width: number | string; height: number | string;
  transform?: string; opacity?: number;
};

/** Local coordinates keep the curved sisal wraps centred on every post,
 * including diagonal and animated branches. Spacing follows the supplied art. */
export default function TreePost({ x = 0, y = 0, width, height, transform, opacity }: Props) {
  const id = useId().replaceAll(":", "");
  const h = Math.max(0, Number(height));
  if (!h) return null;
  // Extend the rounded end beneath its seat/base so the curved corners cannot
  // leave a visible gap. The platform is drawn in front of this overlap.
  const shape = `M.6 .8 Q12 -.6 23.4 .6 L23.1 ${h + 3} Q12 ${h + 7} .9 ${h + 2.2} Z`;
  const grooves = [];
  const spacing = [6.8, 7.6, 6.2, 8.1, 7.1, 6.6, 7.9, 6.9, 7.4];
  for (let row = 0, at = 5; at < h; row++, at += spacing[row % spacing.length]) {
    const lean = Math.sin(row * 1.7) * .85;
    const sag = 3.2 + Math.sin(row * 2.3) * .75;
    grooves.push(<path key={row} d={`M-.5 ${at} C${6 + lean} ${at + sag} ${15 + lean} ${at + sag + .7} 24.5 ${at + lean}`}
      fill="none" stroke="#b88a5c" strokeWidth=".75" strokeLinecap="round" opacity=".8" />);
  }
  return <g transform={transform} opacity={opacity} pointerEvents="none" aria-hidden="true" data-tree-post="organic">
    <svg x={x} y={y} width={width} height={h} viewBox={`0 0 24 ${h}`} preserveAspectRatio="none" overflow="visible">
      <defs>
        <clipPath id={`${id}-clip`}><path d={shape} /></clipPath>
        <linearGradient id={`${id}-shade`}><stop stopColor="#dfb181" /><stop offset=".35" stopColor="#edc596" /><stop offset=".8" stopColor="#edc596" /><stop offset="1" stopColor="#e5b98a" /></linearGradient>
      </defs>
      <path d={shape} fill={`url(#${id}-shade)`} stroke="none" />
      <g clipPath={`url(#${id}-clip)`}>
        <path d="M0 0 H24 V3.5 Q12 9 0 4 Z" fill="#c4976e" stroke="none" />
        {grooves}
      </g>
      <path d={shape} fill="none" stroke="#44372c" strokeWidth="1.3" />
    </svg>
  </g>;
}
