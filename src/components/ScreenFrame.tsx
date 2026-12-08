import Image from "next/image";
import Link from "next/link";
import { House } from "lucide-react";

type ScreenFrameProps = {
  title: string;
  /** Optional element on the right of the header, e.g. the star counter */
  aside?: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Frame of the menu screens (chapter selection, settings): a cream card on the sage background with the
 * "Menü" button and a centered title. From `lg` on it fills the viewport and the content scrolls inside.
 */
export default function ScreenFrame({ title, aside, children }: ScreenFrameProps) {
  return (
    <main className="relative isolate flex flex-1 flex-col bg-sage p-3 text-ink sm:p-[max(16px,calc(40*var(--u)))] lg:h-dvh lg:flex-none lg:overflow-hidden">
      {/* Soft shapes in the background, like on the level screens */}
      <svg viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className="absolute inset-0 -z-10 h-full w-full">
        <circle cx={60} cy={1120} r={430} fill="#b6c3ad" />
        <circle cx={1890} cy={120} r={300} fill="#b6c3ad" />
      </svg>
      <div className="relative flex min-h-0 flex-1 flex-col rounded-[max(22px,calc(44*var(--u)))] bg-cream shadow-[0_30px_80px_-40px_rgba(20,20,20,0.55)]">
        <Image src="/assets/plant-small.png" alt="" width={480} height={843} sizes="8vw" loading="eager"
          className="pointer-events-none absolute -top-[calc(34*var(--u))] -left-[calc(38*var(--u))] z-10 hidden w-[calc(120*var(--u))] lg:block" />
        <header className="grid shrink-0 grid-cols-[1fr_auto] items-center gap-3 px-[max(14px,calc(40*var(--u)))] pt-[max(14px,calc(32*var(--u)))] pb-[max(10px,calc(20*var(--u)))] md:grid-cols-[1fr_auto_1fr]">
          <Link
            href="/"
            className="flex h-(--lvl-btn-h) w-fit min-w-(--lvl-action-w) items-center gap-[calc(var(--lvl-icon)*0.3)] justify-self-start rounded-(--lvl-radius) bg-forest px-[calc(var(--lvl-icon)*0.9)] text-(length:--lvl-text) font-medium text-cream-light transition-[background-color,transform] duration-150 hover:bg-forest-dark active:scale-[0.985] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest"
          >
            <House aria-hidden="true" strokeWidth={1.75} className="size-(--lvl-icon)" />
            Menü
          </Link>
          <h1 className="order-last col-span-2 text-center text-[max(1.75rem,calc(56*var(--u)))] leading-tight font-extrabold tracking-tight md:order-none md:col-span-1">{title}</h1>
          <div className="justify-self-end">{aside}</div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </main>
  );
}
