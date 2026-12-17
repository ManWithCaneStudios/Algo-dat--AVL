import { Suspense } from "react";
import ChaosTreeChallenge from "@/components/level/ChaosTreeChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelElevenPage() {
  return <LevelGate level={11}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><ChaosTreeChallenge /></TutorialSession></Suspense></LevelGate>;
}
