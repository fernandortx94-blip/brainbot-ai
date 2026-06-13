import { useEffect, useRef, useState } from "react";
import { Plus, Send, Camera, ImageIcon, FileText, X } from "lucide-react";

export type ChatInputAttachment = { type: "image"; dataUrl: string; name?: string };

export function ChatInput({
  placeholder,
  disabled,
  onSend,
  enableAttachments = true,
}: {
  placeholder?: string;
  disabled?: boolean;
  onSend: (text: string, attachment?: ChatInputAttachment) => void;
  enableAttachments?: boolean;
}) {
  const [text, setText] = useState("");
  const [att, setAtt] = useState<ChatInputAttachment | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = Math.min(Math.max(ta.scrollHeight, 52), 160) + "px";
  }, [text]);

  const handleFile = (file: File | undefined, asImage: boolean) => {
    if (!file) return;
    if (asImage) {
      const r = new FileReader();
      r.onload = () => setAtt({ type: "image", dataUrl: r.result as string, name: file.name });
      r.readAsDataURL(file);
    } else {
      // For docs read as text and prepend to message
      const r = new FileReader();
      r.onload = () => setText((t) => (t ? t + "\n\n" : "") + `[Archivo: ${file.name}]\n` + (r.result as string).slice(0, 5000));
      r.readAsText(file);
    }
    setMenuOpen(false);
  };

  const submit = () => {
    const t = text.trim();
    if (!t && !att) return;
    if (disabled) return;
    onSend(t, att ?? undefined);
    setText("");
    setAtt(null);
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 px-3 pb-4">
      <div className="pointer-events-auto mx-auto max-w-3xl">
        {att && (
          <div className="mb-2 ml-3 inline-flex items-center gap-2 rounded-2xl glass-strong px-3 py-1.5 shadow-soft">
            <img src={att.dataUrl} alt="" loading="lazy" decoding="async" className="h-8 w-8 rounded object-cover" />
            <span className="text-xs text-muted-foreground">{att.name ?? "imagen"}</span>
            <button onClick={() => setAtt(null)} className="ml-1 rounded-full p-1 hover:bg-secondary">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="relative">
          {menuOpen && (
            <div className="absolute bottom-[calc(100%+8px)] left-2 z-10 w-56 overflow-hidden rounded-2xl glass-strong shadow-float">
              <button className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-secondary" onClick={() => cameraRef.current?.click()}>
                <Camera className="h-4 w-4" /> Tomar foto
              </button>
              <button className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-secondary" onClick={() => fileRef.current?.click()}>
                <ImageIcon className="h-4 w-4" /> Subir imagen
              </button>
              <button className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-secondary" onClick={() => docRef.current?.click()}>
                <FileText className="h-4 w-4" /> Subir archivo
              </button>
            </div>
          )}
          <div
            className="flex items-end gap-2 rounded-[24px] glass-strong p-2.5 shadow-input border-glow"
            style={{ minHeight: 68 }}
          >
            {enableAttachments && (
              <button
                aria-label="Adjuntar"
                onClick={() => setMenuOpen((v) => !v)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-secondary"
              >
                <Plus className="h-5 w-5 text-muted-foreground" />
              </button>
            )}
            <textarea
              ref={taRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={2}
              placeholder={placeholder ?? "Escribe un mensaje..."}
              className="flex-1 resize-none bg-transparent px-1 py-2.5 text-[15px] outline-none placeholder:text-muted-foreground"
              style={{ maxHeight: 160, minHeight: 52 }}
            />
            <button
              aria-label="Enviar"
              disabled={disabled || (!text.trim() && !att)}
              onClick={submit}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow disabled:opacity-40 transition-all hover:scale-105"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleFile(e.target.files?.[0], true)} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => handleFile(e.target.files?.[0], true)} />
          <input ref={docRef} type="file" accept=".txt,.md,.csv,.json,.log" hidden onChange={(e) => handleFile(e.target.files?.[0], false)} />
        </div>
      </div>
    </div>
  );
}
