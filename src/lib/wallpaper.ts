const KEY = "brainbot.wallpaper.v1";

export type BrainbotTheme =
  | "brainbot"
  | "light"
  | "dark"
  | "neon-red"
  | "matrix-green"
  | "purple-galaxy"
  | "sunset-orange"
  | "ocean-blue";

// Back-compat alias (older imports might still use FerbotTheme name)
export type FerbotTheme = BrainbotTheme;

export type AnimatedBg =
  | "none"
  | "particles"
  | "matrix-rain"
  | "grid-pulse"
  | "aurora"
  | "cyberpunk-rain"
  | "spiral-galaxy"
  | "energy-pulse"
  | "digital-glitch"
  | "neon-fire"
  | "neural-net";

export type AppFont =
  | "Inter"
  | "Orbitron"
  | "Rajdhani"
  | "Exo 2"
  | "Space Grotesk"
  | "Share Tech Mono"
  | "Syne"
  | "Oxanium";

export const APP_FONTS: AppFont[] = [
  "Inter",
  "Orbitron",
  "Rajdhani",
  "Exo 2",
  "Space Grotesk",
  "Share Tech Mono",
  "Syne",
  "Oxanium",
];

export type Wallpaper = {
  url: string | null;
  blur: number;
  dim: number;
  theme: BrainbotTheme;
  accentHue: number;
  accentSat: number;
  animatedBg: AnimatedBg;
  fontScale: number;
  radius: number;
  fontFamily: AppFont;
};

export const DEFAULTS: Wallpaper = {
  url: null,
  blur: 0,
  dim: 0.45,
  theme: "brainbot",
  accentHue: 187,
  accentSat: 100,
  animatedBg: "none",
  fontScale: 1,
  radius: 16,
  fontFamily: "Inter",
};

import { isGuest } from "./guest-mode";

export function loadWallpaper(): Wallpaper {
  if (isGuest()) return DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw);
    // back-compat: old theme name "ferbot"
    if (parsed?.theme === "ferbot") parsed.theme = "brainbot";
    return { ...DEFAULTS, ...parsed };
  } catch { return DEFAULTS; }
}

export function saveWallpaper(w: Wallpaper) {
  if (!isGuest()) {
    try { localStorage.setItem(KEY, JSON.stringify(w)); } catch {}
  }
  applyWallpaper(w);
  window.dispatchEvent(new CustomEvent("brainbot:wallpaper", { detail: w }));
}

const ALL_THEME_CLASSES = [
  "theme-brainbot", "theme-ferbot", "theme-light", "theme-dark",
  "theme-neon-red", "theme-matrix-green", "theme-purple-galaxy",
  "theme-sunset-orange", "theme-ocean-blue",
];

export function applyWallpaper(w: Wallpaper = loadWallpaper()) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;

  ALL_THEME_CLASSES.forEach((c) => root.classList.remove(c));
  // Use brainbot theme class but also add legacy ferbot class so existing CSS continues to match
  const theme = w.theme ?? "brainbot";
  root.classList.add(`theme-${theme}`);
  if (theme === "brainbot") root.classList.add("theme-ferbot");

  if (w.url) {
    root.style.setProperty("--app-wallpaper", `url("${w.url}")`);
    root.style.setProperty("--app-wallpaper-blur", `${w.blur}px`);
    root.style.setProperty("--app-wallpaper-dim", `${w.dim}`);
    root.classList.add("has-wallpaper");
  } else {
    if (theme === "light" || theme === "dark") {
      root.style.setProperty("--app-wallpaper", "none");
      root.style.setProperty("--app-wallpaper-blur", "0px");
      root.style.setProperty("--app-wallpaper-dim", "0");
    } else {
      root.style.removeProperty("--app-wallpaper");
      root.style.removeProperty("--app-wallpaper-blur");
      root.style.removeProperty("--app-wallpaper-dim");
    }
    root.classList.remove("has-wallpaper");
  }

  if (theme === "brainbot") {
    const h = w.accentHue;
    const s = w.accentSat;
    root.style.setProperty("--primary", `${h} ${s}% 55%`);
    root.style.setProperty("--primary-glow", `${h} ${s}% 65%`);
    root.style.setProperty("--ring", `${h} ${s}% 55%`);
    root.style.setProperty("--bubble-user", `${h} ${Math.max(40, s - 20)}% 18%`);
    root.style.setProperty("--bubble-user-foreground", `${h} ${s}% 88%`);
    root.style.setProperty("--accent", `${h} ${Math.max(40, s - 20)}% 14%`);
    root.style.setProperty("--accent-foreground", `${h} ${s}% 75%`);
    root.style.setProperty("--shadow-glow", `0 0 40px hsl(${h} ${s}% 55% / 0.35)`);
  } else {
    [
      "--primary", "--primary-glow", "--ring",
      "--bubble-user", "--bubble-user-foreground",
      "--accent", "--accent-foreground", "--shadow-glow",
    ].forEach((p) => root.style.removeProperty(p));
  }

  root.style.setProperty("font-size", `${(w.fontScale ?? 1) * 16}px`);
  root.style.setProperty("--radius", `${w.radius ?? 16}px`);

  // Apply font-family via CSS var
  const font = w.fontFamily ?? "Inter";
  root.style.setProperty(
    "--app-font",
    `'${font}', 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
  );
  ensureGoogleFont(font);
}

const loadedFonts = new Set<string>();
function ensureGoogleFont(font: AppFont) {
  if (typeof document === "undefined") return;
  if (font === "Inter" || loadedFonts.has(font)) return;
  loadedFonts.add(font);
  const map: Record<AppFont, string> = {
    Inter: "Inter:wght@400;500;600;700",
    Orbitron: "Orbitron:wght@400;500;700;900",
    Rajdhani: "Rajdhani:wght@400;500;600;700",
    "Exo 2": "Exo+2:wght@400;500;600;700",
    "Space Grotesk": "Space+Grotesk:wght@400;500;600;700",
    "Share Tech Mono": "Share+Tech+Mono",
    Syne: "Syne:wght@400;500;600;700;800",
    Oxanium: "Oxanium:wght@400;500;600;700;800",
  };
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${map[font]}&display=swap`;
  document.head.appendChild(link);
}
