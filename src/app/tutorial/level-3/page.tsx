import { Suspense } from "react";
import TreeCategoryChallenge from "@/components/level/TreeCategoryChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelThreePage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><TreeCategoryChallenge /></TutorialSession></Suspense>;
}
