import { Suspense } from "react";
import RightLeftRotationChallenge from "@/components/level/RightLeftRotationChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelEightPage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><RightLeftRotationChallenge /></TutorialSession></Suspense>;
}
