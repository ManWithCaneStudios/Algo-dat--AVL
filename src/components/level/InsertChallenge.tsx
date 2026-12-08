"use client";

import TreeEditChallenge from "./TreeEditChallenge";

export default function InsertChallenge({ initialStep = 0 }: { initialStep?: number }) {
  return <TreeEditChallenge kind="insert" initialStep={initialStep} />;
}
