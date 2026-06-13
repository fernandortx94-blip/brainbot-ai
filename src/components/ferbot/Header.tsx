import { Menu, Settings, EyeOff } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthGate";

export const SECTIONS = [
  { id: "chat", title: "Chat Inteligente" },
  { id: "images", title: "Imágenes" },
  { id: "translator", title: "Traductor" },
  { id: "hologram", title: "Calculadora" },
] as const;

export type SectionId = typeof SECTIONS[number]["id"];

export function BrainbotHeader({
  index,
  onMenu,
  onSettings,
}: {
  index: number;
  onMenu: () => void;
  onSettings: () => void;
}) {
  const section = SECTIONS[index];
  const { isGuest } = useAuthSession();
  return (
    <div className="pointer-events-none fixed left-0 right-0 top-0 z-40 flex items-start justify-between px-3 pt-3">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full glass-strong pl-2 pr-5 shadow-float" style={{ height: 56 }}>
        <div className="relative flex h-10 w-10 items-center justify-center rounded-full overflow-hidden shadow-glow animate-pulse-glow">
          <img src="/images/ferbot-icon.png" alt="Brainbot" loading="lazy" decoding="async" className="h-full w-full object-cover" />
        </div>
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-bold tracking-wide text-gradient-primary font-mono-tech">BRAINBOT.AI</span>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground font-mono-tech">{section.title}</span>
        </div>
      </div>
      <div className="pointer-events-auto flex items-center gap-2">
        {isGuest && (
          <div className="hidden sm:flex items-center gap-1 rounded-full border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            <EyeOff className="h-3 w-3" />
            Invitado
          </div>
        )}
        <button
          onClick={onSettings}
          aria-label="Ajustes"
          className="flex items-center justify-center rounded-2xl glass-strong shadow-float hover:border-primary/40 transition-all hover:shadow-glow"
          style={{ width: 48, height: 48 }}
        >
          <Settings className="h-6 w-6 text-primary transition-transform hover:rotate-90" />
        </button>
        <button
          onClick={onMenu}
          aria-label="Abrir menú"
          className="flex items-center justify-center rounded-2xl glass-strong shadow-float hover:border-primary/40 transition-all hover:shadow-glow"
          style={{ width: 48, height: 48 }}
        >
          <Menu className="h-6 w-6 text-primary" />
        </button>
      </div>
    </div>
  );
}

export function DotsIndicator({ index, count, onSelect }: { index: number; count: number; onSelect: (i: number) => void }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-[76px] z-30 -translate-x-1/2">
      <div className="pointer-events-auto flex items-center gap-1.5 rounded-full glass px-3 py-1.5 shadow-soft">
        {Array.from({ length: count }).map((_, i) => (
          <button
            key={i}
            onClick={() => onSelect(i)}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === index ? "w-6 bg-gradient-primary shadow-glow" : "w-1.5 bg-muted hover:bg-primary/40"}`}
            aria-label={`Sección ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
