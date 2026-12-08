"use client";

import TreeEditChallenge from "./TreeEditChallenge";

export default function DeleteChallenge({ initialStep = 0 }: { initialStep?: number }) {
  return <TreeEditChallenge kind="delete" initialStep={initialStep} />;
}
