import { useEffect, useRef, useState } from "react";
import {
  Upload, Trash2, Image as ImageIcon, Zap, Sun, Moon,
  ChevronDown, Sparkles, RotateCcw, Loader2,
} from "lucide-react";
import {
  loadWallpaper, saveWallpaper,
  type Wallpaper, type BrainbotTheme, type AnimatedBg, type AppFont,
  APP_FONTS, DEFAULTS,
} from "@/lib/wallpaper";

/* ─────────────── THEMES ─────────────── */
type ThemeOption = {
  id: BrainbotTheme;
  label: string;
  desc: string;
  icon?: React.ReactNode;
  preview: string;
};

const THEMES: ThemeOption[] = [
  { id: "brainbot",         label: "Brainbot",   desc: "Cian",     icon: <Zap className="h-4 w-4" />, preview: "linear-gradient(135deg,#0b1320,#0e2a3a)" },
  { id: "light",          label: "Claro",    desc: "Blanco",   icon: <Sun className="h-4 w-4" />, preview: "#ffffff" },
  { id: "dark",           label: "Oscuro",   desc: "Negro",    icon: <Moon className="h-4 w-4" />, preview: "#000000" },
  { id: "neon-red",       label: "Neon",     desc: "Rojo",     preview: "linear-gradient(135deg,#1a0408,#ff1f3d)" },
  { id: "matrix-green",   label: "Matrix",   desc: "Verde",    preview: "linear-gradient(135deg,#04130a,#00ff66)" },
  { id: "purple-galaxy",  label: "Galaxy",   desc: "Violeta",  preview: "linear-gradient(135deg,#0e0420,#a64dff)" },
  { id: "sunset-orange",  label: "Sunset",   desc: "Naranja",  preview: "linear-gradient(135deg,#1a0a04,#ff7a1f)" },
  { id: "ocean-blue",     label: "Ocean",    desc: "Azul",     preview: "linear-gradient(135deg,#04101a,#1f7aff)" },
];

/* ─────────────── ACCENTS ─────────────── */
const ACCENTS: { label: string; hue: number; sat: number; color: string }[] = [
  { label: "Cian",    hue: 187, sat: 100, color: "hsl(187 100% 55%)" },
  { label: "Violeta", hue: 270, sat: 95,  color: "hsl(270 95% 65%)" },
  { label: "Rosa",    hue: 320, sat: 95,  color: "hsl(320 95% 65%)" },
  { label: "Verde",   hue: 140, sat: 90,  color: "hsl(140 90% 55%)" },
  { label: "Rojo",    hue: 0,   sat: 95,  color: "hsl(0 95% 60%)" },
  { label: "Dorado",  hue: 45,  sat: 100, color: "hsl(45 100% 60%)" },
  { label: "Blanco",  hue: 0,   sat: 0,   color: "hsl(0 0% 90%)" },
];

/* ─────────────── ANIMATED BG OPTIONS ─────────────── */
const ANIM_OPTIONS: { id: AnimatedBg; label: string }[] = [
  { id: "none",            label: "Ninguno" },
  { id: "particles",       label: "Partículas" },
  { id: "matrix-rain",     label: "Matrix" },
  { id: "grid-pulse",      label: "Grid" },
  { id: "aurora",          label: "Aurora" },
  { id: "cyberpunk-rain",  label: "Lluvia cyber" },
  { id: "spiral-galaxy",   label: "Galaxia" },
  { id: "energy-pulse",    label: "Pulso" },
  { id: "digital-glitch",  label: "Glitch" },
  { id: "neon-fire",       label: "Fuego neón" },
  { id: "neural-net",      label: "Red neuronal" },
];

