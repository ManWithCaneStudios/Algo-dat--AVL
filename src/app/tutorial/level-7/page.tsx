import { Suspense } from "react";
import LeftRotationChallenge from "@/components/level/LeftRotationChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelSevenPage() {
  return <LevelGate level={7}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><LeftRotationChallenge /></TutorialSession></Suspense></LevelGate>;
}
