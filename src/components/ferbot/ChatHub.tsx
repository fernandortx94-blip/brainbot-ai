import { useEffect, useState } from "react";
import { Sparkles, FileText, Code2, Cpu, Wand2, Users, ChevronUp, LayoutGrid, Cpu as CpuIcon } from "lucide-react";
import { ChatPanel } from "@/components/ferbot/ChatPanel";
import { DebatePanel } from "@/components/ferbot/DebatePanel";

export type ChatMode = "main" | "summary" | "dev" | "code" | "prompt" | "debate" | "estudiante";

type ProviderId = "anthropic" | "groq";
type ModelOpt = { id: string; label: string; provider: ProviderId; model: string };
const MODEL_OPTIONS: ModelOpt[] = [
  { id: "claude-haiku", label: "Claude Haiku 4.5", provider: "anthropic", model: "claude-haiku-4-5-20251001" },
  { id: "claude-sonnet", label: "Claude Sonnet 4.5", provider: "anthropic", model: "claude-sonnet-4-5-20250929" },
  { id: "llama-70b", label: "Llama 3.3 70B (Groq)", provider: "groq", model: "llama-3.3-70b-versatile" },
  { id: "llama-8b", label: "Llama 3.1 8B (Groq)", provider: "groq", model: "llama-3.1-8b-instant" },
  { id: "gpt-oss", label: "GPT-OSS 20B (Groq)", provider: "groq", model: "openai/gpt-oss-20b" },
];
void CpuIcon;

const BRAINBOT_IDENTITY = `Eres Brainbot AI. Tu cara es una imagen holográfica naranja con círculos luminosos. Fuiste creado por Fernando. Conoces todas tus secciones disponibles en la app: Chat, Imágenes, Traductor, Holograma, Sistema, Voz y Wallpaper. Siempre llamas al usuario "Señor Fer".`;

const MODES: Array<{ id: ChatMode; label: string; short: string; icon: React.ReactNode; system?: string; greeting: string; placeholder: string; attachments: boolean }> = [
  {
    id: "main",
    label: "Chat Principal",
    short: "Chat",
    icon: <Sparkles className="h-3.5 w-3.5" />,
    greeting: "Hazme cualquier pregunta. Buscaré en internet en tiempo real e incluiré imágenes relevantes.",
    placeholder: "Escribe un mensaje...",
    attachments: true,
  },
  {
    id: "summary",
    label: "Resumidor de textos",
    short: "Resumen",
    icon: <FileText className="h-3.5 w-3.5" />,
    system: `${BRAINBOT_IDENTITY}\n\nEres un experto en resumir textos en español. Cuando el usuario pegue un texto, devuelve un resumen claro con párrafos cortos y una lista de **puntos clave** al final usando markdown.`,
    greeting: "Pega aquí cualquier texto y te lo resumiré en puntos clave.",
    placeholder: "Pega aquí el texto a resumir...",
    attachments: true,
  },
  {
    id: "dev",
    label: "Dev AI",
    short: "Dev",
    icon: <Cpu className="h-3.5 w-3.5" />,
    system: `${BRAINBOT_IDENTITY}\n\nEres Dev AI, especialista senior en programación, frameworks, modelos de IA y arquitectura de software. Responde técnico, preciso y detallado en español, con bloques de código cuando aplique.`,
    greeting: "Pregunta sobre frameworks, modelos de IA, arquitectura o cualquier tema técnico.",
    placeholder: "Pregunta de programación o IA...",
    attachments: true,
  },
  {
    id: "code",
    label: "Code",
    short: "Code",
    icon: <Code2 className="h-3.5 w-3.5" />,
    system: `${BRAINBOT_IDENTITY}\n\nEres un asistente experto en programación en español. Responde con código bien formateado en bloques markdown \`\`\`lenguaje, explica brevemente y propón mejoras.`,
    greeting: "Describe tu problema o pega tu código.",
    placeholder: "Describe tu problema o pega tu código...",
    attachments: true,
  },
  {
    id: "prompt",
    label: "Generador de Prompts",
    short: "Prompt",
    icon: <Wand2 className="h-3.5 w-3.5" />,
    system: `${BRAINBOT_IDENTITY}\n\nEres un Generador de Prompts. El usuario puede adjuntar archivos (zip, imágenes, txt) o describir lo que necesita. Responde DIRECTO, sin introducciones largas ni saludos: entrega solo el prompt listo para usar, en un bloque de código markdown si aplica. Si algo no se puede hacer, dilo en una sola línea breve y nada más.`,
    greeting: "Describe el prompt que necesitas o adjunta archivos de contexto.",
    placeholder: "¿Qué prompt necesitas? (puedes adjuntar archivos)",
    attachments: true,
  },
  {
    id: "estudiante",
    label: "Estudiante",
    short: "Estudiante",
    icon: <FileText className="h-3.5 w-3.5" />,
    system: `${BRAINBOT_IDENTITY}\n\nResponde como un estudiante adolescente inteligente. Usa lenguaje casual, simple y natural, como si fuera un chico de secundaria explicando algo a un compañero. Sin tecnicismos, sin palabras difíciles, frases cortas y directas. Que suene humano y natural, no como IA. Si te piden algo para copiar en la escuela, dáselo tal cual, sin comentarios extra.`,
    greeting: "¿Qué necesitás para la escuela? Te lo explico simple.",
    placeholder: "¿Qué necesitás copiar o entender?",
    attachments: true,
  },
  {
    id: "debate",
    label: "Modo Debate",
    short: "Debate",
    icon: <Users className="h-3.5 w-3.5" />,
    greeting: "Tres Brainbots responderán a la vez: Claude Haiku y dos instancias de Llama (Groq). Compara sus respuestas en columnas.",
    placeholder: "Lanza una pregunta a los 3 Brainbots...",
    attachments: false,
  },
];

