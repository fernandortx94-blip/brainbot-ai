import { lazy, memo, Suspense, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Settings, Palette, Cpu, Mic, X, LogOut, EyeOff, AlertTriangle } from "lucide-react";
import { useAuthSession } from "@/components/auth/AuthGate";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const WallpaperSection = lazy(() => import("@/components/ferbot/sections/WallpaperSection").then(m => ({ default: memo(m.WallpaperSection) })));
const SystemSection = lazy(() => import("@/components/ferbot/sections/SystemSection").then(m => ({ default: memo(m.SystemSection) })));
const VoiceSection = lazy(() => import("@/components/ferbot/sections/VoiceSection").then(m => ({ default: memo(m.VoiceSection) })));

type Tab = "wallpaper" | "system" | "voice";

const TABS: { id: Tab; label: string; Icon: typeof Palette }[] = [
  { id: "wallpaper", label: "Apariencia", Icon: Palette },
  { id: "system", label: "Sistema", Icon: Cpu },
  { id: "voice", label: "Voz", Icon: Mic },
];

function UserCard() {
  const { session, isGuest, exitGuest } = useAuthSession();

  if (isGuest) {
    return (
      <div className="border-t border-border/40 bg-background/40 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/50 bg-amber-500/15 text-amber-300">
            <EyeOff className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold">Modo invitado</div>
            <div className="truncate text-xs text-muted-foreground">Sin cuenta · nada se guarda</div>
          </div>
        </div>
        <button
          onClick={exitGuest}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition-all hover:bg-primary/20"
        >
          <LogOut className="h-4 w-4" />
          Salir del modo invitado
        </button>
      </div>
    );
  }

  if (!session) return null;
  const meta = (session.user.user_metadata ?? {}) as { username?: string; gender?: string; age?: number; avatar_url?: string; picture?: string };
  const name = meta.username || session.user.email?.split("@")[0] || "Usuario";
  const subtitle = [meta.gender === "senora" ? "Señora" : meta.gender === "senor" ? "Señor" : null, meta.age ? `${meta.age} años` : null].filter(Boolean).join(" · ");
  const avatar = meta.avatar_url || meta.picture;
  const initials = name.split(" ").map(p => p[0]).slice(0, 2).join("").toUpperCase();

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) toast.error(error.message);
  };

  return (
    <div className="border-t border-border/40 bg-background/40 p-4">
      <div className="flex items-center gap-3">
        {avatar ? (
          <img src={avatar} alt={name} className="h-12 w-12 rounded-full object-cover ring-2 ring-primary/40" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground shadow-glow">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{name}</div>
          {subtitle && <div className="truncate text-xs text-muted-foreground">{subtitle}</div>}
        </div>
      </div>
      <button
        onClick={handleLogout}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive transition-all hover:bg-destructive/20"
      >
        <LogOut className="h-4 w-4" />
        Cerrar sesión
      </button>
    </div>
  );
}

export function SettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [tab, setTab] = useState<Tab>("wallpaper");
  const [loaded, setLoaded] = useState<Set<Tab>>(() => new Set(["wallpaper"]));
  const openTab = (id: Tab) => {
    setTab(id);
    setLoaded((prev) => prev.has(id) ? prev : new Set(prev).add(id));
  };
  const { isGuest } = useAuthSession();
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="h-[100dvh] max-h-[100dvh] w-full p-0 border-t-0 glass-strong overflow-hidden flex flex-col"
      >
        <SheetHeader className="flex-row items-center justify-between border-b border-border/40 px-4 py-3 space-y-0">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary animate-pulse" />
            <SheetTitle className="text-base font-semibold">Ajustes</SheetTitle>
          </div>
          <button
            onClick={() => onOpenChange(false)}
            className="rounded-full p-1.5 hover:bg-secondary transition-colors"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </SheetHeader>

        {isGuest && (
          <div className="flex items-start gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Modo invitado: los cambios no se guardarán al recargar.</span>
          </div>
        )}


        <div className="grid grid-cols-3 gap-1 border-b border-border/40 bg-background/40 p-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => openTab(id)}
              className={`flex flex-col items-center gap-1 rounded-xl py-2 text-xs font-medium transition-all ${
                tab === id
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "text-muted-foreground hover:bg-secondary"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          <Suspense fallback={<div className="h-full w-full" />}>
            <div className={`h-full ${tab === "wallpaper" ? "" : "hidden"}`}>
              {loaded.has("wallpaper") && <WallpaperSection />}
            </div>
            <div className={`h-full ${tab === "system" ? "" : "hidden"}`}>
              {loaded.has("system") && <SystemSection />}
            </div>
            <div className={`h-full ${tab === "voice" ? "" : "hidden"}`}>
              {loaded.has("voice") && <VoiceSection />}
            </div>
          </Suspense>
        </div>

        <UserCard />
      </SheetContent>
    </Sheet>
  );
}
