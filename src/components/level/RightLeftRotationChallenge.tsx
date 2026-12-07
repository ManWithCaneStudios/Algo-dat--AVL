"use client";

import DoubleRotationChallenge from "./DoubleRotationChallenge";

export default function RightLeftRotationChallenge({ initialRound = 0 }: { initialRound?: number }) {
  return <DoubleRotationChallenge kind="right-left" initialRound={initialRound} />;
}
