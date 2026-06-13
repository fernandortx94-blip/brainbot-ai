import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Volume2, Copy, Check } from "lucide-react";
import { memo, useMemo, useState } from "react";
import type { ChatMessage } from "@/lib/ferbot-storage";
import { speak } from "@/lib/voice";
import { BrainbotFileButtons, parseBrainbotFiles } from "@/components/ferbot/BrainbotFile";

function CodeBlock({ children, className }: { children: any; className?: string }) {
  const [copied, setCopied] = useState(false);
  const text = String(children).replace(/\n$/, "");
  const isBlock = className?.includes("language-");
  if (!isBlock) {
    return <code className="rounded bg-secondary px-1 py-0.5 text-[0.85em]">{children}</code>;
  }
  return (
    <div className="relative my-2 overflow-hidden rounded-xl bg-[#0f0f12] text-[13px]">
      <button
        onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs text-white/80 hover:bg-white/20"
      >
        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        {copied ? "Copiado" : "Copiar"}
      </button>
      <pre className="overflow-x-auto p-4 pt-9 text-white"><code>{text}</code></pre>
    </div>
  );
}

const MarkdownComponents = {
  code: CodeBlock as any,
  a: (props: any) => <a {...props} target="_blank" rel="noreferrer" className="text-primary underline" />,
};

export const MessageBubble = memo(function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";
  const { stripped, files } = useMemo(
    () => (isUser ? { stripped: msg.content, files: [] } : parseBrainbotFiles(msg.content || "")),
    [msg.content, isUser],
  );

  return (
    <div className={`flex w-full ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-xl px-3 py-2 text-[13px] leading-snug backdrop-blur-sm ${
          isUser
            ? "bg-bubble-user text-bubble-user-foreground border border-primary/30 shadow-glow"
            : "bg-bubble-ai text-bubble-ai-foreground border border-border/50"
        }`}
      >
        {msg.attachment?.type === "image" && (
          <img src={msg.attachment.dataUrl} alt="" loading="lazy" decoding="async" className="mb-2 max-h-64 rounded-xl" />
        )}
        {msg.images && msg.images.length > 0 && (
          <div className="mb-3 grid grid-cols-3 gap-2">
            {msg.images.map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noreferrer">
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-24 w-full rounded-lg object-cover"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                />
              </a>
            ))}
          </div>
        )}
        <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-headings:my-1 prose-strong:text-current text-[13px] leading-snug">
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={MarkdownComponents}>
            {stripped}
          </ReactMarkdown>
        </div>
        {!isUser && files.length > 0 && <BrainbotFileButtons files={files} />}
        {!isUser && stripped && (
          <button
            onClick={() => speak(stripped)}
            className="mt-2 inline-flex items-center gap-1 rounded-full bg-card/60 px-2 py-1 text-xs text-muted-foreground hover:bg-card"
          >
            <Volume2 className="h-3 w-3" /> Leer
          </button>
        )}
      </div>
    </div>
  );
});
