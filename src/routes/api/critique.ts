import { createFileRoute } from "@tanstack/react-router";

// Self-critique pass: takes a draft assistant response and returns a refined version.
export const Route = createFileRoute("/api/critique")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { draft, userQuestion } = (await request.json()) as { draft: string; userQuestion?: string };
          if (!draft?.trim()) {
            return new Response(JSON.stringify({ text: draft || "" }), { headers: { "Content-Type": "application/json" } });
          }
          const key = process.env.ANTHROPIC_API_KEY;
          if (!key) {
            return new Response(JSON.stringify({ text: draft }), { headers: { "Content-Type": "application/json" } });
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
              max_tokens: 2048,
              system: "Eres el revisor interno de Brainbot. Recibes una respuesta borrador y debes mejorarla. Revisa esta respuesta, corrígela si hay errores y mejórala sin cambiar el estilo, el tono ni el formato (markdown, bloques de código, bloques brainbot-file deben preservarse exactamente). Devuelve SOLO la versión final mejorada, sin comentarios, sin explicaciones, sin prefijos.",
              messages: [
                {
                  role: "user",
                  content: `Pregunta original del usuario:\n${userQuestion || "(no disponible)"}\n\nRespuesta borrador a revisar y mejorar:\n---\n${draft}\n---\n\nDevuelve solo la respuesta final mejorada.`,
                },
              ],
            }),
          });
          if (!r.ok) {
            return new Response(JSON.stringify({ text: draft }), { headers: { "Content-Type": "application/json" } });
          }
          const j = await r.json();
          const text = (j.content || []).filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
          return new Response(JSON.stringify({ text: text || draft }), { headers: { "Content-Type": "application/json" } });
        } catch (e: any) {
          return new Response(JSON.stringify({ text: "", error: e?.message || "error" }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
