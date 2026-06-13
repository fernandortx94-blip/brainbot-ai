// Persistent memory for Brainbot — stored in localStorage and injected into system prompts.
const KEY = "brainbot.memory.v1";

export type MemoryItem = { id: string; text: string; createdAt: number };

export function loadMemory(): MemoryItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function saveMemory(items: MemoryItem[]) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(KEY, JSON.stringify(items.slice(-100))); } catch {}
}

export function addMemory(text: string) {
  const t = text.trim();
  if (!t) return;
  const items = loadMemory();
  items.push({ id: crypto.randomUUID?.() ?? String(Date.now()), text: t, createdAt: Date.now() });
  saveMemory(items);
}

export function clearMemory() { saveMemory([]); }

export function removeMemory(id: string) {
  saveMemory(loadMemory().filter((m) => m.id !== id));
}

// Detect "recuerda que ..." / "recuérdame que ..." / "guarda que ..." patterns and store the rest.
// Returns the captured fact if any.
export function tryCaptureMemoryFromUserInput(text: string): string | null {
  const t = text.trim();
  const patterns = [
    /^recuerda(?:me)?\s+que\s+(.+)/i,
    /^recu[eé]rdame\s+que\s+(.+)/i,
    /^guarda\s+que\s+(.+)/i,
    /^anota\s+que\s+(.+)/i,
    /^memoriza\s+que\s+(.+)/i,
    /^recuerda(?:me)?:\s*(.+)/i,
  ];
  for (const p of patterns) {
    const m = t.match(p);
    if (m && m[1]) {
      addMemory(m[1].trim());
      return m[1].trim();
    }
  }
  return null;
}

export function buildMemoryBlock(): string {
  const items = loadMemory();
  if (items.length === 0) return "";
  const list = items.map((m) => `- ${m.text}`).join("\n");
  return `\n\n# Memoria persistente sobre el usuario (Señor Fer)\nEstos datos los recuerdas porque el usuario te pidió que los guardaras. Úsalos cuando sean relevantes:\n${list}`;
}
