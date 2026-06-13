import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Trash2, X, Plus, MessageSquare } from "lucide-react";
import { SECTIONS, type SectionId } from "@/components/ferbot/Header";
import { loadSessions, deleteSession, type ChatSession } from "@/lib/ferbot-storage";
import { useAuthSession } from "@/components/auth/AuthGate";

function formatDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (sameDay) return `Hoy · ${time}`;
  const yest = new Date(now); yest.setDate(yest.getDate() - 1);
  if (d.toDateString() === yest.toDateString()) return `Ayer · ${time}`;
  return `${d.toLocaleDateString([], { day: "2-digit", month: "short" })} · ${time}`;
}

function lastMessagePreview(s: ChatSession): string {
  const last = s.messages[s.messages.length - 1];
  if (!last) return "Sin mensajes";
  const text = (last.content || "").replace(/\s+/g, " ").trim();
  if (!text) return last.role === "assistant" ? "Respuesta de Brainbot…" : "Mensaje del usuario";
  return text.length > 80 ? text.slice(0, 80) + "…" : text;
}

function baseSection(sectionField: string): SectionId | null {
  const base = sectionField.split(":")[0] as SectionId;
  return (SECTIONS.find((s) => s.id === base) ? base : null);
}

export function HistoryDrawer({
  open,
  onClose,
  onSelect,
  onNew,
  refreshKey,
}: {
  open: boolean;
  onClose: () => void;
  currentSection: SectionId;
  onSelect: (s: ChatSession) => void;
  onNew: () => void;
  refreshKey: number;
}) {
  const { isGuest } = useAuthSession();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ chat: true });

  useEffect(() => {
    if (open) setSessions(loadSessions());
  }, [open, refreshKey]);

  const grouped = useMemo(() => {
    const map: Record<string, ChatSession[]> = {};
    for (const s of sessions) {
      const base = baseSection(s.section);
      if (!base) continue;
      (map[base] ||= []).push(s);
    }
    for (const k in map) map[k].sort((a, b) => b.updatedAt - a.updatedAt);
    return map;
  }, [sessions]);

  const remove = (id: string) => {
    deleteSession(id);
    setSessions(loadSessions());
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={onClose}
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-[88%] max-w-md flex-col bg-card shadow-float transition-transform ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b p-4">
          <h3 className="text-base font-semibold">Historial</h3>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-secondary">
            <X className="h-5 w-5" />
          </button>
        </div>
        <button
          onClick={() => { onNew(); onClose(); }}
          className="mx-4 mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-primary py-2.5 text-sm font-medium text-primary-foreground"
        >
          <Plus className="h-4 w-4" /> Nueva conversación
        </button>

        {isGuest && (
          <div className="mx-4 mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            Modo invitado activo · las conversaciones no se guardan.
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-3">
          {SECTIONS.map((sec) => {
            const list = grouped[sec.id] || [];
            const isOpen = !!expanded[sec.id];
            return (
              <div key={sec.id} className="mb-2">
                <button
                  onClick={() => setExpanded({ ...expanded, [sec.id]: !isOpen })}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium hover:bg-secondary"
                >
                  <span>
                    {sec.title}
                    {list.length > 0 && (
                      <span className="ml-1 text-xs text-muted-foreground">({list.length})</span>
                    )}
                  </span>
                  {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
                {isOpen && (
                  <div className="mt-1 space-y-1.5 pl-1">
                    {list.length === 0 && (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Sin conversaciones</div>
                    )}
                    {list.map((s) => (
                      <div
                        key={s.id}
                        className="group flex items-stretch gap-2 rounded-xl border border-border/40 bg-background/40 transition-colors hover:border-primary/40 hover:bg-secondary"
                      >
                        <button
                          onClick={() => { onSelect(s); onClose(); }}
                          className="flex-1 min-w-0 px-3 py-2.5 text-left"
                          title={s.title}
                        >
                          <div className="truncate text-sm font-medium">{s.title || "Sin título"}</div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {lastMessagePreview(s)}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                            <span>{formatDate(s.updatedAt)}</span>
                            <span className="inline-flex items-center gap-0.5">
                              <MessageSquare className="h-3 w-3" />
                              {s.messages.length}
                            </span>
                          </div>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); remove(s.id); }}
                          className="m-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                          aria-label="Borrar conversación"
                          title="Borrar"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}
