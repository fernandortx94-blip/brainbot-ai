// Long-term Brainbot memory: per-device conversation summaries persisted in Supabase.
import { supabase } from "@/integrations/supabase/client";
import { isGuest } from "./guest-mode";

const DEVICE_KEY = "brainbot.deviceId.v1";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36));
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

export async function saveConversationSummary(section: string, summary: string) {
  if (isGuest()) return;
  const text = summary.trim();
  if (!text) return;
  try {
    await (supabase as any)
      .from("conversation_summaries")
      .insert({ device_id: getDeviceId(), section, summary: text });
  } catch (e) {
    console.warn("[ferbot] saveConversationSummary failed", e);
  }
}

export async function fetchRecentSummaries(limit = 5): Promise<string[]> {
  if (isGuest()) return [];
  try {
    const { data, error } = await (supabase as any)
      .from("conversation_summaries")
      .select("summary, created_at")
      .eq("device_id", getDeviceId())
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error || !data) return [];
    return (data as Array<{ summary: string }>).map((r) => r.summary);
  } catch {
    return [];
  }
}

export function buildLongTermBlock(summaries: string[]): string {
  if (!summaries.length) return "";
  const list = summaries.map((s, i) => `${i + 1}. ${s}`).join("\n");
  return `\n\n# Resúmenes de conversaciones anteriores con el usuario (memoria de largo plazo)\nÚsalos para mantener continuidad. No los repitas literalmente, solo recuérdalos:\n${list}`;
}
