import medium from "../../public/assets/cat-front.png";
import round from "../../public/assets/cat-front-round.png";
import slim from "../../public/assets/cat-front-slim.png";

/** Appearance follows the current BF: negative = slim, zero = medium,
 * positive = round. It does not depend on the displayed number or BF setting. */
function variantFor(balanceFactor: number): number {
  return balanceFactor < 0 ? 2 : balanceFactor > 0 ? 1 : 0;
}

export function catSprite(balanceFactor: number): string {
  return [medium.src, round.src, slim.src][variantFor(balanceFactor)];
}

/** Match the number tag and gold connector to the scarf on each artwork. */
export function catTagOffset(balanceFactor: number): number {
  return [0, 3, -6][variantFor(balanceFactor)];
}

/** The round cutout has extra transparent space below its paws. */
export function catSpriteOffset(balanceFactor: number): number {
  return variantFor(balanceFactor) === 1 ? 6 : 0;
}

/** Enclose ears, whiskers, tail and paws, including the stroke's inner edge. */
export function catErrorRing(balanceFactor: number) {
  return [
    { cy: -61, rx: 64, ry: 80 },
    { cy: -61, rx: 69, ry: 84 },
    { cy: -69, rx: 64, ry: 86 },
  ][variantFor(balanceFactor)];
}
