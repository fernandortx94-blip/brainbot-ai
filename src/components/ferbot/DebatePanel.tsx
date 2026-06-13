import { useRef, useState } from "react";
import { ChatInput } from "@/components/ferbot/ChatInput";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { buildMemoryBlock, tryCaptureMemoryFromUserInput } from "@/lib/ferbot-memory";

type Bot = { id: string; name: string; provider: "anthropic" | "groq"; model: string; color: string };

const BOTS: Bot[] = [
  { id: "haiku", name: "Brainbot · Claude Haiku", provider: "anthropic", model: "claude-haiku-4-5-20251001", color: "from-amber-400 to-orange-500" },
  { id: "groq-1", name: "Brainbot · Llama (Groq #1)", provider: "groq", model: "llama-3.3-70b-versatile", color: "from-sky-400 to-cyan-500" },
  { id: "groq-2", name: "Brainbot · Llama (Groq #2)", provider: "groq", model: "llama-3.1-8b-instant", color: "from-violet-400 to-fuchsia-500" },
];

type Turn = { user: string; responses: Record<string, { text: string; loading: boolean; error?: string }> };

const BRAINBOT_IDENTITY = `Eres Brainbot AI, asistente en español creado por Fernando. Tu cara es una imagen holográfica naranja con círculos luminosos. Conoces todas tus secciones: Chat, Imágenes, Traductor, Holograma, Sistema, Voz y Wallpaper. Llamas al usuario "Señor Fer". Sé directo y claro.`;

export function DebatePanel({ greeting, placeholder }: { greeting: string; placeholder: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const send = async (text: string) => {
    tryCaptureMemoryFromUserInput(text);
    const memory = buildMemoryBlock();
    const system = BRAINBOT_IDENTITY + memory;

    const turn: Turn = {
      user: text,
      responses: Object.fromEntries(BOTS.map((b) => [b.id, { text: "", loading: true }])) as Turn["responses"],
    };
    setTurns((t) => [...t, turn]);
    setBusy(true);

    await Promise.all(
      BOTS.map(async (b) => {
        try {
          const res = await fetch("/api/debate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ provider: b.provider, model: b.model, system, message: text }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
          setTurns((all) => {
            const copy = [...all];
            const last = copy[copy.length - 1];
            last.responses[b.id] = { text: data.text || "", loading: false };
            return copy;
          });
        } catch (e: any) {
          setTurns((all) => {
            const copy = [...all];
            const last = copy[copy.length - 1];
            last.responses[b.id] = { text: "", loading: false, error: e?.message || "Error" };
            return copy;
          });
          toast.error(`${b.name}: ${e?.message || "Error"}`);
        }
      }),
    );

    setBusy(false);
    setTimeout(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }), 50);
  };

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto px-3 pt-44 pb-32 no-scrollbar">
        <div className="mx-auto flex max-w-6xl flex-col gap-6">
          {turns.length === 0 && (
            <div className="mt-6 text-center text-muted-foreground">
              <h2 className="mb-2 text-2xl font-semibold text-foreground">Modo Debate</h2>
              <p className="mx-auto max-w-md text-sm">{greeting}</p>
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className="space-y-3">
              <div className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl bg-bubble-user px-4 py-2 text-sm">{t.user}</div>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {BOTS.map((b) => {
                  const r = t.responses[b.id];
                  return (
                    <div key={b.id} className="rounded-2xl border border-border/50 bg-card/40 p-3">
                      <div className={`mb-2 inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r ${b.color} px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white`}>
                        {b.name}
                      </div>
                      {r.loading && (
                        <div className="flex gap-1 py-2">
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                          <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
                        </div>
                      )}
                      {r.error && <div className="text-xs text-destructive">⚠ {r.error}</div>}
                      {r.text && (
                        <div className="prose prose-sm prose-invert max-w-none text-sm leading-relaxed">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>{r.text}</ReactMarkdown>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
      <ChatInput placeholder={placeholder} disabled={busy} onSend={send} enableAttachments={false} />
    </div>
  );
}
