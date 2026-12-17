"use client";

import { Fragment, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import AudioController from "@/components/AudioController";
import Home from "@/app/page";
import KapitelPage from "@/app/kapitel/page";
import EinstellungenPage from "@/app/einstellungen/page";
import BeendenPage from "@/app/beenden/page";
import NotFound from "@/app/not-found";
import Level1 from "@/app/tutorial/level-1/page";
import Level2 from "@/app/tutorial/level-2/page";
import Level3 from "@/app/tutorial/level-3/page";
import Level4 from "@/app/tutorial/level-4/page";
import Level5 from "@/app/tutorial/level-5/page";
import Level6 from "@/app/tutorial/level-6/page";
import Level7 from "@/app/tutorial/level-7/page";
import Level8 from "@/app/tutorial/level-8/page";
import Level9 from "@/app/tutorial/level-9/page";
import Level10 from "@/app/tutorial/level-10/page";
import Level11 from "@/app/tutorial/level-11/page";
import Level12 from "@/app/tutorial/level-12/page";
import { currentRoute, splitRoute, subscribeRoute } from "./shims/navigation";

/*
 * Entry of the hand-in version (npm run build:abgabe). It shows the same pages as the website,
 * but chooses them by the part after "#", so index.html also works when opened as a file.
 */
const LEVELS: ReactNode[] = [<Level1 key={1} />, <Level2 key={2} />, <Level3 key={3} />, <Level4 key={4} />, <Level5 key={5} />, <Level6 key={6} />,
  <Level7 key={7} />, <Level8 key={8} />, <Level9 key={9} />, <Level10 key={10} />, <Level11 key={11} />, <Level12 key={12} />];
const PAGES: Record<string, ReactNode> = {
  "/": <Home />,
  "/kapitel": <KapitelPage />,
  "/einstellungen": <EinstellungenPage />,
  "/beenden": <BeendenPage />,
  // The website's /tutorial starts Level 1 outside the development version.
  "/tutorial": LEVELS[0],
};

function pageFor(path: string): ReactNode {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const level = /^\/tutorial\/level-(\d+)$/.exec(clean);
  return PAGES[clean] ?? (level ? LEVELS[Number(level[1]) - 1] : undefined) ?? <NotFound />;
}

function App() {
  const route = useSyncExternalStore(subscribeRoute, currentRoute, () => "/");
  useEffect(() => { window.scrollTo(0, 0); }, [route]);
  return <>
    {/* A new route is a new page, as with the website's navigation. */}
    <Fragment key={route}>{pageFor(splitRoute(route).path)}</Fragment>
    <AudioController />
  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
