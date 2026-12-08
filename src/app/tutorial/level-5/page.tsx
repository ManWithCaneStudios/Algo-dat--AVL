import { Suspense } from "react";
import InsertChallenge from "@/components/level/InsertChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelFivePage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><InsertChallenge /></TutorialSession></Suspense>;
}
