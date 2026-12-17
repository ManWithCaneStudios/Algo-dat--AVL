import { Suspense } from "react";
import SearchTreeChallenge from "@/components/level/SearchTreeChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelOnePage() {
  return <LevelGate level={1}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><SearchTreeChallenge /></TutorialSession></Suspense></LevelGate>;
}
