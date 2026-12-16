import SearchTreeChallenge from "@/components/level/SearchTreeChallenge";
import TutorialSession from "@/components/level/TutorialSession";
import { Suspense } from "react";
import FindErrorChallenge from "@/components/level/FindErrorChallenge";
import SearchPathChallenge from "@/components/level/SearchPathChallenge";
import RepairSearchChallenge from "@/components/level/RepairSearchChallenge";
import TreeCategoryChallenge from "@/components/level/TreeCategoryChallenge";
import BalanceFactorChallenge from "@/components/level/BalanceFactorChallenge";
import LeftRotationChallenge from "@/components/level/LeftRotationChallenge";
import RightRotationChallenge from "@/components/level/RightRotationChallenge";
import LeftRightRotationChallenge from "@/components/level/LeftRightRotationChallenge";
import RightLeftRotationChallenge from "@/components/level/RightLeftRotationChallenge";
import ChaosTreeChallenge from "@/components/level/ChaosTreeChallenge";
import InsertChallenge from "@/components/level/InsertChallenge";
import FreeroamChallenge from "@/components/level/FreeroamChallenge";
import DeleteChallenge from "@/components/level/DeleteChallenge";

type Query = Promise<Record<string, string | string[] | undefined>>;
async function TutorialStart({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const part = process.env.NODE_ENV === "development" ? query.part : undefined;
  const level=String(part??"1.1").split(".")[0];
  const step=Math.max(0,Number(String(part).split(".")[1]??1)-1);
  const challenge = part==="1.2" ? <FindErrorChallenge/> : part==="1.3" ? <SearchPathChallenge/> : level==="2" ? <RepairSearchChallenge/> : level==="3" ? <TreeCategoryChallenge/> : level==="4" ? <BalanceFactorChallenge initialRound={Math.min(2,step)}/> : level==="5" ? <InsertChallenge initialStep={Math.min(2,step)}/> : level==="6" ? <DeleteChallenge initialStep={Math.min(2,step)}/> : level==="7" ? <LeftRotationChallenge initialRound={Math.min(2,step)}/> : level==="8" ? <RightRotationChallenge initialRound={Math.min(2,step)}/> : level==="9" ? <LeftRightRotationChallenge initialRound={Math.min(2,step)}/> : level==="10" ? <RightLeftRotationChallenge initialRound={Math.min(2,step)}/> : level==="11" ? <ChaosTreeChallenge initialPhase={part==="11.swap"?"swap":"rotate"}/> : level==="12" ? <FreeroamChallenge/> : <SearchTreeChallenge/>;
  return <TutorialSession key={`${String(part ?? "1.1")}-${String(query.jump ?? "")}`}>{challenge}</TutorialSession>;
}
export default function TutorialPage({ searchParams }: { searchParams: Query }) {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialStart searchParams={searchParams} /></Suspense>;
}
