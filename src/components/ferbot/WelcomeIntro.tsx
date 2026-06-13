import { useEffect, useState } from "react";

// Tick marks precomputed to avoid recalculating on every render
const TICKS = Array.from({ length: 36 }, (_, i) => {
  const a = (i * 10 * Math.PI) / 180;
  const isMajor = i % 3 === 0;
  return {
    x1: 300 + Math.cos(a) * 250,
    y1: 300 + Math.sin(a) * 250,
    x2: 300 + Math.cos(a) * (isMajor ? 270 : 260),
    y2: 300 + Math.sin(a) * (isMajor ? 270 : 260),
    isMajor,
  };
});

export function WelcomeIntro({ onDone }: { onDone: () => void }) {
  const [fadeOut, setFadeOut] = useState(false);
  const [showLogo, setShowLogo] = useState(false);

  useEffect(() => {
    const t1 = window.setTimeout(() => setShowLogo(true), 2800);
    const t2 = window.setTimeout(() => setFadeOut(true), 4600);
    const t3 = window.setTimeout(() => onDone(), 5000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-black transition-opacity duration-400 ${
        fadeOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <style>{`
        @keyframes ferbot-draw {
          to { stroke-dashoffset: 0; }
        }
        @keyframes ferbot-expand {
          from { transform: scale(0.4); opacity: 0; }
          60%  { opacity: 1; }
          to   { transform: scale(1); opacity: 0.9; }
        }
        @keyframes ferbot-spin-cw {
          to { transform: rotate(360deg); }
        }
        @keyframes ferbot-spin-ccw {
          to { transform: rotate(-360deg); }
        }
        @keyframes ferbot-scan {
          0%   { transform: translateY(-100%); }
          100% { transform: translateY(200%); }
        }
        @keyframes ferbot-flicker {
          0%, 100% { opacity: 1; }
          48%      { opacity: 0.75; }
          50%      { opacity: 0.5; }
          52%      { opacity: 0.75; }
        }
        @keyframes ferbot-pulse {
          0%, 100% { opacity: 0.7; }
          50%      { opacity: 1; }
        }

        .fb-path {
          stroke-dasharray: 1200;
          stroke-dashoffset: 1200;
          animation: ferbot-draw 2s ease-out forwards;
          filter: drop-shadow(0 0 5px #ff6a00) drop-shadow(0 0 10px #ff4500);
          will-change: stroke-dashoffset;
        }
        .fb-ring {
          transform-origin: 300px 300px;
          animation: ferbot-expand 1.8s cubic-bezier(0.22, 0.9, 0.3, 1) forwards;
          filter: drop-shadow(0 0 6px #ff6a00);
          will-change: transform, opacity;
        }
        .fb-spin-cw {
          transform-origin: 300px 300px;
          animation: ferbot-spin-cw 12s linear infinite;
          will-change: transform;
        }
        .fb-spin-ccw {
          transform-origin: 300px 300px;
          animation: ferbot-spin-ccw 18s linear infinite;
          will-change: transform;
        }
        .fb-flicker {
          animation: ferbot-flicker 2.4s ease-in-out infinite;
        }
        .fb-pulse {
          animation: ferbot-pulse 2s ease-in-out infinite;
        }
      `}</style>

      {/* Grid background — CSS only, no JS */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,106,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,106,0,0.05) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse at center, black 25%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 25%, transparent 72%)",
        }}
      />

      {/* Scan line */}
      <div
        className="pointer-events-none absolute inset-x-0 h-20"
        style={{
          background: "linear-gradient(180deg, transparent, rgba(255,106,0,0.14), transparent)",
          animation: "ferbot-scan 3s linear infinite",
          willChange: "transform",
        }}
      />

      {/* HUD SVG — GPU-accelerated via will-change on animated groups */}
      <svg
        viewBox="0 0 600 600"
        className="absolute h-[min(88vw,88vh)] w-[min(88vw,88vh)]"
        fill="none"
        stroke="#ff6a00"
        strokeWidth="1.2"
        aria-hidden="true"
      >
        {/* Ring 1 — innermost */}
        <g className="fb-ring" style={{ animationDelay: "0s" }}>
          <circle cx="300" cy="300" r="60" />
        </g>

        {/* Ring 2 */}
        <g className="fb-ring" style={{ animationDelay: "0.2s" }}>
          <circle cx="300" cy="300" r="120" strokeDasharray="4 6" />
        </g>

        {/* Ring 3 — slow CW spin */}
        <g className="fb-ring fb-spin-cw" style={{ animationDelay: "0.35s" }}>
          <circle cx="300" cy="300" r="180" strokeDasharray="2 8" />
          <circle cx="300" cy="300" r="180" strokeDasharray="40 200" strokeWidth="2" />
        </g>

        {/* Ring 4 — slow CCW spin */}
        <g className="fb-ring fb-spin-ccw" style={{ animationDelay: "0.5s" }}>
          <circle cx="300" cy="300" r="240" strokeDasharray="1 5" />
          <circle cx="300" cy="300" r="240" strokeDasharray="60 300" strokeWidth="2" />
        </g>

        {/* Ring 5 — outer */}
        <g className="fb-ring fb-pulse" style={{ animationDelay: "0.65s" }}>
          <circle cx="300" cy="300" r="285" strokeDasharray="2 12" opacity="0.5" />
        </g>

        {/* Tick marks on CW-spinning group */}
        <g className="fb-spin-cw" style={{ animationDelay: "0.4s" }}>
          {TICKS.map((t, i) => (
            <line
              key={i}
              x1={t.x1} y1={t.y1}
              x2={t.x2} y2={t.y2}
              strokeWidth={t.isMajor ? 2 : 1}
            />
          ))}
        </g>

        {/* Circuit lines drawing outward */}
        <path className="fb-path" d="M300 300 L300 60 L420 60"    style={{ animationDelay: "0.5s" }} />
        <path className="fb-path" d="M300 300 L300 540 L180 540"  style={{ animationDelay: "0.65s" }} />
        <path className="fb-path" d="M300 300 L60 300 L60 180"    style={{ animationDelay: "0.8s" }} />
        <path className="fb-path" d="M300 300 L540 300 L540 420"  style={{ animationDelay: "0.95s" }} />
        <path className="fb-path" d="M300 300 L120 120"            style={{ animationDelay: "1.1s" }} />
        <path className="fb-path" d="M300 300 L480 480"            style={{ animationDelay: "1.25s" }} />
        <path className="fb-path" d="M300 300 L120 480"            style={{ animationDelay: "1.4s" }} />
        <path className="fb-path" d="M300 300 L480 120"            style={{ animationDelay: "1.55s" }} />

        {/* Corner brackets */}
        <g stroke="#ff6a00" strokeWidth="2" className="fb-flicker">
          <path d="M30 80 L30 30 L80 30" />
          <path d="M520 30 L570 30 L570 80" />
          <path d="M570 520 L570 570 L520 570" />
          <path d="M80 570 L30 570 L30 520" />
        </g>
      </svg>

      {/* Center logo */}
      <div
        className={`relative z-10 text-center transition-all duration-700 ${
          showLogo ? "opacity-100 scale-100" : "opacity-0 scale-90"
        }`}
        style={{ willChange: "opacity, transform" }}
      >
        <h1
          className="text-5xl md:text-6xl font-bold tracking-[0.35em] font-mono-tech"
          style={{
            color: "#ffb347",
            textShadow: "0 0 10px #ff6a00, 0 0 24px #ff4500, 0 0 50px #ff8c00",
          }}
        >
          BRAINBOT.AI
        </h1>
        <p
          className="mt-3 text-[10px] uppercase tracking-[0.5em] font-mono-tech"
          style={{
            color: "#ffb347",
            textShadow: "0 0 8px #ff6a00",
          }}
        >
          Neural Engine Online
        </p>
      </div>
    </div>
  );
}
