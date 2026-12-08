import { Suspense } from "react";
import DeleteChallenge from "@/components/level/DeleteChallenge";
import TutorialSession from "@/components/level/TutorialSession";

export default function LevelSixPage() {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialSession><DeleteChallenge /></TutorialSession></Suspense>;
}
