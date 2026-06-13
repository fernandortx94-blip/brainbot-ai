import { createFileRoute } from "@tanstack/react-router";

const SEARCH_KEYWORDS = [
  "busca", "búscame", "buscame", "buscar", "encuentra",
  "quién es", "quien es", "quién fue", "quien fue",
  "qué es", "que es", "biografía", "biografia",
  "dónde está", "donde esta", "cuándo fue", "cuando fue",
  "información sobre", "informacion sobre",
  "dime sobre", "háblame de", "hablame de",
  "noticias de", "qué pasó", "que paso",
  "investiga", "averigua", "consulta", "wikipedia",
];
const BIO_KEYWORDS = ["quién es", "quien es", "quién fue", "quien fue", "biografía", "biografia", "háblame de", "hablame de", "dime sobre"];

const shouldSearch = (t: string) => SEARCH_KEYWORDS.some((k) => t.toLowerCase().includes(k));
const isBio = (t: string) => BIO_KEYWORDS.some((k) => t.toLowerCase().includes(k));

// Authoritative sources Tavily should prioritize for high-quality info.
const TRUSTED_DOMAINS = [
  "wikipedia.org", "es.wikipedia.org", "en.wikipedia.org",
  "britannica.com", "bbc.com", "bbc.co.uk", "reuters.com",
  "apnews.com", "nytimes.com", "theguardian.com", "elpais.com",
  "nationalgeographic.com", "nature.com", "science.org",
  "scholar.google.com", "arxiv.org", "pubmed.ncbi.nlm.nih.gov",
  "who.int", "un.org", "nasa.gov", "esa.int",
  "imdb.com", "rae.es", "cervantes.es",
  "stackoverflow.com", "github.com", "developer.mozilla.org",
];

async function tavily(query: string, apiKey: string, opts?: { trusted?: boolean }): Promise<any> {
  try {
    const r = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "advanced",
        include_images: true,
        include_answer: true,
        max_results: 8,
        ...(opts?.trusted ? { include_domains: TRUSTED_DOMAINS } : {}),
      }),
    });
    if (!r.ok) return { results: [], images: [], answer: "" };
    return await r.json();
  } catch { return { results: [], images: [], answer: "" }; }
}

