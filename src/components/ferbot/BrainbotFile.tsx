import { Download } from "lucide-react";
import { useMemo, memo } from "react";

export type BrainbotFile = { name: string; type: string; content: string };

// Parse fenced brainbot-file blocks: ```brainbot-file name="x.txt" type="text/plain" ... ```
const FENCE_RE = /```brainbot-file\s+([^\n]+)\n([\s\S]*?)```/g;

export function parseBrainbotFiles(text: string): { stripped: string; files: BrainbotFile[] } {
  const files: BrainbotFile[] = [];
  const stripped = text.replace(FENCE_RE, (_m, attrs: string, body: string) => {
    const nameMatch = /name\s*=\s*"([^"]+)"/.exec(attrs);
    const typeMatch = /type\s*=\s*"([^"]+)"/.exec(attrs);
    const name = nameMatch?.[1] || `archivo-${files.length + 1}.txt`;
    const type = typeMatch?.[1] || "text/plain";
    files.push({ name, type, content: body.replace(/\n$/, "") });
    return ""; // Remove the block from the rendered text
  });
  return { stripped: stripped.trim() ? stripped : stripped, files };
}

async function buildPdfBlob(text: string): Promise<Blob> {
  // Minimal one-page PDF generator (no external deps). Wraps lines naively.
  const lines = text.split("\n").flatMap((l) => {
    const out: string[] = [];
    const max = 90;
    let cur = l;
    while (cur.length > max) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
    out.push(cur);
    return out;
  });
  const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  let stream = "BT /F1 11 Tf 50 780 Td 14 TL\n";
  for (const ln of lines) stream += `(${escape(ln)}) Tj T*\n`;
  stream += "ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) pdf += `${String(o).padStart(10, "0")} 00000 n \n`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

async function downloadFile(file: BrainbotFile) {
  let blob: Blob;
  let filename = file.name;
  if (file.type === "application/pdf-text" || file.type === "application/pdf") {
    blob = await buildPdfBlob(file.content);
    if (!/\.pdf$/i.test(filename)) filename += ".pdf";
  } else {
    blob = new Blob([file.content], { type: file.type || "text/plain" });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const BrainbotFileButtons = memo(function BrainbotFileButtons({ files }: { files: BrainbotFile[] }) {
  const items = useMemo(() => files, [files]);
  if (!items.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {items.map((f, i) => (
        <button
          key={i}
          onClick={() => downloadFile(f)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 border border-primary/40 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/25 transition-colors shadow-glow"
        >
          <Download className="h-3.5 w-3.5" />
          Descargar {f.name}
        </button>
      ))}
    </div>
  );
});
