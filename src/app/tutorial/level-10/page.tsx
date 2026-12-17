import { Suspense } from "react";
import RightLeftRotationChallenge from "@/components/level/RightLeftRotationChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelTenPage() {
  return <LevelGate level={10}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><RightLeftRotationChallenge /></TutorialSession></Suspense></LevelGate>;
}
