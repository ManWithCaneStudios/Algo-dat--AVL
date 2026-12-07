"use client";

import RotationChallenge from "./RotationChallenge";

export default function RightRotationChallenge({ initialRound = 0 }: { initialRound?: number }) {
  return <RotationChallenge direction="right" initialRound={initialRound} />;
}
