import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ChatInput, type ChatInputAttachment } from "@/components/ferbot/ChatInput";
import { MessageBubble } from "@/components/ferbot/MessageBubble";
import {
  type ChatSession,
  type ChatMessage,
  loadSessions,
  upsertSession,
  newSessionId,
} from "@/lib/ferbot-storage";
import { loadVoiceSettings, speak } from "@/lib/voice";
import { toast } from "sonner";
import { buildMemoryBlock, tryCaptureMemoryFromUserInput } from "@/lib/ferbot-memory";
import { buildLongTermBlock, fetchRecentSummaries, saveConversationSummary } from "@/lib/ferbot-longterm";

type Mode = "search" | "plain";

export async function streamChat(
  payload: {
    mode: Mode;
    messages: any[];
    system?: string;
    model?: string;
    provider?: "anthropic" | "groq";
    memoryBlock?: string;
    longTermBlock?: string;
    raw?: boolean;
  },
  handlers: {
    onDelta?: (text: string) => void;
    onImages?: (urls: string[]) => void;
    onDone?: () => void;
    onError?: (err: string) => void;
  },
) {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.body) {
    let msg = `HTTP ${res.status}`;
    try { const j = await res.json(); msg = j.error || msg; } catch {}
    handlers.onError?.(msg);
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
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
          if (obj.type === "delta" && obj.text) handlers.onDelta?.(obj.text);
          else if (obj.type === "images") handlers.onImages?.(obj.images || []);
          else if (obj.type === "done") handlers.onDone?.();
          else if (obj.type === "error") handlers.onError?.(obj.error || "error");
        } catch {}
      }
    }
  }
}

