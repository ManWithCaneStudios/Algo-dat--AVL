import { Suspense } from "react";
import TreeCategoryChallenge from "@/components/level/TreeCategoryChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelThreePage() {
  return <LevelGate level={3}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><TreeCategoryChallenge /></TutorialSession></Suspense></LevelGate>;
}
