"use client";

import { useId, useState } from "react";
import { CircleArrowUp } from "lucide-react";

type TaskPanelProps = {
  title?: string;
  children?: React.ReactNode;
  className?: string;
  /** Optional von außen gesteuert, damit der Levelscreen den Arbeitsbereich mitverschieben kann */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

/**
 * Aufgaben-Panel des Levelscreens. Über den Pfeil im Kopf lässt sich der
 * Inhalt ein- und ausklappen. Ab `lg` wird es eingeklappt zu einem schmalen,
 * senkrechten Reiter am linken Rand; darunter klappt es wie bisher nach oben zu.
 */
export default function TaskPanel({
  title = "Aufgabe",
  children,
  className = "",
  open: controlledOpen,
  onOpenChange,
}: TaskPanelProps) {
  const [internalOpen, setInternalOpen] = useState(true);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value: boolean) => (onOpenChange ? onOpenChange(value) : setInternalOpen(value));
  const bodyId = useId();

  return (
    <aside
      aria-label={title}
      // eingeklappt nur so hoch wie der Kopf, auch wenn von außen eine feste Höhe gesetzt ist
      style={open ? undefined : { height: "auto" }}
      className={`flex flex-col rounded-(--lvl-radius) bg-sage-light shadow-[0_8px_24px_-14px_rgba(20,20,20,0.35)] ${className}`}
    >
      <header
        // eingeklappt ab lg: senkrechter Reiter, Titel von unten nach oben, Pfeil darunter; der ganze Reiter klappt auf
        onClick={open ? undefined : () => setOpen(true)}
        className={`flex h-(--lvl-panel-head) shrink-0 items-center gap-[calc(var(--lvl-icon)*0.9)] px-[calc(var(--lvl-icon)*1)] ${open ? "" : "lg:h-auto lg:cursor-pointer lg:flex-col-reverse lg:gap-[calc(var(--lvl-icon)*0.7)] lg:px-0 lg:py-[calc(var(--lvl-icon)*1.4)]"}`}
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={open ? "Aufgabe einklappen" : "Aufgabe ausklappen"}
          onClick={(event) => {
            event.stopPropagation();
            setOpen(!open);
          }}
          className="rounded-full text-ink transition-transform duration-200 hover:scale-105 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-forest"
        >
          <CircleArrowUp
            aria-hidden="true"
            strokeWidth={2}
            // Unter lg zeigt der Pfeil nach oben/unten, ab lg nach links (einklappen) bzw. rechts (ausklappen)
            className={`size-(--lvl-icon) transition-transform duration-200 ${open ? "lg:-rotate-90" : "rotate-180 lg:rotate-90"}`}
          />
        </button>
        <h2 className={`text-(length:--lvl-panel-text) font-bold ${open ? "" : "lg:rotate-180 lg:[writing-mode:vertical-rl]"}`}>{title}</h2>
      </header>

      <div
        id={bodyId}
        hidden={!open}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-(--lvl-radius) bg-cream-light p-[calc(var(--lvl-icon)*1.4)]"
      >
        {children}
      </div>
    </aside>
  );
}
