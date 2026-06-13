import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight, Zap, Copy, Volume2, X, ClipboardPaste, Clock,
  Globe, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { streamChat } from "@/components/ferbot/ChatPanel";

type Lang = { code: string; label: string; flag: string };

const LANGS: Lang[] = [
  { code: "auto", label: "Detectar idioma", flag: "🌐" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "en", label: "Inglés", flag: "🇬🇧" },
  { code: "fr", label: "Francés", flag: "🇫🇷" },
  { code: "de", label: "Alemán", flag: "🇩🇪" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "pt", label: "Portugués", flag: "🇵🇹" },
  { code: "ja", label: "Japonés", flag: "🇯🇵" },
  { code: "zh", label: "Chino", flag: "🇨🇳" },
  { code: "ar", label: "Árabe", flag: "🇸🇦" },
  { code: "ru", label: "Ruso", flag: "🇷🇺" },
  { code: "ko", label: "Coreano", flag: "🇰🇷" },
  { code: "hi", label: "Hindi", flag: "🇮🇳" },
  { code: "tr", label: "Turco", flag: "🇹🇷" },
  { code: "pl", label: "Polaco", flag: "🇵🇱" },
  { code: "nl", label: "Holandés", flag: "🇳🇱" },
  { code: "sv", label: "Sueco", flag: "🇸🇪" },
  { code: "el", label: "Griego", flag: "🇬🇷" },
  { code: "he", label: "Hebreo", flag: "🇮🇱" },
  { code: "id", label: "Indonesio", flag: "🇮🇩" },
  { code: "th", label: "Tailandés", flag: "🇹🇭" },
];

const PLACEHOLDERS = [
  "Escribe el texto a traducir...",
  "Type something to translate...",
  "Écris quelque chose à traduire...",
  "Schreibe etwas zum Übersetzen...",
  "翻訳するテキストを入力...",
  "Escreva algo para traduzir...",
];

type HistoryItem = { src: string; out: string; from: string; to: string; ts: number };
const HISTORY_KEY = "brainbot.translator.history";

import { isGuest } from "@/lib/guest-mode";

function loadHistory(): HistoryItem[] {
  if (isGuest()) return [];
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); } catch { return []; }
}
function saveHistory(h: HistoryItem[]) {
  if (isGuest()) return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 10)));
}

function langByCode(code: string) {
  return LANGS.find((l) => l.code === code) || LANGS[0];
}

function speak(text: string, lang: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    if (lang && lang !== "auto") u.lang = lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {}
}

