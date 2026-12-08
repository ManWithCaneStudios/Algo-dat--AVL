import { Suspense } from "react";
import ChaosTreeChallenge from "@/components/level/ChaosTreeChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelElevenPage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><ChaosTreeChallenge /></TutorialSession></Suspense>;
}
