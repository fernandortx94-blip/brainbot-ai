import { createFileRoute } from "@tanstack/react-router";
import { lazy, memo, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { BrainbotHeader, DotsIndicator, SECTIONS, type SectionId } from "@/components/ferbot/Header";
import { ChatHub } from "@/components/ferbot/ChatHub";
const ImagesSection = lazy(() => import("@/components/ferbot/sections/ImagesSection").then(m => ({ default: memo(m.ImagesSection) })));
const TranslatorSection = lazy(() => import("@/components/ferbot/sections/TranslatorSection").then(m => ({ default: memo(m.TranslatorSection) })));
const HologramSection = lazy(() => import("@/components/ferbot/sections/HologramSection").then(m => ({ default: memo(m.HologramSection) })));
import { SettingsSheet } from "@/components/ferbot/SettingsSheet";
import { applyWallpaper } from "@/lib/wallpaper";
import { HistoryDrawer } from "@/components/ferbot/HistoryDrawer";
import { WelcomeIntro } from "@/components/ferbot/WelcomeIntro";
import { SpeechHologramFx } from "@/components/ferbot/SpeechHologramFx";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Toaster } from "sonner";
import type { ChatSession } from "@/lib/ferbot-storage";
import { AuthGate, useAuthSession } from "@/components/auth/AuthGate";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <AuthGate>
      <Index />
    </AuthGate>
  );
}

const SECTION_CONFIGS: Record<SectionId, {
  kind: "chat-hub" | "images" | "translator" | "hologram";
}> = {
  chat: { kind: "chat-hub" },
  images: { kind: "images" },
  translator: { kind: "translator" },
  hologram: { kind: "hologram" },
};

