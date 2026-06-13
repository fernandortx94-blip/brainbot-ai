import { useState, KeyboardEvent, useRef, useEffect } from "react";
import { Download, RefreshCw, X, Sparkles, Send, AlertCircle } from "lucide-react";

const TIMEOUT_MS = 35000;
const MAX_RETRIES = 2;

function buildUrl(englishPrompt: string, seed: number, stamp: number) {
  const enc = encodeURIComponent(englishPrompt.trim());
  return `https://image.pollinations.ai/prompt/${enc}?seed=${seed}&width=1024&height=1024&nologo=true&enhance=true&t=${stamp}`;
}

export function ImagesSection() {
  const [prompt, setPrompt] = useState("");
  const [lastPrompt, setLastPrompt] = useState("");
  const [url, setUrl] = useState<string>("");
  const [loaded, setLoaded] = useState<boolean>(false);
  const [failed, setFailed] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const englishRef = useRef("");
  const attemptsRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const runIdRef = useRef(0);

  useEffect(() => () => { timersRef.current.forEach((t) => clearTimeout(t)); }, []);

  const startImage = (runId: number) => {
    if (runId !== runIdRef.current) return;
    const tries = attemptsRef.current;
    const stamp = Date.now() + tries * 13;
    const seed = 100 + tries * 31;
    const url = buildUrl(englishRef.current, seed, stamp);
    setUrl(url);
    setLoaded(false);
    setFailed(false);

    const timeoutId = window.setTimeout(() => {
      if (runId !== runIdRef.current) return;
      setLoaded((l) => {
        if (!l) retry(runId);
        return l;
      });
    }, TIMEOUT_MS);
    timersRef.current.push(timeoutId);
  };

  const retry = (runId: number) => {
    const tries = attemptsRef.current;
    if (tries < MAX_RETRIES) {
      attemptsRef.current = tries + 1;
      const tid = window.setTimeout(() => startImage(runId), 800);
      timersRef.current.push(tid);
    } else {
      setFailed(true);
      setLoading(false);
    }
  };

  const translatePrompt = async (p: string): Promise<string> => {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          mode: "plain",
          system: "Translate the user's image prompt to natural, vivid English. Reply ONLY with the translated prompt, no quotes, no explanation.",
          messages: [{ role: "user", content: p }],
        }),
      });
      clearTimeout(timer);
      if (!res.ok || !res.body) return p;
      // Consume the SSE stream and accumulate text
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let text = "";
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
              if (obj.type === "delta" && obj.text) text += obj.text;
            } catch {}
          }
        }
      }
      const t = text.trim().replace(/^["']|["']$/g, "");
      return t || p;
    } catch {
      return p;
    }
  };

  const generate = async (p: string) => {
    if (!p.trim() || loading) return;
    setLoading(true);
    setUrl("");
    setLoaded(false);
    setFailed(false);
    attemptsRef.current = 0;
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    runIdRef.current += 1;
    const runId = runIdRef.current;
    setLastPrompt(p);

    const englishPrompt = await translatePrompt(p);
    if (runId !== runIdRef.current) return;
    englishRef.current = englishPrompt;
    startImage(runId);
  };

  const onImgLoad = () => {
    setLoaded(true);
    setLoading(false);
  };

  const onImgError = () => {
    retry(runIdRef.current);
  };

  const retryNow = () => {
    attemptsRef.current = 0;
    setFailed(false);
    setLoading(true);
    startImage(runIdRef.current);
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      generate(prompt);
    }
  };

  const download = async () => {
    if (!url) return;
    try {
      const r = await fetch(url);
      const blob = await r.blob();
      const obj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = obj;
      a.download = `ferbot-${Date.now()}.jpg`;
      a.click();
      URL.revokeObjectURL(obj);
    } catch {
      window.open(url, "_blank");
    }
  };

  const showEmpty = !loading && !url;

  return (
    <div className="flex h-full min-h-0 flex-col px-4 pb-6 pt-28">
      <div className="mx-auto flex w-full max-w-2xl min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 min-h-0 overflow-y-auto">
          {showEmpty && (
            <div className="mt-8 text-center text-muted-foreground">
              <h2 className="mb-2 text-2xl font-semibold text-gradient-primary font-mono-tech">GENERADOR DE IMÁGENES</h2>
              <p className="text-sm">Describa su visión, Señor Fer. Generaré una imagen en alta resolución.</p>
            </div>
          )}

          {url && (
            <>
              {loading && (
                <p className="mb-3 text-center text-xs uppercase tracking-[0.2em] text-primary font-mono-tech animate-pulse">
                  ⚡ Generando, por favor espere...
                </p>
              )}
              <div className="relative mx-auto aspect-square w-full max-w-xl overflow-hidden rounded-2xl bg-muted border border-border/50 group">
                {!loaded && !failed && (
                  <>
                    <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-muted via-secondary to-muted" />
                    <div className="absolute inset-0 overflow-hidden">
                      <div className="h-full w-full animate-scan bg-gradient-to-b from-transparent via-primary/20 to-transparent" />
                    </div>
                  </>
                )}
                {failed && (
                  <button
                    onClick={retryNow}
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                  >
                    <AlertCircle className="h-5 w-5" />
                    <span>Reintentar</span>
                  </button>
                )}
                {url && !failed && (
                  <img
                    src={url}
                    alt="Imagen generada"
                    onLoad={onImgLoad}
                    onError={onImgError}
                    className={`h-full w-full cursor-zoom-in object-cover transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"}`}
                    onClick={() => loaded && setPreview(url)}
                  />
                )}
                {loaded && (
                  <button
                    onClick={download}
                    className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full glass-strong shadow-glow opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Descargar"
                  >
                    <Download className="h-4 w-4 text-primary" />
                  </button>
                )}
              </div>
              {failed && (
                <p className="mt-3 text-center text-xs text-destructive">
                  No se pudo generar. Intente con otra descripción.
                </p>
              )}
              {!loading && (
                <button
                  onClick={() => generate(lastPrompt)}
                  className="mx-auto mt-4 inline-flex items-center justify-center gap-2 rounded-full glass-strong px-5 py-2.5 text-sm font-medium hover:shadow-glow transition-all"
                >
                  <RefreshCw className="h-4 w-4 text-primary" /> Generar nueva
                </button>
              )}
            </>
          )}
        </div>

        <div className="mt-4">
          <div className="flex items-end gap-2 rounded-[24px] glass-strong p-2 shadow-input border-glow" style={{ minHeight: 68 }}>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={onKey}
              rows={2}
              placeholder="Describe la imagen que quieres crear..."
              className="flex-1 resize-none bg-transparent px-3 py-3 text-[15px] outline-none placeholder:text-muted-foreground"
              style={{ minHeight: 52 }}
            />
            <button
              disabled={loading || !prompt.trim()}
              onClick={() => generate(prompt)}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-glow disabled:opacity-40 transition-all hover:scale-105"
            >
              {loading ? <Sparkles className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {loading ? "Generando..." : "Generar"}
            </button>
          </div>
        </div>
      </div>

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 backdrop-blur-xl" onClick={() => setPreview(null)}>
          <button className="absolute top-4 right-4 rounded-full glass-strong p-2 text-primary" onClick={() => setPreview(null)}>
            <X className="h-5 w-5" />
          </button>
          <img src={preview} alt="" loading="lazy" decoding="async" className="max-h-full max-w-full rounded-2xl object-contain shadow-glow" />
        </div>
      )}
    </div>
  );
}
