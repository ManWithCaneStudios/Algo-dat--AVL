import { Suspense } from "react";
import FreeroamChallenge from "@/components/level/FreeroamChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelTwelvePage() {
  return <LevelGate level={12}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><FreeroamChallenge /></TutorialSession></Suspense></LevelGate>;
}
