import { Suspense } from "react";
import RepairSearchChallenge from "@/components/level/RepairSearchChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelTwoPage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><RepairSearchChallenge /></TutorialSession></Suspense>;
}
