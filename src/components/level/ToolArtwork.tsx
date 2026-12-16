"use client";

import { useId } from "react";
import basket from "../../../public/assets/cat-basket.png";
import carrier from "../../../public/assets/cat-carrier.png";

/** Two passes let the waiting cat sit between the back and front of the bed. */
export function BasketArtwork({ transform, part = "back" }: { transform: string; part?: "back" | "front" }) {
  const clip = useId().replaceAll(":", "");
  return <g transform={transform} pointerEvents="none" aria-hidden="true" data-tool-art={`basket-${part}`}>
    <svg x={-85} y={-136} width={170} height={136} viewBox="0 0 1402 1122" preserveAspectRatio="xMidYMax meet" overflow="visible">
      {part === "front" && <defs><clipPath id={`${clip}-rim`}><path d="M0 450 L100 510 C160 570 220 610 300 634 C400 665 500 680 590 679 L610 650 L660 610 Q730 550 800 550 Q855 542 900 547 Q950 552 985 533 L1015 530 Q1070 493 1120 496 L1402 410 V1122 H0 Z" /></clipPath></defs>}
      {part === "front" && <defs><clipPath id={`${clip}-blanket`}><path d="M590 685 Q630 620 700 580 Q765 540 835 548 Q880 537 915 551 Q965 526 1000 536 Q1060 491 1120 495 Q1140 515 1100 550 Q1135 750 1140 965 Q1100 1030 1050 1015 Q1000 1080 950 1035 Q890 1080 850 1040 Q805 1080 770 1040 L700 790 Q680 700 590 685 Z" /></clipPath></defs>}
      <image href={basket.src} width={1402} height={1122} clipPath={part === "front" ? `url(#${clip}-rim)` : undefined} />
      {part === "front" && <image href={basket.src} width={1402} height={1122} clipPath={`url(#${clip}-blanket)`} />}
    </svg>
  </g>;
}

export function CarrierArtwork({ value }: { value?: number }) {
  return <g pointerEvents="none" aria-hidden="true" data-tool-art="carrier">
    <image href={carrier.src} x={0} y={-15} width={140} height={128} preserveAspectRatio="xMidYMid meet" />
    {value !== undefined && <g><circle cx={43} cy={62} r={14} fill="#fff8e9" stroke="#2f4a3b" strokeWidth={1.7} /><text x={43} y={63} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={800} fill="#263d31">{value}</text></g>}
  </g>;
}