function Index() {
  const { session, isGuest } = useAuthSession();
  const mainGreeting = useMemo(() => {
    if (isGuest) return "Modo invitado activado. Esta sesión no será guardada.";
    const meta = (session?.user?.user_metadata ?? {}) as { username?: string; gender?: string; age?: number };
    const name = meta.username || session?.user?.email?.split("@")[0] || "";
    const tail = ", soy Brainbot AI, tu asistente digital. ¿En qué puedo ayudarte hoy?";
    const age = Number(meta.age ?? 0);
    if (age > 0 && age <= 18) return `Bienvenido joven ${name}${tail}`;
    if (meta.gender === "senora") return `Bienvenida Señora ${name}${tail}`;
    if (meta.gender === "senor") return `Bienvenido Señor ${name}${tail}`;
    return `Bienvenido/a ${name}${tail}`;
  }, [session, isGuest]);
  const [mounted, setMounted] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [index, setIndex] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeSession, setActiveSession] = useState<Record<SectionId, string | null>>({
    chat: null, images: null, translator: null, hologram: null,
  });
  const [chatSelectedMode, setChatSelectedMode] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const programmaticRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);
  const releaseProgrammaticRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    setShowIntro(!sessionStorage.getItem("brainbot.intro.shown"));
    applyWallpaper();
  }, []);

  const goTo = (i: number) => {
    const t = trackRef.current;
    if (!t) return;
    programmaticRef.current = true;
    t.scrollTo({ left: i * t.clientWidth, behavior: "smooth" });
    setIndex(i);
    window.setTimeout(() => { programmaticRef.current = false; }, 350);
  };

  const onScroll = () => {
    if (programmaticRef.current) return;
    const t = trackRef.current;
    if (!t) return;
    if (scrollTimeoutRef.current) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      const i = Math.round(t.scrollLeft / t.clientWidth);
      if (i !== index) setIndex(i);
    }, 80);
  };

  useEffect(() => {
    const onResize = () => {
      const t = trackRef.current;
      if (!t) return;
      programmaticRef.current = true;
      t.scrollLeft = index * t.clientWidth;
      window.setTimeout(() => { programmaticRef.current = false; }, 100);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [index]);

  useEffect(() => {
    const t = trackRef.current;
    if (!t) return;

    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let axisLock: "x" | "y" | null = null;
    let draggingX = false;
    let dragDeltaX = 0;

    const clearProgrammatic = (delay = 140) => {
      if (releaseProgrammaticRef.current) window.clearTimeout(releaseProgrammaticRef.current);
      releaseProgrammaticRef.current = window.setTimeout(() => {
        programmaticRef.current = false;
      }, delay);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      startLeft = t.scrollLeft;
      axisLock = null;
      draggingX = false;
      dragDeltaX = 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (!axisLock && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
        axisLock = Math.abs(dx) > Math.abs(dy) * 1.15 ? "x" : "y";
      }

      if (axisLock !== "x") return;

      draggingX = true;
      dragDeltaX = dx;
      programmaticRef.current = true;
      t.scrollLeft = startLeft - dx;
      event.preventDefault();
    };

    const onTouchEnd = () => {
      if (!draggingX) return;
      const currentIndex = Math.round(startLeft / t.clientWidth);
      let nextIndex = currentIndex;
      if (Math.abs(dragDeltaX) > 48) {
        nextIndex = dragDeltaX < 0 ? currentIndex + 1 : currentIndex - 1;
      } else {
        nextIndex = Math.round(t.scrollLeft / t.clientWidth);
      }
      nextIndex = Math.max(0, Math.min(SECTIONS.length - 1, nextIndex));
      setIndex(nextIndex);
      t.scrollTo({ left: nextIndex * t.clientWidth, behavior: "smooth" });
      clearProgrammatic();
      axisLock = null;
      draggingX = false;
      dragDeltaX = 0;
    };

    t.addEventListener("touchstart", onTouchStart, { passive: true });
    t.addEventListener("touchmove", onTouchMove, { passive: false });
    t.addEventListener("touchend", onTouchEnd, { passive: true });
    t.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      if (releaseProgrammaticRef.current) window.clearTimeout(releaseProgrammaticRef.current);
      t.removeEventListener("touchstart", onTouchStart);
      t.removeEventListener("touchmove", onTouchMove);
      t.removeEventListener("touchend", onTouchEnd);
      t.removeEventListener("touchcancel", onTouchEnd);
    };
  }, []);

  const sectionId = SECTIONS[index].id as SectionId;

  const [mountedSections, setMountedSections] = useState<Set<number>>(() => new Set([0]));
  useEffect(() => {
    setMountedSections((prev) => {
      if (prev.has(index) && (index + 1 >= SECTIONS.length || prev.has(index + 1)) && (index - 1 < 0 || prev.has(index - 1))) return prev;
      const next = new Set(prev);
      next.add(index);
      if (index + 1 < SECTIONS.length) next.add(index + 1);
      if (index - 1 >= 0) next.add(index - 1);
      return next;
    });
  }, [index]);

  if (!mounted) {
    return <div className="h-[100dvh] w-full" />;
  }

  return (
    <div className="h-[100dvh] w-full overflow-hidden">
      <Toaster theme="dark" position="top-center" />
      <SpeechHologramFx />
      {showIntro && (
        <WelcomeIntro
          onDone={() => {
            sessionStorage.setItem("brainbot.intro.shown", "1");
            setShowIntro(false);
          }}
        />
      )}
      <BrainbotHeader index={index} onMenu={() => setDrawerOpen(true)} onSettings={() => setSettingsOpen(true)} />
      <DotsIndicator index={index} count={SECTIONS.length} onSelect={goTo} />
      <div className="pointer-events-none fixed left-1/2 top-[71px] z-30 flex -translate-x-1/2 items-center gap-[260px]">
        <button
          onClick={() => goTo(Math.max(0, index - 1))}
          disabled={index === 0}
          aria-label="Sección anterior"
          className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-primary/60 bg-background/40 backdrop-blur-md transition-all hover:bg-primary/20 hover:scale-110 disabled:opacity-40 disabled:hover:scale-100"
        >
          <ChevronLeft className="h-4 w-4 text-primary" style={{ filter: "drop-shadow(0 0 4px hsl(var(--primary))) drop-shadow(0 0 8px hsl(var(--primary)))" }} />
        </button>
        <button
          onClick={() => goTo(Math.min(SECTIONS.length - 1, index + 1))}
          disabled={index === SECTIONS.length - 1}
          aria-label="Sección siguiente"
          className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-primary/60 bg-background/40 backdrop-blur-md transition-all hover:bg-primary/20 hover:scale-110 disabled:opacity-40 disabled:hover:scale-100"
        >
          <ChevronRight className="h-4 w-4 text-primary" style={{ filter: "drop-shadow(0 0 4px hsl(var(--primary))) drop-shadow(0 0 8px hsl(var(--primary)))" }} />
        </button>
      </div>

      <div
        ref={trackRef}
        onScroll={onScroll}
        className="flex h-full min-h-0 w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden no-scrollbar"
        style={{ scrollSnapType: "x mandatory", scrollBehavior: "smooth", overscrollBehaviorX: "contain" }}
      >
        {SECTIONS.map((sec, i) => {
          const cfg = SECTION_CONFIGS[sec.id as SectionId];
          const isMounted = mountedSections.has(i);
          return (
            <section key={sec.id} className={`h-full min-h-0 w-full min-w-full shrink-0 ${cfg.kind === "hologram" || cfg.kind === "images" ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden no-scrollbar"}`} style={{ scrollSnapAlign: "start", scrollSnapStop: "always", overscrollBehavior: "contain" }}>
              {!isMounted ? null : (
              <Suspense fallback={<div className="h-full w-full" />}>
              {cfg.kind === "chat-hub" && (
                <ChatHub
                  sectionTitle={sec.title}
                  externalSessionId={activeSession[sec.id as SectionId]}
                  onSessionChange={() => setRefreshKey((k) => k + 1)}
                  mainGreeting={mainGreeting}
                  selectedMode={chatSelectedMode as any}
                />
              )}
              {cfg.kind === "images" && <ImagesSection />}
              {cfg.kind === "translator" && <TranslatorSection />}
              {cfg.kind === "hologram" && <HologramSection />}
              </Suspense>
              )}
            </section>
          );
        })}
      </div>

      <HistoryDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        currentSection={sectionId}
        refreshKey={refreshKey}
        onSelect={(s: ChatSession) => {
          const [baseRaw, modeRaw] = s.section.split(":");
          const base = baseRaw as SectionId;
          const idx = SECTIONS.findIndex((x) => x.id === base);
          if (idx >= 0) goTo(idx);
          setActiveSession((prev) => ({ ...prev, [base]: s.id }));
          if (base === "chat") setChatSelectedMode(modeRaw || "main");
        }}
        onNew={() => {
          setActiveSession((prev) => ({ ...prev, [sectionId]: null }));
          setChatSelectedMode(null);
          setRefreshKey((k) => k + 1);
        }}
      />

      <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}