function LangPicker({
  open, onClose, value, onSelect, exclude,
}: {
  open: boolean; onClose: () => void; value: string;
  onSelect: (code: string) => void; exclude?: string[];
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 animate-in fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-3xl glass-strong border-t border-border/40 p-4 max-h-[70dvh] overflow-y-auto no-scrollbar animate-in slide-in-from-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-muted-foreground/30" />
        <h3 className="mb-3 text-center text-sm font-semibold text-muted-foreground">Selecciona idioma</h3>
        <div className="flex flex-wrap gap-2 pb-4">
          {LANGS.filter((l) => !exclude?.includes(l.code)).map((l) => {
            const active = value === l.code;
            return (
              <button
                key={l.code}
                onClick={() => { onSelect(l.code); onClose(); }}
                className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition-all ${
                  active
                    ? "bg-primary text-primary-foreground shadow-glow"
                    : "bg-secondary text-foreground hover:bg-muted"
                }`}
              >
                <span className="text-base">{l.flag}</span>
                {l.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TranslatorSection() {
  const [from, setFrom] = useState("auto");
  const [to, setTo] = useState("en");
  const [text, setText] = useState("");
  const [out, setOut] = useState("");
  const [detected, setDetected] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState<"from" | "to" | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [phIndex, setPhIndex] = useState(0);
  const [swapRot, setSwapRot] = useState(0);

  useEffect(() => { setHistory(loadHistory()); }, []);
  useEffect(() => {
    const t = window.setInterval(() => setPhIndex((i) => (i + 1) % PLACEHOLDERS.length), 3000);
    return () => window.clearInterval(t);
  }, []);

  const swap = () => {
    if (from === "auto") return;
    setSwapRot((r) => r + 180);
    setFrom(to);
    setTo(from);
    setText(out);
    setOut(text);
    setDetected(null);
  };

  const translate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setOut("");
    setDetected(null);
    try {
      const fromLabel = langByCode(from).label;
      const toLabel = langByCode(to).label;
      const sys = from === "auto"
        ? `Eres un motor de traducción profesional. Detecta el idioma de entrada y tradúcelo al ${toLabel}. Formato obligatorio de respuesta: primera línea EXACTA con el código ISO del idioma detectado, así: "LANG:xx" (xx es el código de 2 letras como es, en, fr, de, it, pt, ja, zh, ar, ru, ko, hi, tr, pl, nl, sv, el, he, id, th). En la SEGUNDA línea y siguientes solo la traducción literal sin explicaciones, sin comentarios, sin comillas, sin prefijos.`
        : `Eres un motor de traducción profesional. Traduce el texto desde ${fromLabel} al ${toLabel}. Devuelve SOLO la traducción literal, sin explicaciones, sin comentarios, sin saludos, sin comillas, sin prefijos.`;

      let acc = "";
      let foundLang = false;
      await streamChat(
        { mode: "plain", system: sys, raw: true, messages: [{ role: "user", content: text }] },
        {
          onDelta: (d) => {
            acc += d;
            let visible = acc;
            if (from === "auto") {
              const m = acc.match(/^LANG:([a-z]{2})\s*\n?/i);
              if (m) {
                if (!foundLang) { setDetected(m[1].toLowerCase()); foundLang = true; }
                visible = acc.slice(m[0].length);
              } else {
                // hide until we know it's not a LANG line
                visible = "";
              }
            }
            setOut(visible);
          },
          onError: (e) => { throw new Error(e); },
        },
      );
      // persist history
      const finalOut = from === "auto" ? acc.replace(/^LANG:[a-z]{2}\s*\n?/i, "") : acc;
      const next = [{ src: text, out: finalOut, from, to, ts: Date.now() }, ...history].slice(0, 10);
      setHistory(next);
      saveHistory(next);
    } catch (e: any) {
      toast.error(e?.message || "Error al traducir");
    } finally {
      setLoading(false);
    }
  };

  const copy = (s: string) => {
    if (!s) return;
    navigator.clipboard.writeText(s).then(() => toast.success("Copiado al portapapeles"));
  };

  const paste = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setText(t.slice(0, 2000));
    } catch { toast.error("No se pudo pegar"); }
  };

  const fromLang = langByCode(from);
  const toLang = langByCode(to);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto px-4 pb-6 pt-28 no-scrollbar">
      <div className="mx-auto flex w-full max-w-5xl min-h-0 flex-1 flex-col gap-4">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 items-center gap-2">
            <button
              onClick={() => setPickerOpen("from")}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl glass border border-border/40 px-4 py-3 text-sm font-medium transition-all hover:border-primary/40 hover:shadow-glow"
            >
              <span className="text-lg">{fromLang.flag}</span>
              <span className="truncate">{fromLang.label}</span>
            </button>
            <button
              onClick={swap}
              disabled={from === "auto"}
              aria-label="Intercambiar idiomas"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow transition-all hover:scale-110 disabled:opacity-40"
              style={{ transform: `rotate(${swapRot}deg)`, transition: "transform 400ms cubic-bezier(.4,.2,.2,1)" }}
            >
              <ArrowLeftRight className="h-5 w-5" />
            </button>
            <button
              onClick={() => setPickerOpen("to")}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl glass border border-border/40 px-4 py-3 text-sm font-medium transition-all hover:border-primary/40 hover:shadow-glow"
            >
              <span className="text-lg">{toLang.flag}</span>
              <span className="truncate">{toLang.label}</span>
            </button>
          </div>
          <button
            onClick={() => setHistoryOpen(true)}
            aria-label="Historial"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full glass border border-border/40 transition-all hover:border-primary/40 hover:shadow-glow"
          >
            <Clock className="h-5 w-5 text-primary" />
          </button>
        </div>

        {/* Two panels */}
        <div className="grid grid-cols-1 gap-3 min-[600px]:grid-cols-2 min-[600px]:items-start">
          {/* Source */}
          <div className="flex flex-col gap-2">
            <div className="group relative flex flex-col rounded-2xl glass border border-border/40 p-3 transition-all focus-within:border-primary/60 focus-within:shadow-glow">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, 2000))}
                placeholder={PLACEHOLDERS[phIndex]}
                className="min-h-[160px] resize-none bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70 placeholder:transition-opacity"
              />
              <div className="mt-2 flex items-center justify-between">
                <div className="flex gap-1">
                  <button onClick={paste} title="Pegar"
                    className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                    <ClipboardPaste className="h-4 w-4" />
                  </button>
                  <button onClick={() => speak(text, from === "auto" ? "" : from)} disabled={!text}
                    title="Escuchar" className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40">
                    <Volume2 className="h-4 w-4" />
                  </button>
                  {text && (
                    <button onClick={() => { setText(""); setOut(""); setDetected(null); }}
                      title="Limpiar" className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <span className={`text-xs font-mono ${text.length > 1800 ? "text-orange-400" : "text-muted-foreground"}`}>
                  {text.length}/2000
                </span>
              </div>
            </div>
            {detected && (
              <div className="inline-flex w-fit items-center gap-1.5 self-start rounded-full bg-primary/10 px-3 py-1 text-xs text-primary border border-primary/30 animate-in fade-in">
                <Globe className="h-3 w-3" />
                Detectado: {langByCode(detected).flag} {langByCode(detected).label}
              </div>
            )}
          </div>

          {/* Result */}
          <div className="flex flex-col gap-2 min-[600px]:order-none">
            <div className="flex min-h-[200px] flex-col rounded-2xl glass border border-primary/20 bg-primary/5 p-3">
              <div className="flex-1 text-[15px] leading-relaxed whitespace-pre-wrap">
                {out || <span className="text-muted-foreground">La traducción aparecerá aquí...</span>}
              </div>
              <div className="mt-2 flex justify-end gap-1">
                <button onClick={() => copy(out)} disabled={!out}
                  title="Copiar" className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40">
                  <Copy className="h-4 w-4" />
                </button>
                <button onClick={() => speak(out, to)} disabled={!out}
                  title="Escuchar" className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40">
                  <Volume2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => { if (!out) return; setText(out); setOut(""); const f = from; setFrom(to === "auto" ? "en" : to); setTo(f === "auto" ? "en" : f); }}
                  disabled={!out}
                  title="Usar resultado como origen"
                  className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground disabled:opacity-40"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Translate button (centered) */}
        <div className="flex justify-center">
          <button
            onClick={translate}
            disabled={loading || !text.trim()}
            className="inline-flex items-center gap-2 rounded-full px-8 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
            style={{ background: "var(--gradient-primary)" }}
          >
            {loading
              ? <><Loader2 className="h-4 w-4 animate-spin" /> Traduciendo<span className="animate-pulse">...</span></>
              : <><Zap className="h-4 w-4" /> Traducir</>}
          </button>
        </div>
      </div>

      <LangPicker
        open={pickerOpen === "from"}
        onClose={() => setPickerOpen(null)}
        value={from}
        onSelect={setFrom}
      />
      <LangPicker
        open={pickerOpen === "to"}
        onClose={() => setPickerOpen(null)}
        value={to}
        onSelect={setTo}
        exclude={["auto"]}
      />

      {/* History drawer */}
      {historyOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-black/50" onClick={() => setHistoryOpen(false)}>
          <aside
            className="flex h-full w-[88%] max-w-sm flex-col glass-strong border-l border-border/40 animate-in slide-in-from-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/40 p-4">
              <h3 className="text-base font-semibold">Historial</h3>
              <button onClick={() => setHistoryOpen(false)} className="rounded-full p-1.5 hover:bg-secondary">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {history.length === 0 && <p className="text-center text-xs text-muted-foreground py-8">Sin traducciones</p>}
              {history.map((h, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setText(h.src); setOut(h.out); setFrom(h.from); setTo(h.to); setHistoryOpen(false);
                  }}
                  className="w-full rounded-xl border border-border/40 bg-card/40 p-3 text-left transition-all hover:border-primary/40 hover:shadow-glow"
                >
                  <div className="mb-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                    <span>{langByCode(h.from).flag}</span>
                    <ArrowLeftRight className="h-2.5 w-2.5" />
                    <span>{langByCode(h.to).flag}</span>
                  </div>
                  <p className="text-sm line-clamp-2">{h.src}</p>
                  <p className="mt-1 text-xs text-primary line-clamp-2">{h.out}</p>
                </button>
              ))}
              {history.length > 0 && (
                <button
                  onClick={() => { setHistory([]); saveHistory([]); }}
                  className="mt-2 w-full rounded-xl border border-destructive/40 bg-destructive/10 py-2 text-xs text-destructive hover:bg-destructive/20"
                >
                  Limpiar historial
                </button>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