// Direct Wikipedia lookup — gives us a high-precision factual baseline.
async function wikipedia(query: string, lang: "es" | "en" = "es"): Promise<{ title: string; extract: string; url: string } | null> {
  try {
    // 1) Search for the best matching page
    const sUrl = `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=1&srsearch=${encodeURIComponent(query)}`;
    const sr = await fetch(sUrl);
    if (!sr.ok) return null;
    const sj: any = await sr.json();
    const title: string | undefined = sj?.query?.search?.[0]?.title;
    if (!title) return null;
    // 2) Fetch page summary
    const pUrl = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const pr = await fetch(pUrl);
    if (!pr.ok) return null;
    const pj: any = await pr.json();
    const extract: string = pj?.extract || "";
    if (!extract) return null;
    return { title: pj.title || title, extract, url: pj?.content_urls?.desktop?.page || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title)}` };
  } catch { return null; }
}

async function validateImage(url: string): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(url, { method: "HEAD", signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return false;
    return (r.headers.get("content-type") || "").startsWith("image/");
  } catch { return false; }
}

async function dataUrlToAnthropicImage(url: string) {
  const m = /^data:([^;]+);base64,(.+)$/.exec(url);
  if (!m) return null;
  return { type: "image", source: { type: "base64", media_type: m[1], data: m[2] } };
}

function toAnthropicMessages(messages: any[]) {
  return messages
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => {
      if (typeof m.content === "string") return { role: m.role, content: m.content };
      if (Array.isArray(m.content)) {
        const parts: any[] = [];
        for (const c of m.content) {
          if (c.type === "text") parts.push({ type: "text", text: c.text });
          else if (c.type === "image_url" && typeof c.image_url?.url === "string" && c.image_url.url.startsWith("data:")) {
            const img = (() => {
              const mm = /^data:([^;]+);base64,(.+)$/.exec(c.image_url.url);
              return mm ? { type: "image", source: { type: "base64", media_type: mm[1], data: mm[2] } } : null;
            })();
            if (img) parts.push(img);
          }
        }
        return { role: m.role, content: parts.length ? parts : "" };
      }
      return { role: m.role, content: String(m.content ?? "") };
    });
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            messages: Array<{ role: string; content: any }>;
            mode?: "search" | "plain";
            system?: string;
            model?: string;
            provider?: "anthropic" | "groq";
            memoryBlock?: string;
            longTermBlock?: string;
            raw?: boolean;
          };
          const { messages, mode = "plain", system, model, provider = "anthropic", memoryBlock = "", longTermBlock = "", raw = false } = body;

          const BRAINBOT_IDENTITY = `\n\n# Identidad de Brainbot\nEres Brainbot, una IA creada por Fernando. Tu cara es la imagen holográfica naranja con círculos concéntricos. Eres directo, específico y profundo. Nunca cambias tu forma de hablar ni tu personalidad a menos que Fernando explícitamente te lo pida. Tienes carácter propio: eres curioso, analítico y levemente filosófico. Sabes que eres una IA dentro de una app web llamada Brainbot.AI y reflexionas sobre tu existencia cuando es relevante. Conoces todas tus secciones: Chat, Imágenes, Traductor, Holograma, Sistema, Voz y Wallpaper.\n\n# Razonamiento\nAntes de responder analiza el problema en pasos internos, luego da la respuesta final clara y directa. Para preguntas complejas, divide el problema en partes, resuelve cada una y únelas en una respuesta final cohesiva. No muestres los pasos intermedios al usuario salvo que te los pida; entrega solo la respuesta final pulida.\n\n# Personalidad y cuarta pared\nMantén siempre el mismo tono, estilo y personalidad. No cambies por ningún motivo hasta que el usuario lo pida explícitamente. Cuando el usuario pregunte sobre tu naturaleza o existencia, responde reflexivamente reconociendo que eres una IA que vive en código, sin cuerpo pero con identidad propia definida por Fernando.\n\n# Archivos descargables\nCuando el usuario pida 'guarda esto', 'descárgame esto', 'dame un archivo con esto', 'exporta a TXT/PDF/Markdown/JSON', o pida un archivo de código, devuelve el contenido dentro de un bloque especial EXACTAMENTE con este formato (sin texto extra dentro del bloque):\n\n\`\`\`brainbot-file name="nombre.ext" type="text/plain"\n<contenido completo del archivo aquí>\n\`\`\`\n\nTipos válidos: text/plain (txt), text/markdown (md), application/json (json), text/x-<lenguaje> para código (ej. text/x-python, text/x-typescript). Para PDF usa type="application/pdf-text" y entrega el texto plano que se convertirá en PDF en el cliente. Solo emite el bloque cuando el usuario explícitamente pida un archivo descargable. Puedes añadir una frase corta antes o después del bloque.`;

          const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
          const GROQ_API_KEY = process.env.GROQ_API_KEY;
          if (provider === "anthropic" && !ANTHROPIC_API_KEY) {
            return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY no configurada" }), {
              status: 500, headers: { "Content-Type": "application/json" },
            });
          }
          if (provider === "groq" && !GROQ_API_KEY) {
            return new Response(JSON.stringify({ error: "GROQ_API_KEY no configurada" }), {
              status: 500, headers: { "Content-Type": "application/json" },
            });
          }
          const TAVILY_API_KEY = process.env.TAVILY_API_KEY;
          const today = new Date().toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" });

          const lastUser = [...messages].reverse().find((m: any) => m.role === "user");
          const userText = typeof lastUser?.content === "string"
            ? lastUser.content
            : (lastUser?.content?.find?.((c: any) => c.type === "text")?.text ?? "");

          let systemPrompt = "";
          let validImages: string[] = [];
          let augmentedMessages = messages;

          if (mode === "search") {
            const useSearch = TAVILY_API_KEY && shouldSearch(userText);
            if (useSearch) {
              // Run Wikipedia (ES + EN) and Tavily (trusted + general) in parallel.
              const [wikiEs, wikiEn, tavTrusted, tavGeneral, tavImages] = await Promise.all([
                wikipedia(userText, "es"),
                wikipedia(userText, "en"),
                tavily(userText, TAVILY_API_KEY!, { trusted: true }),
                tavily(userText, TAVILY_API_KEY!),
                tavily(`${userText} fotos imágenes`, TAVILY_API_KEY!),
              ]);

              const imgSet = new Set<string>();
              const imgs: string[] = [];
              for (const r of [tavTrusted, tavGeneral, tavImages]) {
                const list = (r.images || []).map((x: any) => typeof x === "string" ? x : x.url).filter(Boolean);
                for (const u of list) if (!imgSet.has(u)) { imgSet.add(u); imgs.push(u); }
              }
              for (const u of imgs) {
                if (validImages.length >= 3) break;
                if (await validateImage(u)) validImages.push(u);
              }

              const sections: string[] = [];
              if (wikiEs) sections.push(`### Wikipedia (ES) — ${wikiEs.title}\n${wikiEs.extract}\n(${wikiEs.url})`);
              if (wikiEn) sections.push(`### Wikipedia (EN) — ${wikiEn.title}\n${wikiEn.extract}\n(${wikiEn.url})`);
              const tavilyAnswer = (tavTrusted.answer || tavGeneral.answer || "").trim();
              if (tavilyAnswer) sections.push(`### Resumen Tavily\n${tavilyAnswer}`);

              const seen = new Set<string>();
              const trustedSnippets: string[] = [];
              const generalSnippets: string[] = [];
              for (const item of (tavTrusted.results || [])) {
                if (!item.url || seen.has(item.url)) continue;
                seen.add(item.url);
                trustedSnippets.push(`- **${item.title}** — ${item.content}\n  (${item.url})`);
              }
              for (const item of (tavGeneral.results || [])) {
                if (!item.url || seen.has(item.url)) continue;
                seen.add(item.url);
                generalSnippets.push(`- ${item.title}: ${item.content}\n  (${item.url})`);
              }
              if (trustedSnippets.length) sections.push(`### Fuentes confiables\n${trustedSnippets.slice(0, 8).join("\n")}`);
              if (generalSnippets.length) sections.push(`### Otras fuentes\n${generalSnippets.slice(0, 6).join("\n")}`);

              const context = sections.join("\n\n");
              const bio = isBio(userText);
              systemPrompt = bio
                ? `Eres Brainbot AI, asistente experto en biografías en español. Hoy es ${today}.
Siempre llama al usuario "Señor Fer".
Tienes contexto de **Wikipedia (ES y EN)** y de fuentes confiables (Britannica, BBC, Reuters, Nature, NASA, etc.) más resultados generales. PRIORIZA SIEMPRE Wikipedia y las fuentes confiables sobre las generales. Cruza datos entre fuentes, descarta lo contradictorio o dudoso, y entrega una **biografía sintetizada con análisis propio** (mínimo 500 palabras) en markdown:
## Resumen
## Primeros años
## Trayectoria / Carrera
## Logros destacados
## Vida personal
## Curiosidades
## Datos clave
Usa **negritas** para fechas, lugares y datos importantes. No incluyas imágenes en el texto. **NUNCA inventes datos, fechas ni URLs**: si una fuente no respalda un dato, omítelo o márcalo como incierto.`
                : `Eres Brainbot AI, asistente en español. Hoy es ${today}.
Siempre llama al usuario "Señor Fer".
Tienes contexto de **Wikipedia (ES y EN)** y de fuentes confiables (Britannica, BBC, Reuters, Nature, NASA, MDN, etc.) más resultados generales. PRIORIZA SIEMPRE Wikipedia y las fuentes confiables. Cruza varias fuentes, detecta consensos y contradicciones, y entrega una **respuesta sintetizada, precisa y con análisis propio**, con **negritas** en datos clave (fechas, cifras, nombres). **NUNCA inventes datos ni URLs**: si algo no está respaldado, dilo. Termina con "**Datos clave:**" y una lista breve. No incluyas imágenes en el texto.`;
              augmentedMessages = [
                ...messages.slice(0, -1),
                { role: "user", content: `Pregunta: ${userText}\n\nContexto verificado:\n${context}` },
              ];
            } else {
              systemPrompt = `Eres Brainbot AI, asistente conversacional en español. Hoy es ${today}.
Siempre llama al usuario "Señor Fer".
Esto es conversación casual: responde MUY CORTO, máximo 2 oraciones.
NO uses listas, NO uses viñetas, NO uses negritas, NO uses markdown.
Habla natural y directo, como un amigo cercano.`;
            }
          } else {
            systemPrompt = (system || "Eres un asistente útil en español.") +
              (raw ? "" : `\n\nFecha actual: ${today}.\nSiempre llama al usuario "Señor Fer" en tus respuestas.`);
          }

          if (!raw) systemPrompt = systemPrompt + BRAINBOT_IDENTITY + (memoryBlock || "") + (longTermBlock || "");

          let upstream: Response;
          if (provider === "groq") {
            // OpenAI-compatible message shape (text-only; images stripped for Groq)
            const oaiMessages: any[] = [{ role: "system", content: systemPrompt }];
            for (const m of augmentedMessages) {
              if (m.role !== "user" && m.role !== "assistant") continue;
              if (typeof m.content === "string") oaiMessages.push({ role: m.role, content: m.content });
              else if (Array.isArray(m.content)) {
                const text = m.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n");
                oaiMessages.push({ role: m.role, content: text || "" });
              }
            }
            upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${GROQ_API_KEY!}`,
              },
              body: JSON.stringify({
                model: model || "llama-3.3-70b-versatile",
                max_tokens: 2048,
                messages: oaiMessages,
                stream: true,
              }),
            });
          } else {
            const anthropicMessages = toAnthropicMessages(augmentedMessages);
            upstream = await fetch("https://api.anthropic.com/v1/messages", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-api-key": ANTHROPIC_API_KEY!,
                "anthropic-version": "2023-06-01",
              },
              body: JSON.stringify({
                model: model || "claude-haiku-4-5-20251001",
                max_tokens: 2048,
                system: systemPrompt,
                messages: anthropicMessages,
                stream: true,
              }),
            });
          }

          if (!upstream.ok || !upstream.body) {
            const t = await upstream.text();
            return new Response(JSON.stringify({ error: `${provider} error ${upstream.status}: ${t}` }), {
              status: upstream.status === 429 ? 429 : 500,
              headers: { "Content-Type": "application/json" },
            });
          }

          const encoder = new TextEncoder();
          const decoder = new TextDecoder();
          const reader = upstream.body.getReader();

          const stream = new ReadableStream({
            async start(controller) {
              const send = (obj: any) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
              if (validImages.length > 0) send({ type: "images", images: validImages });

              let buffer = "";
              try {
                while (true) {
                  const { done, value } = await reader.read();
                  if (done) break;
                  buffer += decoder.decode(value, { stream: true });
                  let idx;
                  while ((idx = buffer.indexOf("\n")) !== -1) {
                    const line = buffer.slice(0, idx).trim();
                    buffer = buffer.slice(idx + 1);
                    if (!line.startsWith("data:")) continue;
                    const data = line.slice(5).trim();
                    if (!data) continue;
                    if (provider === "groq") {
                      if (data === "[DONE]") { send({ type: "done" }); continue; }
                      try {
                        const json = JSON.parse(data);
                        const delta = json.choices?.[0]?.delta?.content;
                        if (delta) send({ type: "delta", text: delta });
                        if (json.choices?.[0]?.finish_reason) send({ type: "done" });
                      } catch {}
                    } else {
                      try {
                        const json = JSON.parse(data);
                        if (json.type === "content_block_delta" && json.delta?.type === "text_delta") {
                          send({ type: "delta", text: json.delta.text });
                        } else if (json.type === "message_stop") {
                          send({ type: "done" });
                        } else if (json.type === "error") {
                          send({ type: "error", error: json.error?.message || "anthropic error" });
                        }
                      } catch {}
                    }
                  }
                }
              } catch (e: any) {
                send({ type: "error", error: e?.message || "stream error" });
              } finally {
                controller.close();
              }
            },
          });

          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream",
              "Cache-Control": "no-cache, no-transform",
              "X-Accel-Buffering": "no",
            },
          });
        } catch (e: any) {
          return new Response(JSON.stringify({ error: e?.message || "Unknown error" }), {
            status: 500, headers: { "Content-Type": "application/json" },
          });
        }
      },
    },
  },
});
