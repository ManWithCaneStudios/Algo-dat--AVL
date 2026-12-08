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
import DeleteChallenge from "@/components/level/DeleteChallenge";

type Query = Promise<Record<string, string | string[] | undefined>>;
async function TutorialStart({ searchParams }: { searchParams: Query }) {
  const query = await searchParams;
  const part = process.env.NODE_ENV === "development" ? query.part : undefined;
  const challenge = part === "1.2" ? <FindErrorChallenge /> : part === "1.3" ? <SearchPathChallenge /> : part === "2" ? <RepairSearchChallenge /> : part === "3" ? <TreeCategoryChallenge /> : part === "4.3" ? <BalanceFactorChallenge initialRound={2} /> : part === "5.3" ? <InsertChallenge initialStep={2} /> : part === "6.3" ? <DeleteChallenge initialStep={2} /> : part === "7.3" ? <LeftRotationChallenge initialRound={2} /> : part === "8.3" ? <RightRotationChallenge initialRound={2} /> : part === "9.3" ? <LeftRightRotationChallenge initialRound={2} /> : part === "10.3" ? <RightLeftRotationChallenge initialRound={2} /> : part === "11" ? <ChaosTreeChallenge /> : <SearchTreeChallenge />;
  return <TutorialSession key={String(part ?? "1.1")}>{challenge}</TutorialSession>;
}
export default function TutorialPage({ searchParams }: { searchParams: Query }) {
  return <Suspense fallback={<p className="m-auto p-8">Kratzbäume werden vorbereitet …</p>}><TutorialStart searchParams={searchParams} /></Suspense>;
}
