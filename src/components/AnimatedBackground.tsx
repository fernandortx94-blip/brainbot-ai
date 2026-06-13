import { useEffect, useRef, useState } from "react";
import { loadWallpaper, type AnimatedBg, type Wallpaper } from "@/lib/wallpaper";

/**
 * Global animated background. Mounted once in the root, fixed inset-0,
 * z-index -1 so it sits behind everything. Hidden when a wallpaper image is set.
 */
export function AnimatedBackground() {
  const [w, setW] = useState<Wallpaper | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Load + subscribe to wallpaper changes
  useEffect(() => {
    setW(loadWallpaper());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent).detail as Wallpaper | undefined;
      setW(detail ?? loadWallpaper());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === "brainbot.wallpaper.v1") setW(loadWallpaper());
    };
    window.addEventListener("brainbot:wallpaper", onChange as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("brainbot:wallpaper", onChange as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const kind: AnimatedBg = !w || w.url ? "none" : w.animatedBg;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || kind === "none") return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let cw = 0, ch = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      cw = canvas.clientWidth;
      ch = canvas.clientHeight;
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const cssVar = (name: string, fb = "") =>
      getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;
    const primary = () => cssVar("--primary", "187 100% 55%");
    const primaryHue = () => parseInt(primary()) || 187;

    // ---- state for each effect ----
    type P = { x: number; y: number; vx: number; vy: number; r: number };
    const particles: P[] = [];
    if (kind === "particles") {
      const n = Math.min(90, Math.floor((cw * ch) / 18000));
      for (let i = 0; i < n; i++)
        particles.push({
          x: Math.random() * cw, y: Math.random() * ch,
          vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4,
          r: Math.random() * 1.6 + 0.6,
        });
    }

    const cols: number[] = [];
    const matrixFont = 16;
    if (kind === "matrix-rain") {
      const c = Math.floor(cw / matrixFont);
      for (let i = 0; i < c; i++) cols[i] = Math.random() * ch;
    }
    const mChars = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789";

    // Cyberpunk rain drops
    type Drop = { x: number; y: number; speed: number; len: number; hue: number };
    const drops: Drop[] = [];
    if (kind === "cyberpunk-rain") {
      const palette = [180, 290, 320];
      const n = Math.min(160, Math.floor(cw / 8));
      for (let i = 0; i < n; i++)
        drops.push({
          x: Math.random() * cw,
          y: Math.random() * ch,
          speed: 2 + Math.random() * 6,
          len: 20 + Math.random() * 60,
          hue: palette[Math.floor(Math.random() * palette.length)],
        });
    }

    // Spiral galaxy
    type Star = { a: number; r: number; arm: number; size: number; bright: number };
    const stars: Star[] = [];
    if (kind === "spiral-galaxy") {
      const n = 1200;
      const arms = 4;
      for (let i = 0; i < n; i++) {
        const r = Math.pow(Math.random(), 0.6) * Math.min(cw, ch) * 0.55;
        const arm = Math.floor(Math.random() * arms);
        stars.push({
          a: (arm / arms) * Math.PI * 2 + r * 0.012 + (Math.random() - 0.5) * 0.4,
          r,
          arm,
          size: Math.random() * 1.3 + 0.3,
          bright: 0.4 + Math.random() * 0.6,
        });
      }
    }

    // Glitch buffer
    let glitchT = 0;

    // Neon fire
    type Flame = { x: number; y: number; vx: number; vy: number; life: number; max: number; hue: number };
    const flames: Flame[] = [];

    // Neural net
    type Node = { x: number; y: number; vx: number; vy: number; phase: number };
    const nodes: Node[] = [];
    if (kind === "neural-net") {
      const n = Math.min(45, Math.floor((cw * ch) / 28000));
      for (let i = 0; i < n; i++)
        nodes.push({
          x: Math.random() * cw, y: Math.random() * ch,
          vx: (Math.random() - 0.5) * 0.25,
          vy: (Math.random() - 0.5) * 0.25,
          phase: Math.random() * Math.PI * 2,
        });
    }

    let gridPhase = 0;
    let auroraT = 0;
    let pulseT = 0;
    let frame = 0;

    const draw = () => {
      raf = requestAnimationFrame(draw);
      frame++;

      if (kind === "particles") {
        ctx.clearRect(0, 0, cw, ch);
        const p = primary();
        for (const pt of particles) {
          pt.x += pt.vx; pt.y += pt.vy;
          if (pt.x < 0 || pt.x > cw) pt.vx *= -1;
          if (pt.y < 0 || pt.y > ch) pt.vy *= -1;
        }
        ctx.lineWidth = 0.6;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const a = particles[i], b = particles[j];
            const dx = a.x - b.x, dy = a.y - b.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 120 * 120) {
              const op = 1 - Math.sqrt(d2) / 120;
              ctx.strokeStyle = `hsl(${p} / ${op * 0.35})`;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
        }
        for (const pt of particles) {
          ctx.fillStyle = `hsl(${p} / 0.85)`;
          ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
        }
      }

      else if (kind === "matrix-rain") {
        ctx.fillStyle = "rgba(0,0,0,0.08)";
        ctx.fillRect(0, 0, cw, ch);
        ctx.fillStyle = "#00ff66";
        ctx.font = `${matrixFont}px monospace`;
        for (let i = 0; i < cols.length; i++) {
          const ch2 = mChars[Math.floor(Math.random() * mChars.length)];
          ctx.fillText(ch2, i * matrixFont, cols[i]);
          cols[i] += matrixFont;
          if (cols[i] > ch && Math.random() > 0.975) cols[i] = 0;
        }
      }

      else if (kind === "grid-pulse") {
        ctx.clearRect(0, 0, cw, ch);
        gridPhase += 0.015;
        const p = primary();
        const step = 48;
        const intensity = (Math.sin(gridPhase) + 1) / 2;
        ctx.strokeStyle = `hsl(${p} / ${0.06 + intensity * 0.18})`;
        ctx.lineWidth = 1;
        for (let x = 0; x <= cw; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ch); ctx.stroke(); }
        for (let y = 0; y <= ch; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(cw, y); ctx.stroke(); }
      }

      else if (kind === "aurora") {
        auroraT += 0.005;
        ctx.clearRect(0, 0, cw, ch);
        const baseHue = primaryHue();
        for (let i = 0; i < 4; i++) {
          const yOff = ch / 2 + Math.sin(auroraT + i) * ch * 0.25;
          const grad = ctx.createRadialGradient(
            cw / 2 + Math.cos(auroraT * 0.6 + i) * cw * 0.3, yOff, 0,
            cw / 2, yOff, Math.max(cw, ch) * 0.6,
          );
          const hue = baseHue + i * 25;
          grad.addColorStop(0, `hsl(${hue} 95% 55% / 0.18)`);
          grad.addColorStop(1, `hsl(${hue} 95% 55% / 0)`);
          ctx.fillStyle = grad; ctx.fillRect(0, 0, cw, ch);
        }
      }

      else if (kind === "cyberpunk-rain") {
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.fillRect(0, 0, cw, ch);
        for (const d of drops) {
          const grad = ctx.createLinearGradient(d.x, d.y - d.len, d.x, d.y);
          grad.addColorStop(0, `hsl(${d.hue} 100% 60% / 0)`);
          grad.addColorStop(1, `hsl(${d.hue} 100% 65% / 0.95)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(d.x, d.y - d.len);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
          d.y += d.speed;
          if (d.y - d.len > ch) {
            d.y = -Math.random() * 100;
            d.x = Math.random() * cw;
          }
        }
      }

      else if (kind === "spiral-galaxy") {
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(0, 0, cw, ch);
        const cx = cw / 2, cy = ch / 2;
        for (const s of stars) {
          s.a += 0.0008 + (0.0008 * (200 / (s.r + 40)));
          const x = cx + Math.cos(s.a) * s.r;
          const y = cy + Math.sin(s.a) * s.r;
          // color from blue → purple → white based on r
          const t = s.r / (Math.min(cw, ch) * 0.55);
          const hue = 220 + t * 60;
          const light = 60 + (1 - t) * 30;
          ctx.fillStyle = `hsl(${hue} 90% ${light}% / ${s.bright})`;
          ctx.beginPath(); ctx.arc(x, y, s.size, 0, Math.PI * 2); ctx.fill();
        }
      }

      else if (kind === "energy-pulse") {
        ctx.fillStyle = "rgba(0,0,0,0.15)";
        ctx.fillRect(0, 0, cw, ch);
        pulseT += 0.01;
        const p = primary();
        const cx = cw / 2, cy = ch / 2;
        const maxR = Math.hypot(cw, ch) / 2;
        for (let i = 0; i < 5; i++) {
          const t = ((pulseT + i / 5) % 1);
          const r = t * maxR;
          const alpha = (1 - t) * 0.6;
          ctx.strokeStyle = `hsl(${p} / ${alpha})`;
          ctx.lineWidth = 2 + (1 - t) * 6;
          ctx.shadowBlur = 30;
          ctx.shadowColor = `hsl(${p})`;
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }

      else if (kind === "digital-glitch") {
        glitchT += 0.02;
        ctx.fillStyle = "rgba(0,0,0,0.4)";
        ctx.fillRect(0, 0, cw, ch);
        const p = primary();
        // static noise dots
        for (let i = 0; i < 60; i++) {
          ctx.fillStyle = `hsl(${p} / ${Math.random() * 0.3})`;
          ctx.fillRect(Math.random() * cw, Math.random() * ch, 2, 2);
        }
        // glitch bands
        const bands = Math.floor(Math.random() * 4);
        for (let i = 0; i < bands; i++) {
          const y = Math.random() * ch;
          const h = 4 + Math.random() * 30;
          const shift = (Math.random() - 0.5) * 60;
          ctx.fillStyle = `hsla(190, 100%, 60%, 0.5)`;
          ctx.fillRect(shift, y, cw, h);
          ctx.fillStyle = `hsla(320, 100%, 60%, 0.35)`;
          ctx.fillRect(-shift, y + 2, cw, h);
        }
        // scan lines
        ctx.fillStyle = "rgba(255,255,255,0.03)";
        for (let y = 0; y < ch; y += 3) ctx.fillRect(0, y, cw, 1);
      }

      else if (kind === "neon-fire") {
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(0, 0, cw, ch);
        // spawn
        for (let i = 0; i < 6; i++) {
          flames.push({
            x: Math.random() * cw,
            y: ch + 4,
            vx: (Math.random() - 0.5) * 0.8,
            vy: -1 - Math.random() * 2.2,
            life: 0,
            max: 60 + Math.random() * 60,
            hue: 180 + Math.random() * 160,
          });
        }
        for (let i = flames.length - 1; i >= 0; i--) {
          const f = flames[i];
          f.life++;
          f.x += f.vx + Math.sin(f.life * 0.1) * 0.6;
          f.y += f.vy;
          f.vy *= 0.985;
          const t = f.life / f.max;
          if (t >= 1) { flames.splice(i, 1); continue; }
          const alpha = (1 - t) * 0.7;
          const r = 6 + t * 26;
          const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
          grad.addColorStop(0, `hsl(${f.hue} 100% 65% / ${alpha})`);
          grad.addColorStop(1, `hsl(${f.hue} 100% 50% / 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
        }
        if (flames.length > 600) flames.splice(0, flames.length - 600);
      }

      else if (kind === "neural-net") {
        ctx.clearRect(0, 0, cw, ch);
        const p = primary();
        for (const n of nodes) {
          n.x += n.vx; n.y += n.vy;
          n.phase += 0.05;
          if (n.x < 0 || n.x > cw) n.vx *= -1;
          if (n.y < 0 || n.y > ch) n.vy *= -1;
        }
        // connections
        const maxD = 180;
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j];
            const dx = a.x - b.x, dy = a.y - b.y;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d < maxD) {
              const op = (1 - d / maxD) * 0.5;
              ctx.strokeStyle = `hsl(${p} / ${op})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
        }
        // nodes
        for (const n of nodes) {
          const pulse = (Math.sin(n.phase) + 1) / 2;
          const r = 2 + pulse * 2.5;
          ctx.fillStyle = `hsl(${p} / ${0.7 + pulse * 0.3})`;
          ctx.shadowBlur = 12;
          ctx.shadowColor = `hsl(${p})`;
          ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.shadowBlur = 0;
      }
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [kind]);

  if (!w || kind === "none") return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: -1,
        pointerEvents: "none",
      }}
    />
  );
}
