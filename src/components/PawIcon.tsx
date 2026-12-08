/** The paw from the tutorial dialog: four toes and a pad, drawn as outlines. */
export default function PawIcon({ className, background, stroke = "currentColor", strokeWidth = 6 }: { className?: string; background?: string; stroke?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true" focusable="false" className={className}>
      {background && <circle cx="200" cy="200" r="200" fill={background} />}
      <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="164" cy="135" rx="32" ry="42" transform="rotate(-12 164 135)" />
        <ellipse cx="233" cy="135" rx="31" ry="42" transform="rotate(12 233 135)" />
        <ellipse cx="114" cy="192" rx="28" ry="39" transform="rotate(-25 114 192)" />
        <ellipse cx="286" cy="190" rx="28" ry="39" transform="rotate(25 286 190)" />
        <path d="M 200 184 C 177 184 167 215 146 239 C 128 260 112 279 117 296 C 122 320 160 309 182 303 C 194 299 203 299 217 303 C 243 312 277 321 280 295 C 282 274 264 253 248 233 C 229 210 223 184 200 184 Z" />
      </g>
    </svg>
  );
}
