import { Suspense } from "react";
import RepairSearchChallenge from "@/components/level/RepairSearchChallenge";
import LevelGate from "@/components/level/LevelGate";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelTwoPage() {
  return <LevelGate level={2}><Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><RepairSearchChallenge /></TutorialSession></Suspense></LevelGate>;
}