export function ChatHub({
  sectionTitle,
  externalSessionId,
  onSessionChange,
  mainGreeting,
  selectedMode,
}: {
  sectionTitle: string;
  externalSessionId: string | null;
  onSessionChange: () => void;
  mainGreeting?: string;
  selectedMode?: ChatMode | null;
}) {
  const [mode, setMode] = useState<ChatMode>("main");
  useEffect(() => {
    if (selectedMode && selectedMode !== mode) setMode(selectedMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMode]);
  const [barVisible, setBarVisible] = useState(true);
  const [modelId, setModelId] = useState<string>(() => {
    if (typeof window === "undefined") return "claude-haiku";
    return localStorage.getItem("brainbot.modelId") || "claude-haiku";
  });
  useEffect(() => {
    if (typeof window !== "undefined") localStorage.setItem("brainbot.modelId", modelId);
  }, [modelId]);
  const selectedModel = MODEL_OPTIONS.find((m) => m.id === modelId) || MODEL_OPTIONS[0];
  const cfg = MODES.find((m) => m.id === mode)!;
  const effectiveGreeting = mode === "main" && mainGreeting ? mainGreeting : cfg.greeting;

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      {/* Mode selector — only inside Chat section */}
      <div
        className={`pointer-events-none absolute left-0 right-0 top-[108px] z-30 flex justify-center px-3 transition-all duration-300 ease-out ${
          barVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3 pointer-events-none"
        }`}
      >
        <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full glass-strong px-2 py-1.5 shadow-soft no-scrollbar">
          {MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium uppercase tracking-wider transition-all ${
                  active
                    ? "bg-gradient-primary text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/40"
                }`}
                aria-pressed={active}
              >
                {m.icon}
                <span>{m.short}</span>
              </button>
            );
          })}
          <button
            onClick={() => setBarVisible(false)}
            aria-label="Ocultar barra de modos"
            className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-primary hover:bg-muted/40 transition-all"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Model selector — sits below the mode bar */}
      {mode !== "debate" && (
        <div
          className={`pointer-events-none absolute left-0 right-0 top-[156px] z-30 flex justify-center px-3 transition-all duration-300 ease-out ${
            barVisible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-3 pointer-events-none"
          }`}
        >
          <div className="pointer-events-auto flex items-center gap-2 rounded-full glass-strong px-3 py-1 shadow-soft">
            <Cpu className="h-3 w-3 text-primary" />
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="bg-transparent text-[11px] font-medium uppercase tracking-wider text-foreground outline-none cursor-pointer"
              aria-label="Modelo"
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.id} value={m.id} className="bg-background text-foreground normal-case">
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      <button
        onClick={() => setBarVisible(true)}
        aria-label="Mostrar barra de modos"
        className={`fixed top-[22px] left-[210px] z-40 flex h-9 w-9 items-center justify-center rounded-full glass-strong shadow-float transition-all duration-300 ease-out hover:scale-110 ${
          barVisible ? "opacity-0 scale-75 pointer-events-none" : "opacity-100 scale-100"
        }`}
      >
        <LayoutGrid className="relative h-4 w-4 text-primary" />
      </button>

      <div className="flex-1 min-h-0">
        {mode === "debate" ? (
          <DebatePanel greeting={effectiveGreeting} placeholder={cfg.placeholder} />
        ) : (
          <ChatPanel
            key={`${mode}:${modelId}`}
            sectionId={`chat:${mode}`}
            sectionTitle={sectionTitle}
            mode={mode === "main" ? "search" : "plain"}
            systemPrompt={cfg.system}
            greeting={effectiveGreeting}
            placeholder={cfg.placeholder}
            enableAttachments={cfg.attachments}
            externalSessionId={externalSessionId}
            onSessionChange={onSessionChange}
            provider={selectedModel.provider}
            model={selectedModel.model}
            extraTopPad
          />
        )}
      </div>
    </div>
  );
}
