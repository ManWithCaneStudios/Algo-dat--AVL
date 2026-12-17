import { Suspense } from "react";
import DeleteChallenge from "@/components/level/DeleteChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelSixPage() {
  return <LevelGate level={6}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><DeleteChallenge /></TutorialSession></Suspense></LevelGate>;
}
