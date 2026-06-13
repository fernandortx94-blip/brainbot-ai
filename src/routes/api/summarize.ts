import { createFileRoute } from "@tanstack/react-router";

// Summarize a conversation into 1-3 sentences for long-term memory.
export const Route = createFileRoute("/api/summarize")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { transcript } = (await request.json()) as { transcript: string };
          const key = process.env.ANTHROPIC_API_KEY;
          if (!key || !transcript?.trim()) {
            return new Response(JSON.stringify({ summary: "" }), { headers: { "Content-Type": "application/json" } });
          }
          const r = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-api-key": key,
              "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
              model: "claude-haiku-4-5-20251001",
              max_tokens: 220,
              system: "Resume la siguiente conversación entre el usuario (Señor Fer) y Brainbot en 1-3 oraciones en español, capturando temas, decisiones y datos relevantes a recordar a futuro. Devuelve SOLO el resumen, sin prefijos.",
              messages: [{ role: "user", content: transcript.slice(-6000) }],
            }),
          });
          if (!r.ok) return new Response(JSON.stringify({ summary: "" }), { headers: { "Content-Type": "application/json" } });
          const j = await r.json();
          const text = (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("").trim();
          return new Response(JSON.stringify({ summary: text }), { headers: { "Content-Type": "application/json" } });
        } catch (e: any) {
          return new Response(JSON.stringify({ summary: "", error: e?.message || "error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
