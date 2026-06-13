import { useEffect, useState } from "react";

type VoiceProvider = "browser" | "fish";

type VoiceSettings = {
  enabled: boolean;
  voiceURI: string | null;
  rate: number;
  pitch: number;
  provider: VoiceProvider;
  fishApiKey: string;
  fishVoiceId: string;
};

const KEY = "brainbot.voice.v1";
const FISH_KEY_LS = "brainbot.fish.apiKey";
const FISH_VOICE_LS = "brainbot.fish.voiceId";
const DEFAULTS: VoiceSettings = {
  enabled: false,
  voiceURI: null,
  rate: 1,
  pitch: 1,
  provider: "browser",
  fishApiKey: "",
  fishVoiceId: "",
};

// Detect if running inside Capacitor (native Android/iOS)
function isNative(): boolean {
  return typeof (window as any).Capacitor !== "undefined" &&
    (window as any).Capacitor?.isNativePlatform?.() === true;
}

// Speak using Capacitor TTS plugin (Android native)
async function speakNative(text: string, settings: VoiceSettings) {
  try {
    const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
    await TextToSpeech.speak({
      text,
      lang: "es-ES",
      rate: settings.rate,
      pitch: settings.pitch,
      volume: 1.0,
      category: "ambient",
    });
  } catch (e) {
    console.warn("[TTS native] error", e);
  }
}

export function loadVoiceSettings(): VoiceSettings {
  let base: VoiceSettings = DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) base = { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {}
  try {
    const k = localStorage.getItem(FISH_KEY_LS);
    const v = localStorage.getItem(FISH_VOICE_LS);
    if (k) base = { ...base, fishApiKey: k };
    if (v) base = { ...base, fishVoiceId: v };
  } catch {}
  return base;
}

export function saveVoiceSettings(v: VoiceSettings) {
  try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {}
  try {
    localStorage.setItem(FISH_KEY_LS, v.fishApiKey || "");
    localStorage.setItem(FISH_VOICE_LS, v.fishVoiceId || "");
  } catch {}
}

function getVoicesAsync(timeout = 1500): Promise<SpeechSynthesisVoice[]> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    let voices = synth.getVoices();
    if (voices.length) return resolve(voices);
    const start = Date.now();
    const handler = () => {
      voices = synth.getVoices();
      if (voices.length) {
        synth.removeEventListener("voiceschanged", handler);
        resolve(voices);
      }
    };
    synth.addEventListener("voiceschanged", handler);
    const iv = setInterval(() => {
      voices = synth.getVoices();
      if (voices.length || Date.now() - start > timeout) {
        clearInterval(iv);
        synth.removeEventListener("voiceschanged", handler);
        resolve(voices);
      }
    }, 150);
  });
}

// Strip markdown to plain text so the TTS sounds natural
function cleanForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_~#>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

let currentFishAudio: HTMLAudioElement | null = null;
let fishPulseTimer: number | null = null;

async function speakFish(text: string, s: VoiceSettings) {
  const fire = (type: string, detail?: any) =>
    window.dispatchEvent(new CustomEvent(type, { detail }));
  try {
    if (currentFishAudio) {
      try { currentFishAudio.pause(); } catch {}
      currentFishAudio = null;
    }
    if (fishPulseTimer) { clearInterval(fishPulseTimer); fishPulseTimer = null; }

    const res = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${s.fishApiKey}`,
        "model": "speech-1.6",
      },
      body: JSON.stringify({
        text,
        reference_id: s.fishVoiceId,
        format: "mp3",
        latency: "normal",
      }),
    });
    if (!res.ok) {
      console.warn("[fish] HTTP", res.status, await res.text().catch(() => ""));
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    currentFishAudio = audio;
    audio.onplay = () => {
      fire("ferbot:speech-start");
      fishPulseTimer = window.setInterval(() => {
        const intensity = 0.55 + Math.random() * 0.4;
        fire("ferbot:speech-boundary", { intensity });
      }, 180);
    };
    const cleanup = () => {
      if (fishPulseTimer) { clearInterval(fishPulseTimer); fishPulseTimer = null; }
      fire("ferbot:speech-end");
      URL.revokeObjectURL(url);
      if (currentFishAudio === audio) currentFishAudio = null;
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    await audio.play();
  } catch (e) {
    console.warn("[fish] error", e);
  }
}

export async function speak(text: string, settings?: VoiceSettings) {
  if (typeof window === "undefined") return;
  const s = settings ?? loadVoiceSettings();
  const cleanEarly = cleanForSpeech(text);
  if (!cleanEarly) return;

  // Use native Capacitor TTS on Android
  if (isNative()) {
    return speakNative(cleanEarly, s);
  }

  if (s.provider === "fish" && s.fishApiKey && s.fishVoiceId) {
    try { window.speechSynthesis?.cancel(); } catch {}
    return speakFish(cleanEarly, s);
  }
  if (!("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  const clean = cleanForSpeech(text);
  if (!clean) return;
  try { synth.cancel(); } catch {}
  // Wait a tick after cancel for some browsers (Chrome) to be ready
  await new Promise((r) => setTimeout(r, 60));
  const voices = await getVoicesAsync();
  const u = new SpeechSynthesisUtterance(clean);
  u.rate = s.rate;
  u.pitch = s.pitch;
  const v =
    voices.find((vo) => vo.voiceURI === s.voiceURI) ??
    voices.find((vo) => vo.lang?.toLowerCase().startsWith("es")) ??
    voices[0];
  if (v) u.voice = v;
  u.lang = v?.lang ?? "es-ES";
  u.onerror = (e) => console.warn("[speak] error", e);
  const fire = (type: string, detail?: any) =>
    window.dispatchEvent(new CustomEvent(type, { detail }));
  u.onstart = () => fire("ferbot:speech-start");
  u.onboundary = (e: SpeechSynthesisEvent) => {
    // Pulse intensity varies per word — use word length as a rough amplitude
    const len = (e.name === "word" ? (clean.slice(e.charIndex, e.charIndex + (e.charLength || 1))).length : 1) || 1;
    const intensity = Math.min(1, 0.55 + len / 14);
    fire("ferbot:speech-boundary", { intensity, charIndex: e.charIndex });
  };
  u.onend = () => fire("ferbot:speech-end");
  // Some Chromium builds pause synth after long idle; resume defensively
  try { synth.resume(); } catch {}
  synth.speak(u);
}

export function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const update = () => setVoices(window.speechSynthesis.getVoices());
    update();
    window.speechSynthesis.onvoiceschanged = update;
    return () => { window.speechSynthesis.onvoiceschanged = null; };
  }, []);
  return voices;
}

export type { VoiceSettings };
