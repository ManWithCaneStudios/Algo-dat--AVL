import ScreenFrame from "@/components/ScreenFrame";
import SettingsPanel from "@/components/SettingsPanel";

export default function EinstellungenPage() {
  return (
    <ScreenFrame title="Einstellungen">
      <div className="paw-scroll min-h-0 flex-1 overflow-y-auto px-[max(14px,calc(40*var(--u)))] pb-[max(20px,calc(40*var(--u)))]">
        <SettingsPanel className="mx-auto w-full max-w-[40em] text-[max(1rem,calc(24*var(--u)))]" />
      </div>
    </ScreenFrame>
  );
}
