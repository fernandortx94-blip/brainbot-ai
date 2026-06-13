export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  images?: string[];
  attachment?: { type: "image"; dataUrl: string; name?: string };
};

export type ChatSession = {
  id: string;
  title: string;
  section: string; // section id, e.g. "chat"
  messages: ChatMessage[];
  updatedAt: number;
};

const KEY = "brainbot.sessions.v1";

import { isGuest } from "./guest-mode";

export function loadSessions(): ChatSession[] {
  if (isGuest()) return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as ChatSession[];
  } catch { return []; }
}

export function saveSessions(s: ChatSession[]) {
  if (isGuest()) return;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

export function upsertSession(s: ChatSession) {
  if (isGuest()) return;
  const all = loadSessions();
  const idx = all.findIndex((x) => x.id === s.id);
  if (idx >= 0) all[idx] = s; else all.unshift(s);
  saveSessions(all);
}

export function deleteSession(id: string) {
  if (isGuest()) return;
  saveSessions(loadSessions().filter((s) => s.id !== id));
}

export function newSessionId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