/* ─────────────── PRESETS BY CATEGORY ─────────────── */
const PRESETS: Record<string, string[]> = {
  Espacio: [
    "https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1543722530-d2c3201371e7?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1444703686981-a3abbc4d4fe3?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80",
  ],
  Ciudad: [
    "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1480714378408-67cf0d13bc1b?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1496588152823-86ff7695e68f?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1514924013411-cbf25faa35bb?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1600&q=80",
  ],
  Naturaleza: [
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1418065460487-3e41a6c84dc5?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1426604966848-d7adac402bff?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=1600&q=80",
  ],
  Abstracto: [
    "https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1547891654-e66ed7ebb968?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1620207418302-439b387441b0?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1604079628040-94301bb21b91?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1635776062127-d379bfcba9f8?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1530210124550-912dc1381cb8?auto=format&fit=crop&w=1600&q=80",
  ],
};

/* ─────────────── ANIMATED CANVAS ─────────────── */
function AnimatedCanvas({ kind }: { kind: AnimatedBg }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || kind === "none") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const cssVar = (name: string, fallback = "") =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
    const primaryHSL = () => cssVar("--primary", "187 100% 55%");

    /* ── PARTICLES ── */
    type P = { x: number; y: number; vx: number; vy: number; r: number };
    const particles: P[] = [];
    if (kind === "particles") {
      const n = Math.min(90, Math.floor((w * h) / 18000));
      for (let i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * w, y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          r: Math.random() * 1.6 + 0.6,
        });
      }
    }

    /* ── MATRIX ── */
    const cols: number[] = [];
    const fontSize = 16;
    if (kind === "matrix-rain") {
      const c = Math.floor(w / fontSize);
      for (let i = 0; i < c; i++) cols[i] = Math.random() * h;
    }
    const matrixChars = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789";

    /* ── GRID ── */
    let gridPhase = 0;

    /* ── AURORA ── */
    let auroraT = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);

      if (kind === "particles") {
        ctx.clearRect(0, 0, w, h);
        const p = primaryHSL();
        for (const pt of particles) {
          pt.x += pt.vx; pt.y += pt.vy;
          if (pt.x < 0 || pt.x > w) pt.vx *= -1;
          if (pt.y < 0 || pt.y > h) pt.vy *= -1;
        }
        // lines
        ctx.lineWidth = 0.6;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const a = particles[i], b = particles[j];
            const dx = a.x - b.x, dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 120 * 120) {
              const op = 1 - Math.sqrt(d2) / 120;
              ctx.strokeStyle = `hsl(${p} / ${op * 0.35})`;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.stroke();
            }
          }
        }
        // dots
        for (const pt of particles) {
          ctx.fillStyle = `hsl(${p} / 0.85)`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (kind === "matrix-rain") {
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#00ff66";
        ctx.font = `${fontSize}px monospace`;
        for (let i = 0; i < cols.length; i++) {
          const ch = matrixChars[Math.floor(Math.random() * matrixChars.length)];
          ctx.fillText(ch, i * fontSize, cols[i]);
          cols[i] += fontSize;
          if (cols[i] > h && Math.random() > 0.975) cols[i] = 0;
        }
      }

      if (kind === "grid-pulse") {
        ctx.clearRect(0, 0, w, h);
        gridPhase += 0.015;
        const p = primaryHSL();
        const step = 48;
        const intensity = (Math.sin(gridPhase) + 1) / 2;
        ctx.strokeStyle = `hsl(${p} / ${0.06 + intensity * 0.18})`;
        ctx.lineWidth = 1;
        for (let x = 0; x <= w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y <= h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
      }

      if (kind === "aurora") {
        auroraT += 0.005;
        ctx.clearRect(0, 0, w, h);
        const p = primaryHSL();
        for (let i = 0; i < 4; i++) {
          const yOff = h / 2 + Math.sin(auroraT + i) * h * 0.25;
          const grad = ctx.createRadialGradient(
            w / 2 + Math.cos(auroraT * 0.6 + i) * w * 0.3,
            yOff,
            0,
            w / 2,
            yOff,
            Math.max(w, h) * 0.6,
          );
          const hue = (parseInt(p) || 187) + i * 25;
          grad.addColorStop(0, `hsl(${hue} 95% 55% / 0.18)`);
          grad.addColorStop(1, `hsl(${hue} 95% 55% / 0)`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [kind]);

  if (kind === "none") return null;
  return <canvas ref={ref} className="ferbot-anim-canvas" aria-hidden />;
}

/* ─────────────── COLLAPSIBLE SECTION ─────────────── */
function Section({
  title, children, defaultOpen = true,
}: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-border/40 bg-card/40 backdrop-blur">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-sm font-semibold">{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="px-4 pb-4 space-y-3">{children}</div>}
    </div>
  );
}

/* ─────────────── LIVE PREVIEW MOCK ─────────────── */
function LivePreview({ w }: { w: Wallpaper }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-border/50 bg-secondary aspect-video">
      {w.url ? (
        <img
          src={w.url}
          alt="Vista previa"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: `blur(${w.blur}px)` }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-accent-violet/20" />
      )}
      <div
        className="absolute inset-0"
        style={{ background: `hsl(var(--background) / ${w.dim})` }}
      />
      {/* fake header */}
      <div className="absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <span className="h-2.5 w-2.5 rounded-full bg-destructive/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-400/80" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-400/80" />
        <div className="ml-2 h-2 flex-1 max-w-[60%] rounded-full bg-foreground/15" />
      </div>
      {/* fake chat bubble */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col gap-2">
        <div
          className="max-w-[70%] rounded-2xl px-3 py-2 text-[10px] font-medium"
          style={{
            background: "hsl(var(--bubble-ai))",
            color: "hsl(var(--bubble-ai-foreground))",
            borderRadius: "calc(var(--radius) * 0.9)",
          }}
        >
          Hola, soy Brainbot ✨
        </div>
        <div
          className="ml-auto max-w-[70%] rounded-2xl px-3 py-2 text-[10px] font-medium"
          style={{
            background: "hsl(var(--bubble-user))",
            color: "hsl(var(--bubble-user-foreground))",
            borderRadius: "calc(var(--radius) * 0.9)",
          }}
        >
          ¡Se ve increíble!
        </div>
      </div>
    </div>
  );
}

/* ─────────────── MAIN ─────────────── */
export function WallpaperSection() {
  const [w, setW] = useState<Wallpaper>(() => loadWallpaper());
  const [tab, setTab] = useState<keyof typeof PRESETS>("Espacio");
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Debounce persisting + applying so dragging sliders doesn't thrash setProperty per pixel.
  useEffect(() => {
    const t = window.setTimeout(() => saveWallpaper(w), 100);
    return () => window.clearTimeout(t);
  }, [w]);

  const setTheme = (theme: BrainbotTheme) => {
    if (theme === "light" || theme === "dark") {
      setW({ ...w, url: null, blur: 0, dim: 0, theme });
    } else {
      setW({ ...w, theme });
    }
  };

  const onFile = (f: File) => {
    if (f.size > 8 * 1024 * 1024) { alert("Imagen demasiado grande (máx 8MB)."); return; }
    const r = new FileReader();
    r.onload = () => setW({ ...w, url: r.result as string });
    r.readAsDataURL(f);
  };

  /* ── AI image gen via Pollinations ── */
  const translatePrompt = async (p: string): Promise<string> => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          mode: "plain",
          system:
            "Translate the user's image prompt to natural, vivid English. Reply ONLY with the translated prompt, no quotes, no explanation.",
          messages: [{ role: "user", content: p }],
        }),
      });
      clearTimeout(timer);
      if (!res.ok || !res.body) return p;
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = ""; let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx;
        while ((idx = buffer.indexOf("\n\n")) !== -1) {
          const chunk = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          for (const line of chunk.split("\n")) {
            const l = line.trim();
            if (!l.startsWith("data:")) continue;
            try {
              const obj = JSON.parse(l.slice(5).trim());
              if (obj.type === "delta" && obj.text) text += obj.text;
            } catch {}
          }
        }
      }
      return text.trim().replace(/^["']|["']$/g, "") || p;
    } catch { return p; }
  };

  const generateAi = async () => {
    const p = aiPrompt.trim();
    if (!p || aiLoading) return;
    setAiLoading(true);
    try {
      const eng = await translatePrompt(p);
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(eng)}?width=1024&height=1024&nologo=true&enhance=true&t=${Date.now()}`;
      // preload to ensure it works
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve();
        img.onerror = () => reject();
        img.src = url;
      });
      setW({ ...w, url });
    } catch {
      alert("No se pudo generar la imagen. Inténtalo de nuevo.");
    } finally {
      setAiLoading(false);
    }
  };

  const reset = () => setW(DEFAULTS);

  const showAnimUI = !w.url;

  return (
    <div className="flex h-full flex-col overflow-y-auto px-4 pb-10 pt-28 no-scrollbar">
      {/* Animated background is now rendered globally in the root. */}

      <div className="mx-auto w-full max-w-md space-y-4">
        <div>
          <h2 className="text-2xl font-semibold">Apariencia</h2>
          <p className="text-sm text-muted-foreground">Personaliza tema, fondo y detalles visuales.</p>
        </div>

        {/* LIVE PREVIEW */}
        <LivePreview w={w} />

        {/* THEME */}
        <Section title="Tema de color">
          <div className="grid grid-cols-4 gap-2">
            {THEMES.map((t) => {
              const active = (w.theme ?? "brainbot") === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl border-2 p-2 transition-all ${
                    active
                      ? "border-primary shadow-glow scale-[1.03]"
                      : "border-border/40 hover:border-primary/40"
                  }`}
                >
                  <div
                    className="h-8 w-8 rounded-full border border-border/30"
                    style={{ background: t.preview }}
                  />
                  <div className={`text-[10px] font-semibold ${active ? "text-primary" : ""}`}>
                    {t.label}
                  </div>
                  <div className="text-[9px] text-muted-foreground">{t.desc}</div>
                </button>
              );
            })}
          </div>
        </Section>

        {/* ACCENT */}
        <Section title="Color de acento">
          <p className="text-[11px] text-muted-foreground">
            {w.theme === "brainbot"
              ? "Toca un color para cambiar el acento al instante."
              : "Disponible solo en el tema Brainbot."}
          </p>
          <div className={`flex flex-wrap gap-2 ${w.theme !== "brainbot" ? "opacity-40 pointer-events-none" : ""}`}>
            {ACCENTS.map((a) => {
              const active = w.accentHue === a.hue && w.accentSat === a.sat;
              return (
                <button
                  key={a.label}
                  onClick={() => setW({ ...w, accentHue: a.hue, accentSat: a.sat })}
                  title={a.label}
                  className={`h-9 w-9 rounded-full border-2 transition-all ${
                    active ? "border-foreground scale-110 shadow-glow" : "border-border/50 hover:scale-105"
                  }`}
                  style={{ background: a.color }}
                />
              );
            })}
          </div>
        </Section>

        {/* WALLPAPER */}
        <Section title="Fondo de pantalla">
          <div className="flex gap-2">
            <label className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-medium text-primary-foreground">
              <Upload className="h-4 w-4" /> Subir imagen
              <input
                type="file" accept="image/*" hidden
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); }}
              />
            </label>
            <button
              onClick={() => setW({ ...w, url: null })}
              className="flex items-center justify-center rounded-full bg-secondary px-4 text-sm"
              aria-label="Quitar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {/* AI prompt */}
          <div className="space-y-2 rounded-xl border border-border/40 bg-secondary/40 p-3">
            <div className="flex items-center gap-2 text-xs font-medium">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Generar con IA
            </div>
            <div className="flex gap-2">
              <input
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Describe tu fondo (ej: galaxia neón cyberpunk)"
                className="flex-1 rounded-full bg-background/60 px-3 py-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                onKeyDown={(e) => { if (e.key === "Enter") generateAi(); }}
              />
              <button
                onClick={generateAi}
                disabled={aiLoading || !aiPrompt.trim()}
                className="flex items-center gap-1 rounded-full bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
              >
                {aiLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                {aiLoading ? "Creando…" : "Generar"}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div>
            <div className="mb-2 flex gap-1 overflow-x-auto no-scrollbar">
              {Object.keys(PRESETS).map((cat) => {
                const active = tab === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setTab(cat as keyof typeof PRESETS)}
                    className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS[tab].map((url) => (
                <button
                  key={url}
                  onClick={() => setW({ ...w, url })}
                  className={`overflow-hidden rounded-xl border-2 transition ${
                    w.url === url ? "border-primary" : "border-transparent hover:border-border"
                  }`}
                >
                  <img src={url} alt="" loading="lazy" decoding="async" className="aspect-video w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </Section>

        {/* ANIMATED BG */}
        <Section title="Fondo animado">
          <p className="text-[11px] text-muted-foreground">
            {showAnimUI
              ? "Disponible cuando no hay imagen como fondo."
              : "Quita la imagen para usar fondos animados."}
          </p>
          <div className={`grid grid-cols-3 gap-2 ${!showAnimUI ? "opacity-40 pointer-events-none" : ""}`}>
            {ANIM_OPTIONS.map((opt) => {
              const active = w.animatedBg === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setW({ ...w, animatedBg: opt.id })}
                  className={`rounded-xl border-2 px-2 py-2 text-xs font-medium transition ${
                    active
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border/40 hover:border-primary/40"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </Section>

        {/* FINE-TUNING */}
        <Section title="Ajustes finos">
          {/* Blur */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Desenfoque</span>
              <span className="text-muted-foreground">{w.blur}px</span>
            </div>
            <input
              type="range" min={0} max={30} step={1} value={w.blur}
              onChange={(e) => setW({ ...w, blur: parseInt(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
          {/* Dim */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Oscurecer</span>
              <span className="text-muted-foreground">{Math.round(w.dim * 100)}%</span>
            </div>
            <input
              type="range" min={0} max={0.9} step={0.05} value={w.dim}
              onChange={(e) => setW({ ...w, dim: parseFloat(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
          {/* Font scale */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Escala de fuente</span>
              <span className="text-muted-foreground">{w.fontScale.toFixed(2)}x</span>
            </div>
            <input
              type="range" min={0.85} max={1.2} step={0.01} value={w.fontScale}
              onChange={(e) => setW({ ...w, fontScale: parseFloat(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
          {/* Radius */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium">Radio de bordes</span>
              <span className="text-muted-foreground">{w.radius}px</span>
            </div>
            <input
              type="range" min={0} max={24} step={1} value={w.radius}
              onChange={(e) => setW({ ...w, radius: parseInt(e.target.value) })}
              className="w-full accent-primary"
            />
          </div>
          {/* Font family */}
          <div className="space-y-2 pt-2">
            <div className="text-xs font-medium">Fuente</div>
            <div className="grid grid-cols-2 gap-2">
              {APP_FONTS.map((f) => {
                const active = (w.fontFamily ?? "Inter") === f;
                return (
                  <button
                    key={f}
                    onClick={() => setW({ ...w, fontFamily: f })}
                    className={`rounded-xl border-2 px-3 py-2 text-left transition ${
                      active ? "border-primary bg-primary/10" : "border-border/40 hover:border-primary/40"
                    }`}
                    style={{ fontFamily: `'${f}', sans-serif` }}
                  >
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{f}</div>
                    <div className="text-sm">Aa Bb 123</div>
                  </button>
                );
              })}
            </div>
          </div>
        </Section>


        {/* RESET */}
        <button
          onClick={reset}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full border border-border/50 bg-secondary py-3 text-sm font-medium text-foreground hover:bg-secondary/80"
        >
          <RotateCcw className="h-4 w-4" />
          Restaurar todo
        </button>
      </div>
    </div>
  );
}
