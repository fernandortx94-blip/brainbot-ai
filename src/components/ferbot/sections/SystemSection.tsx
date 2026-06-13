import { useEffect, useState } from "react";
import { Battery, Wifi, Cpu, Thermometer, Gauge } from "lucide-react";

function Bar({ label, value, icon, hint, color = "from-primary to-primary/60" }: { label: string; value: number; icon: React.ReactNode; hint?: string; color?: string }) {
  return (
    <div className="rounded-2xl border border-border/50 bg-card/50 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">{icon}{label}</div>
        <div className="text-sm tabular-nums text-muted-foreground">{Math.round(value)}%</div>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div className={`h-full rounded-full bg-gradient-to-r ${color} transition-all duration-500`} style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
      </div>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}


export function SystemSection() {
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(null);
  const [conn, setConn] = useState<{ type: string; downlink: number; rtt: number } | null>(null);
  const [cpu, setCpu] = useState(35);
  const [temp, setTemp] = useState(42);

  useEffect(() => {
    let stop = false;
    (navigator as any).getBattery?.().then((b: any) => {
      const update = () => !stop && setBattery({ level: b.level * 100, charging: b.charging });
      update(); b.addEventListener("levelchange", update); b.addEventListener("chargingchange", update);
    });
    const c = (navigator as any).connection;
    const updateConn = () => c && setConn({ type: c.effectiveType || "—", downlink: c.downlink || 0, rtt: c.rtt || 0 });
    updateConn(); c?.addEventListener?.("change", updateConn);

    // Pseudo CPU: measure event-loop jitter
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const delay = now - last - 500;
      last = now;
      const load = Math.max(5, Math.min(95, 20 + delay * 2 + (Math.random() * 10)));
      setCpu((p) => p * 0.6 + load * 0.4);
      setTemp((p) => p * 0.85 + (35 + load * 0.35) * 0.15);
    };
    const id = setInterval(tick, 500);
    return () => { stop = true; clearInterval(id); };
  }, []);

  const speed = conn ? Math.min(100, (conn.downlink / 10) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto px-4 pb-6 pt-24 no-scrollbar">
      <div className="mx-auto w-full max-w-md space-y-4">
        <div>
          <h2 className="text-2xl font-semibold">Sistema</h2>
          <p className="text-sm text-muted-foreground">Métricas disponibles desde el navegador.</p>
        </div>

        <Bar
          label="Batería"
          value={battery?.level ?? 0}
          icon={<Battery className="h-4 w-4 text-primary" />}
          hint={battery == null ? "No disponible en este dispositivo" : battery.charging ? "Cargando" : "Descargando"}
          color="from-emerald-400 to-emerald-600"
        />
        <Bar
          label="Conexión"
          value={speed}
          icon={<Wifi className="h-4 w-4 text-primary" />}
          hint={conn ? `${conn.type.toUpperCase()} · ${conn.downlink} Mbps · RTT ${conn.rtt} ms` : "No disponible"}
          color="from-sky-400 to-sky-600"
        />
        <Bar
          label="CPU (estimada)"
          value={cpu}
          icon={<Cpu className="h-4 w-4 text-primary" />}
          hint="Estimación basada en jitter del event-loop · No es lectura real del SoC"
          color="from-violet-400 to-violet-600"
        />
        <Bar
          label="Temperatura (estimada)"
          value={temp}
          icon={<Thermometer className="h-4 w-4 text-primary" />}
          hint="El navegador no expone sensores reales · valor aproximado"
          color="from-amber-400 to-rose-500"
        />
        <Bar
          label="Velocidad de red"
          value={Math.min(100, conn ? conn.downlink * 10 : 0)}
          icon={<Gauge className="h-4 w-4 text-primary" />}
          hint={conn ? `${conn.downlink} Mbps efectivos` : "No disponible"}
          color="from-fuchsia-400 to-pink-500"
        />

        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-300">
          ⚠️ El navegador web no permite leer CPU ni temperatura reales del teléfono. Para datos exactos se necesitaría una app nativa de Android.
        </div>
      </div>
    </div>
  );
}
