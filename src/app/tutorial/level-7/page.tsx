import { Suspense } from "react";
import LeftRightRotationChallenge from "@/components/level/LeftRightRotationChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelSevenPage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><LeftRightRotationChallenge /></TutorialSession></Suspense>;
}
