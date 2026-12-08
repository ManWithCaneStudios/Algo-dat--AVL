import { Suspense } from "react";
import SearchTreeChallenge from "@/components/level/SearchTreeChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelOnePage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><SearchTreeChallenge /></TutorialSession></Suspense>;
}