export function ChatPanel({
  sectionId,
  sectionTitle,
  mode = "plain",
  systemPrompt,
  placeholder,
  greeting,
  enableAttachments = true,
  externalSessionId,
  onSessionChange,
  compact = false,
  extraTopPad = false,
  provider = "anthropic",
  model,
}: {
  sectionId: string;
  sectionTitle: string;
  mode?: Mode;
  systemPrompt?: string;
  placeholder?: string;
  greeting?: string;
  enableAttachments?: boolean;
  externalSessionId?: string | null;
  onSessionChange?: (s: ChatSession) => void;
  compact?: boolean;
  extraTopPad?: boolean;
  provider?: "anthropic" | "groq";
  model?: string;
}) {
  const [session, setSession] = useState<ChatSession>(() => ({
    id: newSessionId(),
    title: "Nueva conversación",
    section: sectionId,
    messages: [],
    updatedAt: Date.now(),
  }));
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [refining, setRefining] = useState(false);
  void refining;
  const scrollRef = useRef<HTMLDivElement>(null);
  const longTermRef = useRef<string>("");
  const sessionRef = useRef<ChatSession | null>(null);
  const lastSummarizedRef = useRef<string>("");

  // Load long-term memory once per section/session.
  useEffect(() => {
    let cancelled = false;
    fetchRecentSummaries(5).then((arr) => {
      if (!cancelled) longTermRef.current = buildLongTermBlock(arr);
    });
    return () => { cancelled = true; };
  }, [externalSessionId, sectionId]);

  // Persist a summary on unmount if the conversation is meaningful.
  useEffect(() => {
    return () => {
      const s = sessionRef.current;
      if (!s || s.messages.length < 2) return;
      if (s.id === lastSummarizedRef.current) return;
      lastSummarizedRef.current = s.id;
      const transcript = s.messages
        .map((m) => `${m.role === "user" ? "Señor Fer" : "Brainbot"}: ${m.content}`)
        .join("\n");
      fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      })
        .then((r) => r.json())
        .then((j) => { if (j?.summary) saveConversationSummary(sectionId, j.summary); })
        .catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (externalSessionId) {
      const found = loadSessions().find((s) => s.id === externalSessionId);
      if (found) setSession(found);
    } else {
      setSession({
        id: newSessionId(),
        title: "Nueva conversación",
        section: sectionId,
        messages: [],
        updatedAt: Date.now(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalSessionId]);

  const lastMsg = session.messages[session.messages.length - 1];
  const lastContentLen = lastMsg?.content?.length ?? 0;
  const [atBottom, setAtBottom] = useState(true);

  const checkAtBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    setAtBottom(near);
  };

  const scrollToBottom = (smooth = true) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };

  useEffect(() => {
    if (atBottom) scrollToBottom(!streaming);
  }, [session.messages.length, lastContentLen, loading, streaming, atBottom]);

  useEffect(() => { sessionRef.current = session; }, [session]);

  const persist = (next: ChatSession) => {
    setSession(next);
    sessionRef.current = next;
    if (next.messages.length > 0) upsertSession(next);
    onSessionChange?.(next);
  };

  const send = async (text: string, attachment?: ChatInputAttachment) => {
    const captured = tryCaptureMemoryFromUserInput(text);
    if (captured) toast.success(`📝 Recordaré: ${captured.slice(0, 60)}${captured.length > 60 ? "…" : ""}`);
    const userMsg: ChatMessage = { role: "user", content: text, attachment };
    const titledFirst = session.messages.length === 0;
    const next: ChatSession = {
      ...session,
      title: titledFirst ? text.slice(0, 40) || "Nueva conversación" : session.title,
      messages: [...session.messages, userMsg],
      updatedAt: Date.now(),
    };
    persist(next);
    setLoading(true);

    try {
      const apiMessages = next.messages.map((m) => {
        if (m.attachment?.type === "image") {
          return {
            role: m.role,
            content: [
              { type: "text", text: m.content || "Analiza esta imagen." },
              { type: "image_url", image_url: { url: m.attachment.dataUrl } },
            ],
          };
        }
        return { role: m.role, content: m.content };
      });

      // Insert empty assistant message that will fill up via stream
      const aiPlaceholder: ChatMessage = { role: "assistant", content: "" };
      const withAi: ChatSession = {
        ...next,
        messages: [...next.messages, aiPlaceholder],
        updatedAt: Date.now(),
      };
      setSession(withAi);
      setStreaming(true);
      setLoading(false);

      let acc = "";
      let imgs: string[] | undefined = undefined;

      const memoryBlock = buildMemoryBlock();
      const longTermBlock = longTermRef.current;
      const effectiveSystem = mode === "plain"
        ? ((systemPrompt || "") + memoryBlock + longTermBlock)
        : undefined;

      await streamChat(
        {
          mode,
          messages: apiMessages,
          system: effectiveSystem,
          provider,
          model,
          memoryBlock: mode === "search" ? memoryBlock : undefined,
          longTermBlock: mode === "search" ? longTermBlock : undefined,
        },
        {
          onImages: (images) => { imgs = images; },
          onDelta: (delta) => {
            acc += delta;
            setSession((s) => {
              const msgs = [...s.messages];
              const last = msgs[msgs.length - 1];
              if (last?.role === "assistant") {
                msgs[msgs.length - 1] = { ...last, content: acc, images: imgs };
              }
              return { ...s, messages: msgs, updatedAt: Date.now() };
            });
          },
          onError: (err) => { throw new Error(err); },
        },
      );

      // Persist draft state
      let finalContent = acc;
      const draftSession: ChatSession = {
        ...withAi,
        messages: [
          ...withAi.messages.slice(0, -1),
          { role: "assistant", content: finalContent, images: imgs },
        ],
        updatedAt: Date.now(),
      };
      persist(draftSession);

      // Self-critique pass: refine the draft silently and swap in the improved text.
      if (acc && acc.length > 40) {
        setRefining(true);
        try {
          const r = await fetch("/api/critique", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ draft: acc, userQuestion: text }),
          });
          if (r.ok) {
            const j = await r.json();
            if (j?.text && typeof j.text === "string" && j.text.trim()) {
              finalContent = j.text;
              const refined: ChatSession = {
                ...draftSession,
                messages: [
                  ...draftSession.messages.slice(0, -1),
                  { role: "assistant", content: finalContent, images: imgs },
                ],
                updatedAt: Date.now(),
              };
              persist(refined);
            }
          }
        } catch {} finally { setRefining(false); }
      }

      // Always read the assistant's response aloud and drive the hologram FX.
      if (finalContent) {
        const v = loadVoiceSettings();
        speak(finalContent, v);
      }
    } catch (e: any) {
      toast.error(e?.message || "Error al obtener respuesta");
      // Remove empty placeholder on failure
      setSession((s) => {
        const msgs = [...s.messages];
        const last = msgs[msgs.length - 1];
        if (last?.role === "assistant" && !last.content) msgs.pop();
        return { ...s, messages: msgs };
      });
    } finally {
      setStreaming(false);
      setLoading(false);
    }
  };

  const showGreeting = session.messages.length === 0;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <div ref={scrollRef} onScroll={checkAtBottom} style={{ WebkitOverflowScrolling: "touch", overscrollBehavior: "contain" }} className={`flex-1 min-h-0 overflow-y-auto px-4 no-scrollbar ${compact ? "pt-3 pb-24" : extraTopPad ? "pt-44 pb-32" : "pt-28 pb-32"}`}>
        <div className="mx-auto flex max-w-3xl flex-col gap-2">
          {showGreeting && greeting && (
            <div className="mt-10 text-center text-muted-foreground">
              <h2 className="mb-2 text-2xl font-semibold text-foreground">{sectionTitle}</h2>
              <p className="mx-auto max-w-md text-sm">{greeting}</p>
            </div>
          )}
          {session.messages.map((m, i) => <MessageBubble key={i} msg={m} />)}
          {loading && (
            <div className="flex justify-start">
              <div className="flex gap-1 rounded-2xl bg-bubble-ai px-4 py-3">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            </div>
          )}
        </div>
      </div>
      {!atBottom && (
        <button
          onClick={() => { setAtBottom(true); scrollToBottom(true); }}
          aria-label="Bajar al final"
          className="absolute bottom-24 left-1/2 z-20 -translate-x-1/2 flex h-10 w-10 items-center justify-center rounded-full glass-strong shadow-float hover:shadow-glow transition-all"
        >
          <ChevronDown className="h-5 w-5 text-primary" />
        </button>
      )}
      <ChatInput placeholder={placeholder} disabled={loading || streaming} onSend={send} enableAttachments={enableAttachments} />
    </div>
  );
}
