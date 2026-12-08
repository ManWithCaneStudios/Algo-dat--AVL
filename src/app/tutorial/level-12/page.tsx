import { Suspense } from "react";
import FreeroamChallenge from "@/components/level/FreeroamChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelTwelvePage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><FreeroamChallenge /></TutorialSession></Suspense>;
}
