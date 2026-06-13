import { useEffect, useState } from "react";

/**
 * Global, fixed-position FX overlay that pulses an orange glow over the
 * holographic-face wallpaper while window.speechSynthesis is speaking.
 * Listens to custom events dispatched from src/lib/voice.ts:
 *   ferbot:speech-start
 *   ferbot:speech-boundary { intensity: 0..1 }  // emitted via onboundary per word
 *   ferbot:speech-end
 */
export function SpeechHologramFx() {
  const [speaking, setSpeaking] = useState(false);
  const [intensity, setIntensity] = useState(0);

  useEffect(() => {
    let decay = 0;
    const onStart = () => { setSpeaking(true); setIntensity(0.6); };
    const onEnd = () => { setSpeaking(false); setIntensity(0); };
    const onBoundary = (e: Event) => {
      const ce = e as CustomEvent<{ intensity?: number }>;
      const v = Math.max(0.4, Math.min(1, ce.detail?.intensity ?? 0.7));
      setIntensity(v);
      window.clearTimeout(decay);
      // Quick decay between words for a natural pulse
      decay = window.setTimeout(() => setIntensity((cur) => cur * 0.55), 140);
    };
    window.addEventListener("ferbot:speech-start", onStart);
    window.addEventListener("ferbot:speech-end", onEnd);
    window.addEventListener("ferbot:speech-boundary", onBoundary);
    return () => {
      window.removeEventListener("ferbot:speech-start", onStart);
      window.removeEventListener("ferbot:speech-end", onEnd);
      window.removeEventListener("ferbot:speech-boundary", onBoundary);
      window.clearTimeout(decay);
    };
  }, []);

  const scale = 1 + intensity * 0.18;
  const opacity = speaking ? 0.35 + intensity * 0.55 : 0;
  const blur = 30 + intensity * 50;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center"
      style={{ mixBlendMode: "screen" }}
    >
      {/* Soft pulsing halo, sized roughly to the face in the wallpaper */}
      <div
        style={{
          width: "min(70vmin, 720px)",
          height: "min(70vmin, 720px)",
          borderRadius: "9999px",
          transform: `translateY(-2%) scale(${scale})`,
          opacity,
          background:
            "radial-gradient(circle, rgba(255,160,40,0.95) 0%, rgba(255,120,20,0.55) 35%, rgba(255,90,0,0.0) 70%)",
          filter: `blur(${blur}px)`,
          transition:
            "transform 120ms ease-out, opacity 180ms ease-out, filter 200ms ease-out",
          willChange: "transform, opacity, filter",
        }}
      />
      {/* Tight inner ring that flashes on each word */}
      <div
        style={{
          position: "absolute",
          width: "min(46vmin, 460px)",
          height: "min(46vmin, 460px)",
          borderRadius: "9999px",
          transform: `translateY(-2%) scale(${1 + intensity * 0.08})`,
          opacity: speaking ? 0.25 + intensity * 0.6 : 0,
          boxShadow: `0 0 ${40 + intensity * 80}px ${10 + intensity * 30}px rgba(255,150,30,0.7)`,
          border: "1px solid rgba(255,170,60,0.55)",
          transition: "transform 120ms ease-out, opacity 160ms ease-out, box-shadow 160ms ease-out",
        }}
      />
    </div>
  );
}