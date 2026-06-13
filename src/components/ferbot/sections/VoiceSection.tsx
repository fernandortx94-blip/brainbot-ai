import { useEffect, useState } from "react";
import { loadVoiceSettings, saveVoiceSettings, speak, useVoices, type VoiceSettings } from "@/lib/voice";

export function VoiceSection() {
  const [v, setV] = useState<VoiceSettings>(() => loadVoiceSettings());
  const voices = useVoices();

  useEffect(() => { saveVoiceSettings(v); }, [v]);

  return (
    <div className="flex h-full min-h-0 flex-col items-center overflow-y-auto px-4 pb-6 pt-28 no-scrollbar">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Configuración de voz</h2>
          <p className="text-sm text-muted-foreground">Ajusta cómo Brainbot AI lee las respuestas en voz alta.</p>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-secondary p-4">
          <div>
            <div className="text-sm font-medium">Lectura en voz alta</div>
            <div className="text-xs text-muted-foreground">Lee automáticamente cada respuesta</div>
          </div>
          <button
            onClick={() => setV({ ...v, enabled: !v.enabled })}
            className={`relative h-7 w-12 rounded-full transition-colors ${v.enabled ? "bg-primary" : "bg-muted"}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${v.enabled ? "left-[22px]" : "left-0.5"}`} />
          </button>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Proveedor de voz</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setV({ ...v, provider: "browser" })}
              className={`rounded-2xl px-3 py-2 text-sm transition-colors ${v.provider === "browser" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            >
              Navegador
            </button>
            <button
              onClick={() => setV({ ...v, provider: "fish" })}
              className={`rounded-2xl px-3 py-2 text-sm transition-colors ${v.provider === "fish" ? "bg-primary text-primary-foreground" : "bg-secondary"}`}
            >
              Fish Audio (Jarvis)
            </button>
          </div>
        </div>

        {v.provider === "fish" && (
          <div className="space-y-3 rounded-2xl bg-secondary/60 p-4">
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Fish Audio API Key</label>
              <input
                type="password"
                value={v.fishApiKey}
                onChange={(e) => setV({ ...v, fishApiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full rounded-xl bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Voice ID (Jarvis)</label>
              <input
                type="text"
                value={v.fishVoiceId}
                onChange={(e) => setV({ ...v, fishVoiceId: e.target.value })}
                placeholder="reference_id"
                className="w-full rounded-xl bg-background px-3 py-2 text-sm"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">Las claves se guardan localmente en este dispositivo.</p>
          </div>
        )}

        {v.provider === "browser" && (
        <div className="space-y-2">
          <label className="text-sm font-medium">Voz ({voices.length} disponibles en este dispositivo)</label>
          <select
            value={v.voiceURI ?? ""}
            onChange={(e) => setV({ ...v, voiceURI: e.target.value || null })}
            className="w-full rounded-2xl bg-secondary px-4 py-3 text-sm"
          >
            <option value="">Por defecto (español)</option>
            {Object.entries(
              voices.reduce<Record<string, SpeechSynthesisVoice[]>>((acc, vo) => {
                const k = vo.lang || "otros";
                (acc[k] ||= []).push(vo); return acc;
              }, {}),
            )
              .sort(([a], [b]) => (a.startsWith("es") ? -1 : b.startsWith("es") ? 1 : a.localeCompare(b)))
              .map(([lang, list]) => (
                <optgroup key={lang} label={lang}>
                  {list.map((vo) => (
                    <option key={vo.voiceURI} value={vo.voiceURI}>{vo.name}</option>
                  ))}
                </optgroup>
              ))}
          </select>
        </div>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Velocidad</span>
            <span className="text-muted-foreground">{v.rate.toFixed(1)}x</span>
          </div>
          <input type="range" min="0.5" max="2" step="0.1" value={v.rate} onChange={(e) => setV({ ...v, rate: parseFloat(e.target.value) })} className="w-full accent-primary" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Tono</span>
            <span className="text-muted-foreground">{v.pitch.toFixed(1)}</span>
          </div>
          <input type="range" min="0" max="2" step="0.1" value={v.pitch} onChange={(e) => setV({ ...v, pitch: parseFloat(e.target.value) })} className="w-full accent-primary" />
        </div>

        <button
          onClick={() => speak("Hola, soy Brainbot AI. Esta es una prueba de voz.", v)}
          className="w-full rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground"
        >
          Probar voz
        </button>
      </div>
    </div>
  );
}
