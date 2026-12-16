"use client";
import ErrorReview from "./ErrorReview";
import { CHALLENGES } from "@/lib/challenges";
import { levelHref } from "@/lib/levels";
import { dismissLevelResult, leaveLevel, useLevelToast } from "@/lib/progress";
import ResultDialog from "./ResultDialog";
export default function LevelToast({level,onContinue}:{level:number;onContinue?:()=>void}) {
 const result=useLevelToast();if(!result)return null;
 const challenge=CHALLENGES[result.level];
 // A wrong part: look at the mistake, then correct it right there.
 if(result.failed && result.part && result.errors?.length)return <ErrorReview key={result.id} cases={result.errors} retryLabel="Korrigieren" onRetry={dismissLevelResult} onClose={dismissLevelResult} />;
 if(result.failed && result.errors?.length)return <ErrorReview key={result.level} cases={result.errors} retryLabel="Level erneut versuchen" onRetry={()=>{leaveLevel();window.location.assign(levelHref(result.level));}} />;
 return <ResultDialog key={result.level} won title={`Level ${result.level} geschafft!`} stars={result.earned}
 text={result.passed?`Du hast das Level und die Challenge „${challenge.title}“ geschafft. Dafür erhältst du beide Sterne!`:`Das Level ist geschafft: Ein Stern gehört dir. Für den zweiten Stern gilt die Challenge „${challenge.title}“: ${challenge.text}`}
 onContinue={()=>{dismissLevelResult();if(result.level===level)onContinue?.();}} />;
}
