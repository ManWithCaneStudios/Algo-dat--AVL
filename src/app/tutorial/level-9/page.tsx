import { Suspense } from "react";
import LeftRightRotationChallenge from "@/components/level/LeftRightRotationChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelNinePage() {
  return <LevelGate level={9}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><LeftRightRotationChallenge /></TutorialSession></Suspense></LevelGate>;
}
