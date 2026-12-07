"use client";

import DoubleRotationChallenge from "./DoubleRotationChallenge";

export default function LeftRightRotationChallenge({ initialRound = 0 }: { initialRound?: number }) {
  return <DoubleRotationChallenge kind="left-right" initialRound={initialRound} />;
}
