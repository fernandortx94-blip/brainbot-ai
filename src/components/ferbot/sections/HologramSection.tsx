import { useRef, useState } from "react";
import {
  Calculator, Eye, EyeOff, Clock, FlaskConical, Triangle, BarChart2,
  ArrowLeftRight, Copy,
} from "lucide-react";
import { toast } from "sonner";

// ── Click sound (Web Audio) ─────────────────────────────────────────────────
function useClickSound() {
  const ctxRef = useRef<AudioContext | null>(null);
  return () => {
    try {
      if (!ctxRef.current) {
        const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
        if (!AC) return;
        ctxRef.current = new AC();
      }
      const ctx = ctxRef.current!;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 800;
      gain.gain.value = 0.05;
      osc.connect(gain).connect(ctx.destination);
      const t = ctx.currentTime;
      osc.start(t);
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      osc.stop(t + 0.09);
    } catch {}
  };
}

// ── Unit converter ──────────────────────────────────────────────────────────
type ConvCat = "longitud" | "peso" | "temperatura" | "velocidad" | "area";
const CONV_UNITS: Record<ConvCat, { code: string; label: string }[]> = {
  longitud: [
    { code: "km", label: "km" }, { code: "m", label: "m" }, { code: "cm", label: "cm" },
    { code: "mm", label: "mm" }, { code: "mi", label: "mi" }, { code: "ft", label: "ft" }, { code: "in", label: "in" },
  ],
  peso: [
    { code: "kg", label: "kg" }, { code: "g", label: "g" }, { code: "mg", label: "mg" },
    { code: "lb", label: "lb" }, { code: "oz", label: "oz" },
  ],
  temperatura: [
    { code: "C", label: "°C" }, { code: "F", label: "°F" }, { code: "K", label: "K" },
  ],
  velocidad: [
    { code: "kmh", label: "km/h" }, { code: "ms", label: "m/s" },
    { code: "mph", label: "mph" }, { code: "kn", label: "nudos" },
  ],
  area: [
    { code: "m2", label: "m²" }, { code: "cm2", label: "cm²" }, { code: "km2", label: "km²" },
    { code: "ft2", label: "ft²" }, { code: "ac", label: "acres" },
  ],
};
// to base
const TO_BASE: Record<string, number> = {
  // longitud (base: m)
  km: 1000, m: 1, cm: 0.01, mm: 0.001, mi: 1609.344, ft: 0.3048, in: 0.0254,
  // peso (base: g)
  kg: 1000, g: 1, mg: 0.001, lb: 453.59237, oz: 28.349523125,
  // velocidad (base: m/s)
  kmh: 1 / 3.6, ms: 1, mph: 0.44704, kn: 0.514444,
  // area (base: m²)
  m2: 1, cm2: 0.0001, km2: 1_000_000, ft2: 0.09290304, ac: 4046.8564224,
};
function convert(cat: ConvCat, from: string, to: string, value: number): { v: number; formula: string } {
  if (cat === "temperatura") {
    let c = value;
    if (from === "F") c = (value - 32) * 5 / 9;
    else if (from === "K") c = value - 273.15;
    let v = c;
    let formula = "";
    if (to === "C") { v = c; formula = from === "C" ? "" : from === "F" ? "°C = (°F − 32) × 5/9" : "°C = K − 273.15"; }
    else if (to === "F") { v = c * 9 / 5 + 32; formula = from === "F" ? "" : from === "C" ? "°F = °C × 9/5 + 32" : "°F = (K − 273.15) × 9/5 + 32"; }
    else { v = c + 273.15; formula = from === "K" ? "" : from === "C" ? "K = °C + 273.15" : "K = (°F − 32) × 5/9 + 273.15"; }
    return { v, formula };
  }
  const base = value * TO_BASE[from];
  const v = base / TO_BASE[to];
  return { v, formula: `1 ${from} = ${(TO_BASE[from] / TO_BASE[to]).toPrecision(6)} ${to}` };
}

// ── Utilidades ──────────────────────────────────────────────────────────────
function gcd(a: number, b: number): number { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; }
function lcm(a: number, b: number): number { return Math.abs(a * b) / gcd(a, b); }
function fact(n: number): number { if (n < 0 || !Number.isInteger(n)) return NaN; let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
function isPrime(n: number): boolean { if (n < 2 || !Number.isInteger(n)) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }
function nCr(n: number, r: number) { return fact(n) / (fact(r) * fact(n - r)); }
function nPr(n: number, r: number) { return fact(n) / fact(n - r); }
function fmt(n: number): string { if (!isFinite(n)) return String(n); return parseFloat(n.toPrecision(12)).toString(); }

type Line = { text: string; color: string; size?: string; border?: boolean };
type CalcResult = { lines: Line[]; answer: string };

// ── PLANTEAMIENTOS VISUALES ──────────────────────────────────────────────────
function planSuma(a: number, b: number): CalcResult {
  const r = a + b;
  const sa = String(Math.abs(Math.trunc(a)));
  const sb = String(Math.abs(Math.trunc(b)));
  const sr = String(Math.abs(Math.trunc(r)));
  const w = Math.max(sa.length, sb.length, sr.length);
  const lines: Line[] = [
    { text: sa.padStart(w + 2), color: "text-red-400", size: "text-4xl" },
    { text: ("+ " + sb).padStart(w + 2), color: "text-sky-400", size: "text-4xl" },
    { text: "─".repeat(w + 2), color: "text-zinc-500", border: true, size: "text-2xl" },
    { text: sr.padStart(w + 2), color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

function planResta(a: number, b: number): CalcResult {
  const r = a - b;
  const sa = String(Math.abs(Math.trunc(a)));
  const sb = String(Math.abs(Math.trunc(b)));
  const sr = String(Math.abs(Math.trunc(r)));
  const w = Math.max(sa.length, sb.length, sr.length);
  const lines: Line[] = [
    { text: sa.padStart(w + 2), color: "text-red-400", size: "text-4xl" },
    { text: ("- " + sb).padStart(w + 2), color: "text-sky-400", size: "text-4xl" },
    { text: "─".repeat(w + 2), color: "text-zinc-500", border: true, size: "text-2xl" },
    { text: (r < 0 ? "-" : "") + sr.padStart(w + 2), color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

function planMulti(a: number, b: number): CalcResult {
  const r = a * b;
  const ia = Math.trunc(a), ib = Math.trunc(b);
  const sa = String(Math.abs(ia));
  const sb = String(Math.abs(ib));
  const w = Math.max(sa.length, sb.length, String(Math.abs(r)).length);
  const lines: Line[] = [
    { text: sa.padStart(w + 2), color: "text-red-400", size: "text-4xl" },
    { text: ("× " + sb).padStart(w + 2), color: "text-sky-400", size: "text-4xl" },
    { text: "─".repeat(w + 2), color: "text-zinc-500", size: "text-2xl" },
  ];
  // pasos parciales
  const digits = sb.split("").reverse();
  const partials: number[] = [];
  digits.forEach((d, i) => {
    const p = ia * parseInt(d) * Math.pow(10, i);
    partials.push(p);
    if (digits.length > 1) {
      lines.push({ text: String(Math.abs(Math.trunc(p))).padStart(w + 2), color: "text-emerald-400", size: "text-3xl" });
    }
  });
  if (partials.length > 1) {
    lines.push({ text: "─".repeat(w + 2), color: "text-zinc-500", size: "text-2xl" });
  }
  lines.push({ text: String(Math.abs(Math.trunc(r))).padStart(w + 2), color: "text-yellow-300", size: "text-4xl" });
  return { lines, answer: fmt(r) };
}

function planDiv(a: number, b: number): CalcResult {
  if (b === 0) return { lines: [{ text: "División por cero", color: "text-red-500" }], answer: "Error" };
  const r = a / b;
  const q = Math.trunc(r);
  const rem = Math.abs(a) % Math.abs(b);
  const lines: Line[] = [
    { text: `${Math.abs(Math.trunc(a))} ÷ ${Math.abs(Math.trunc(b))}`, color: "text-zinc-300", size: "text-2xl" },
    { text: "─".repeat(12), color: "text-zinc-500", size: "text-2xl" },
    { text: `Cociente: ${Math.abs(q)}`, color: "text-emerald-400", size: "text-3xl" },
    { text: `Resto: ${rem}`, color: "text-sky-400", size: "text-2xl" },
    { text: "─".repeat(12), color: "text-zinc-500", size: "text-2xl" },
    { text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

function planPotencia(a: number, b: number): CalcResult {
  const r = Math.pow(a, b);
  const lines: Line[] = [
    { text: `${a}`, color: "text-red-400", size: "text-4xl" },
    { text: `elevado a`, color: "text-zinc-400", size: "text-lg" },
    { text: `${b}`, color: "text-sky-400", size: "text-4xl" },
    { text: "─".repeat(8), color: "text-zinc-500", size: "text-2xl" },
  ];
  // pasos: a * a * a ...
  if (Number.isInteger(b) && b > 1 && b <= 10) {
    let acc = a;
    for (let i = 2; i <= b; i++) {
      lines.push({ text: `${acc} × ${a} = ${acc * a}`, color: "text-emerald-400", size: "text-xl" });
      acc *= a;
    }
    lines.push({ text: "─".repeat(8), color: "text-zinc-500", size: "text-2xl" });
  }
  lines.push({ text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" });
  return { lines, answer: fmt(r) };
}

function planRaiz(a: number): CalcResult {
  const r = Math.sqrt(a);
  const lines: Line[] = [
    { text: `√ ${a}`, color: "text-red-400", size: "text-4xl" },
    { text: "─".repeat(8), color: "text-zinc-500", size: "text-2xl" },
    { text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

function planTrig(fn: string, a: number): CalcResult {
  const rad = a * Math.PI / 180;
  let r = 0;
  if (fn === "sin") r = Math.sin(rad);
  else if (fn === "cos") r = Math.cos(rad);
  else if (fn === "tan") r = Math.tan(rad);
  const lines: Line[] = [
    { text: `${fn}(${a}°)`, color: "text-red-400", size: "text-3xl" },
    { text: `= ${fn}(${fmt(rad)} rad)`, color: "text-sky-400", size: "text-xl" },
    { text: "─".repeat(10), color: "text-zinc-500", size: "text-2xl" },
    { text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

function planLog(fn: string, a: number): CalcResult {
  let r = 0;
  if (fn === "log") r = Math.log10(a);
  else if (fn === "ln") r = Math.log(a);
  else if (fn === "log2") r = Math.log2(a);
  const lines: Line[] = [
    { text: `${fn}(${a})`, color: "text-red-400", size: "text-3xl" },
    { text: "─".repeat(10), color: "text-zinc-500", size: "text-2xl" },
    { text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" },
  ];
  return { lines, answer: fmt(r) };
}

// Geometría
function planGeo(shape: string, vals: number[]): CalcResult {
  const lines: Line[] = [];
  let answer = "";
  if (shape === "circulo_area") {
    const [r] = vals;
    const res = Math.PI * r * r;
    lines.push({ text: "Área del Círculo", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `A = π × r²`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `A = π × ${r}²`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "circulo_per") {
    const [r] = vals;
    const res = 2 * Math.PI * r;
    lines.push({ text: "Perímetro del Círculo", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `P = 2 × π × r`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `P = 2 × π × ${r}`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "triangulo_area") {
    const [b, h] = vals;
    const res = (b * h) / 2;
    lines.push({ text: "Área del Triángulo", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `A = (b × h) / 2`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `A = (${b} × ${h}) / 2`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "rect_area") {
    const [b, h] = vals;
    const res = b * h;
    lines.push({ text: "Área del Rectángulo", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `A = b × h = ${b} × ${h}`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "esfera_vol") {
    const [r] = vals;
    const res = (4 / 3) * Math.PI * r * r * r;
    lines.push({ text: "Volumen de la Esfera", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `V = (4/3) × π × r³`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `V = (4/3) × π × ${r}³`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "cilindro_vol") {
    const [r, h] = vals;
    const res = Math.PI * r * r * h;
    lines.push({ text: "Volumen del Cilindro", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `V = π × r² × h`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `V = π × ${r}² × ${h}`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  } else if (shape === "pitagoras") {
    const [a, b] = vals;
    const res = Math.sqrt(a * a + b * b);
    lines.push({ text: "Teorema de Pitágoras", color: "text-zinc-300", size: "text-xl" });
    lines.push({ text: `c² = a² + b²`, color: "text-sky-400", size: "text-2xl" });
    lines.push({ text: `c² = ${a}² + ${b}²`, color: "text-emerald-400", size: "text-2xl" });
    lines.push({ text: `c² = ${a*a} + ${b*b} = ${a*a+b*b}`, color: "text-emerald-400", size: "text-xl" });
    lines.push({ text: `c = √${a*a+b*b}`, color: "text-emerald-400", size: "text-xl" });
    lines.push({ text: `= ${fmt(res)}`, color: "text-yellow-300", size: "text-4xl" });
    answer = fmt(res);
  }
  return { lines, answer };
}

// Estadística
function planStats(nums: number[]): CalcResult {
  const n = nums.length;
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sorted = [...nums].sort((a, b) => a - b);
  const median = n % 2 === 0 ? (sorted[n/2-1] + sorted[n/2])/2 : sorted[Math.floor(n/2)];
  const variance = nums.reduce((a, b) => a + (b - mean)**2, 0) / n;
  const std = Math.sqrt(variance);
  const freq: Record<number, number> = {};
  nums.forEach(v => { freq[v] = (freq[v]||0)+1; });
  const maxF = Math.max(...Object.values(freq));
  const mode = Object.keys(freq).filter(k => freq[+k] === maxF).join(", ");
  const lines: Line[] = [
    { text: `n = ${n}`, color: "text-zinc-300", size: "text-xl" },
    { text: `Suma = ${fmt(sum)}`, color: "text-sky-400", size: "text-2xl" },
    { text: `Media = ${fmt(mean)}`, color: "text-emerald-400", size: "text-2xl" },
    { text: `Mediana = ${median}`, color: "text-emerald-400", size: "text-2xl" },
    { text: `Moda = ${mode}`, color: "text-emerald-400", size: "text-2xl" },
    { text: `Varianza = ${fmt(variance)}`, color: "text-sky-400", size: "text-xl" },
    { text: `Desv. estándar = ${fmt(std)}`, color: "text-sky-400", size: "text-xl" },
    { text: `Mín = ${sorted[0]}, Máx = ${sorted[n-1]}`, color: "text-zinc-300", size: "text-xl" },
    { text: `Rango = ${sorted[n-1] - sorted[0]}`, color: "text-yellow-300", size: "text-2xl" },
  ];
  return { lines, answer: `Media: ${fmt(mean)}` };
}

// ── Tipos de tabs ────────────────────────────────────────────────────────────
type Tab = "basica" | "cientifica" | "geometria" | "estadistica" | "convertir";

const BTNS_BASIC = [
  ["7","8","9","÷","C"],
  ["4","5","6","×","⌫"],
  ["1","2","3","-","="],
  ["0",".","%","+","="],
];

const BTNS_SCI = [
  ["sin","cos","tan","log","ln"],
  ["√","x²","x³","!","π"],
  ["7","8","9","÷","C"],
  ["4","5","6","×","⌫"],
  ["1","2","3","-","="],
  ["0",".","%","+","="],
];

// Evalúa una expresión encadenada respetando precedencia × ÷ antes de + -
function evalExpr(tokens: string[]): number {
  // Convierte símbolos a JS y aplica precedencia
  // tokens = ["11","×","25","+","30","÷","40","+","100","-","20"]
  const nums: number[] = [];
  const ops: string[] = [];
  const applyOp = (op: string, b: number, a: number) => {
    if (op === "+") return a + b;
    if (op === "-") return a - b;
    if (op === "×") return a * b;
    if (op === "÷") return b === 0 ? NaN : a / b;
    return NaN;
  };
  const precedence = (o: string) => (o === "×" || o === "÷") ? 2 : 1;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (i % 2 === 0) {
      nums.push(parseFloat(t));
    } else {
      while (ops.length && precedence(ops[ops.length - 1]) >= precedence(t)) {
        const op = ops.pop()!;
        const b = nums.pop()!;
        const a = nums.pop()!;
        nums.push(applyOp(op, b, a));
      }
      ops.push(t);
    }
  }
  while (ops.length) {
    const op = ops.pop()!;
    const b = nums.pop()!;
    const a = nums.pop()!;
    nums.push(applyOp(op, b, a));
  }
  return nums[0] ?? NaN;
}

export function HologramSection() {
  const [tab, setTab] = useState<Tab>("basica");
  // expr acumula tokens: números y operadores alternados
  // tokens[0]=num, tokens[1]=op, tokens[2]=num, ...
  const [tokens, setTokens] = useState<string[]>([""]);
  const [result, setResult] = useState<CalcResult | null>(null);
  const [showPlan, setShowPlan] = useState(true);
  const [history, setHistory] = useState<{ expr: string; ans: string }[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Científica: input directo
  const [sciInput, setSciInput] = useState("");

  // Geometría
  const [geoShape, setGeoShape] = useState("circulo_area");
  const [geoVals, setGeoVals] = useState(["", ""]);

  // Estadística
  const [statInput, setStatInput] = useState("");

  // Extra (MCD, MCM, etc)
  const [extraA, setExtraA] = useState("");
  const [extraB, setExtraB] = useState("");
  const [extraResult, setExtraResult] = useState("");

  // Conversor
  const [convCat, setConvCat] = useState<ConvCat>("longitud");
  const [convFrom, setConvFrom] = useState("m");
  const [convTo, setConvTo] = useState("km");
  const [convInput, setConvInput] = useState("");
  const convResult = (() => {
    const n = parseFloat(convInput);
    if (isNaN(n)) return null;
    return convert(convCat, convFrom, convTo, n);
  })();

  const clickSound = useClickSound();
  const playClick = clickSound;

  const press = (v: string) => {
    if (v === "C") { setTokens([""]); setResult(null); return; }

    if (v === "⌫") {
      setTokens(prev => {
        const t = [...prev];
        const last = t[t.length - 1];
        if (last.length > 0) {
          t[t.length - 1] = last.slice(0, -1);
        } else if (t.length > 1) {
          // remove empty num token and the operator before it
          t.splice(t.length - 2, 2);
        }
        return t;
      });
      return;
    }

    if (["+", "-", "×", "÷"].includes(v)) {
      setTokens(prev => {
        const t = [...prev];
        const last = t[t.length - 1];
        // If last token is an operator, replace it
        if (t.length % 2 === 0) { t[t.length - 1] = v; return t; }
        // Don't add operator if current number is empty
        if (last === "" && t.length === 1) return t;
        // If current number ends with ".", clean it
        if (last.endsWith(".")) t[t.length - 1] = last.slice(0, -1) || "0";
        return [...t, v, ""];
      });
      return;
    }

    if (v === "=") {
      setTokens(prev => {
        const t = [...prev];
        // Need at least 3 tokens (num op num)
        if (t.length < 3) return prev;
        // Fill empty last number with 0
        if (t[t.length - 1] === "") t[t.length - 1] = "0";
        const answer = evalExpr(t);
        if (isNaN(answer)) {
          setResult({ lines: [{ text: "Error", color: "text-red-500", size: "text-4xl" }], answer: "Error" });
          return prev;
        }
        // Build last two operands for the visual planteamiento of the last step
        const numTokens = t.filter((_, i) => i % 2 === 0).map(parseFloat);
        const opTokens  = t.filter((_, i) => i % 2 === 1);
        const lastOp  = opTokens[opTokens.length - 1];
        const lastB   = numTokens[numTokens.length - 1];
        // partial result before last op
        const partialTokens = t.slice(0, -2);
        const partialResult = partialTokens.length >= 3 ? evalExpr(partialTokens) : numTokens[numTokens.length - 2];
        let res: CalcResult;
        if (lastOp === "+") res = planSuma(partialResult, lastB);
        else if (lastOp === "-") res = planResta(partialResult, lastB);
        else if (lastOp === "×") res = planMulti(partialResult, lastB);
        else res = planDiv(partialResult, lastB);
        // Override answer with full expression result
        res = { ...res, answer: fmt(answer) };
        res.lines = [
          { text: t.join(" "), color: "text-zinc-400", size: "text-lg" },
          { text: "─".repeat(14), color: "text-zinc-600", size: "text-xl" },
          ...res.lines,
          { text: `= ${fmt(answer)}`, color: "text-yellow-300", size: "text-4xl" },
        ];
        setResult(res);
        setHistory(h => [{ expr: t.join(" "), ans: fmt(answer) }, ...h.slice(0, 49)]);
        return [fmt(answer)];
      });
      return;
    }

    // % key — apply percentage to current number
    if (v === "%") {
      setTokens(prev => {
        const t = [...prev];
        const idx = t.length - 1;
        const n = parseFloat(t[idx]);
        if (!isNaN(n)) t[idx] = fmt(n / 100);
        return t;
      });
      return;
    }

    // Digit or decimal point
    setTokens(prev => {
      const t = [...prev];
      const last = t[t.length - 1];
      // Prevent multiple dots
      if (v === "." && last.includes(".")) return t;
      // If result was just computed (single token, no ops), start fresh
      t[t.length - 1] = last + v;
      return t;
    });
  };

  const pressSci = (v: string) => {
    if (v === "C") { setSciInput(""); setResult(null); return; }
    if (v === "⌫") { setSciInput(p => p.slice(0,-1)); return; }
    if (v === "=") {
      const n = parseFloat(sciInput);
      let res: CalcResult | null = null;
      if (!isNaN(n)) {
        if (lastSciOp === "sin") res = planTrig("sin", n);
        else if (lastSciOp === "cos") res = planTrig("cos", n);
        else if (lastSciOp === "tan") res = planTrig("tan", n);
        else if (lastSciOp === "log") res = planLog("log", n);
        else if (lastSciOp === "ln") res = planLog("ln", n);
        else if (lastSciOp === "√") res = planRaiz(n);
        else if (lastSciOp === "x²") res = planPotencia(n, 2);
        else if (lastSciOp === "x³") res = planPotencia(n, 3);
        else if (lastSciOp === "!") {
          const r = fact(n);
          res = { lines: [{ text: `${n}!`, color: "text-red-400", size: "text-4xl" }, { text: `= ${fmt(r)}`, color: "text-yellow-300", size: "text-4xl" }], answer: fmt(r) };
        }
      }
      if (res) { setResult(res); setHistory(h => [{ expr: `${lastSciOp}(${sciInput})`, ans: res!.answer }, ...h.slice(0,49)]); }
      return;
    }
    if (["sin","cos","tan","log","ln","√","x²","x³","!"].includes(v)) { setLastSciOp(v); setSciInput(""); return; }
    if (v === "π") { setSciInput(String(Math.PI)); return; }
    setSciInput(p => p + v);
  };

  const [lastSciOp, setLastSciOp] = useState("sin");

  const doGeo = () => {
    const vals = geoVals.map(Number);
    const res = planGeo(geoShape, vals);
    setResult(res);
    setHistory(h => [{ expr: geoShape, ans: res.answer }, ...h.slice(0,49)]);
  };

  const doStats = () => {
    const nums = statInput.split(/[,\s]+/).map(Number).filter(n => !isNaN(n));
    if (!nums.length) return;
    const res = planStats(nums);
    setResult(res);
  };

  const btnC = (v: string) => {
    const base = "backdrop-blur-md transition-all active:scale-90";
    if (v === "=") return `${base} text-primary-foreground font-bold shadow-glow`;
    if (["+","-","×","÷"].includes(v)) return `${base} bg-primary/15 text-primary border border-primary/40 hover:bg-primary/25 hover:shadow-glow font-bold`;
    if (v === "C") return `${base} bg-red-500/15 text-red-400 border border-red-500/40 hover:bg-red-500/25 font-bold`;
    if (v === "⌫") return `${base} bg-orange-500/15 text-orange-400 border border-orange-500/40 hover:bg-orange-500/25 font-bold`;
    if (["sin","cos","tan","log","ln","√","x²","x³","!","π"].includes(v)) return `${base} bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-semibold`;
    return `${base} bg-white/5 text-white border border-white/10 hover:bg-white/10`;
  };

  const renderBtns = (grid: string[][], pressFn: (v:string)=>void) => (
    <div className="grid gap-2">
      {grid.map((row, ri) => (
        <div key={ri} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${row.length}, 1fr)` }}>
          {row.map((v, ci) => (
            <button
              key={ci}
              onClick={() => { playClick(); pressFn(v); }}
              style={v === "=" ? { background: "var(--gradient-primary)" } : undefined}
              className={`rounded-xl py-4 text-base font-semibold ${btnC(v)}`}
            >
              {v}
            </button>
          ))}
        </div>
      ))}
    </div>
  );

  const GEO_SHAPES = [
    { id: "circulo_area", label: "Área círculo", inputs: ["Radio"] },
    { id: "circulo_per", label: "Perímetro círculo", inputs: ["Radio"] },
    { id: "triangulo_area", label: "Área triángulo", inputs: ["Base","Altura"] },
    { id: "rect_area", label: "Área rectángulo", inputs: ["Base","Altura"] },
    { id: "esfera_vol", label: "Volumen esfera", inputs: ["Radio"] },
    { id: "cilindro_vol", label: "Volumen cilindro", inputs: ["Radio","Altura"] },
    { id: "pitagoras", label: "Pitágoras", inputs: ["Cateto a","Cateto b"] },
  ];

  const currentGeo = GEO_SHAPES.find(s => s.id === geoShape)!;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto px-3 pb-6 pt-24 no-scrollbar"
      style={{ WebkitOverflowScrolling: "touch" }}>
      <div className="mx-auto w-full max-w-md flex flex-col gap-3">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Calculadora</h2>
          </div>
          <div className="flex gap-2">
            {result && (
              <button onClick={() => setShowPlan(s => !s)}
                className="flex items-center gap-1 rounded-full border border-border/40 bg-card/60 px-3 py-1.5 text-xs text-muted-foreground">
                {showPlan ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {showPlan ? "Ocultar" : "Ver"} planteamiento
              </button>
            )}
            <button onClick={() => setShowHistory(s => !s)}
              className="flex items-center gap-1 rounded-full border border-border/40 bg-card/60 px-2 py-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Historial */}
        {showHistory && (
          <div className="rounded-2xl border border-border/40 bg-black/60 p-3 max-h-48 overflow-y-auto no-scrollbar space-y-1.5">
            {history.length === 0 ? <p className="text-center text-xs text-zinc-500">Sin operaciones</p> :
              <>
                {history.slice(0, 20).map((h, i) => (
                  <button
                    key={i}
                    onClick={() => { setTokens([h.ans]); setResult(null); }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900/60 p-2 text-left hover:border-primary/40 hover:bg-zinc-900 transition-all"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="text-xs text-zinc-400 truncate">{h.expr}</span>
                      <span className="text-xs text-yellow-300 font-bold shrink-0">{h.ans}</span>
                    </div>
                  </button>
                ))}
                <button
                  onClick={() => setHistory([])}
                  className="w-full rounded-lg border border-red-500/30 bg-red-500/10 py-1.5 text-xs text-red-400 hover:bg-red-500/20"
                >
                  Limpiar
                </button>
              </>}
          </div>
        )}

        {/* Tabs */}
        <div className="grid grid-cols-5 gap-1 rounded-xl bg-zinc-900/80 p-1 backdrop-blur-md border border-white/5">
          {([
            { id: "basica", label: "Básica", Icon: Calculator },
            { id: "cientifica", label: "Ciencia", Icon: FlaskConical },
            { id: "geometria", label: "Geom.", Icon: Triangle },
            { id: "estadistica", label: "Estad.", Icon: BarChart2 },
            { id: "convertir", label: "Conv.", Icon: ArrowLeftRight },
          ] as { id: Tab; label: string; Icon: typeof Calculator }[]).map(({ id, label, Icon }) => (
            <button key={id} onClick={() => { setTab(id); setResult(null); if (id === "basica") setTokens([""]); }}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-medium transition-all ${
                tab === id ? "bg-primary text-primary-foreground shadow-glow" : "text-zinc-500 hover:text-zinc-300"
              }`}>
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Display LCD */}
        {(tab === "basica" || tab === "cientifica") && (
          <div
            className="rounded-2xl border-2 border-primary/40 bg-black p-4 min-h-[80px] flex flex-col items-end justify-end gap-1 animate-pulse-glow"
            style={{ boxShadow: "0 0 20px hsl(var(--primary) / 0.3), inset 0 0 30px hsl(var(--primary) / 0.05)" }}
          >
            {tab === "basica" ? (
              <>
                <p className="text-right text-xs text-zinc-500 font-mono min-h-[16px] break-all">
                  {tokens.length > 1 ? tokens.slice(0, -1).join(" ") : ""}
                </p>
                <p className="text-right text-3xl font-bold text-white font-mono">
                  {tokens[tokens.length - 1] || (tokens.length === 1 ? "0" : "")}
                  <span className="ml-0.5 inline-block w-0.5 h-7 bg-primary align-middle animate-pulse" />
                </p>
              </>
            ) : (
              <p className="text-right text-2xl font-bold text-white font-mono">
                {lastSciOp ? `${lastSciOp}( ${sciInput || "_"} )` : sciInput || "0"}
                <span className="ml-0.5 inline-block w-0.5 h-6 bg-primary align-middle animate-pulse" />
              </p>
            )}
          </div>
        )}

        {/* Planteamiento visual */}
        {result && showPlan && (
          <div className="relative rounded-2xl border border-zinc-700 bg-black p-6 font-mono overflow-x-auto">
            <button
              onClick={() => { navigator.clipboard.writeText(result.answer); toast.success("Resultado copiado"); }}
              className="absolute right-2 top-2 rounded-full p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-primary"
              aria-label="Copiar resultado"
            >
              <Copy className="h-4 w-4" />
            </button>
            {result.lines.map((line, i) => {
              const isAnswer = line.color.includes("yellow");
              return (
                <p
                  key={i}
                  className={`${line.color} ${line.size || "text-2xl"} whitespace-pre ${isAnswer ? "animate-pulse-glow" : ""}`}
                  style={{
                    opacity: 0,
                    animation: `fade-in 0.3s ease-out ${i * 50}ms forwards`,
                  }}
                >
                  {line.text}
                </p>
              );
            })}
          </div>
        )}

        {/* Botones básica */}
        {tab === "basica" && (
          <>
            {renderBtns(BTNS_BASIC, press)}
            {/* Extras */}
            <div className="rounded-2xl border border-zinc-700 bg-zinc-900/60 p-3 flex flex-col gap-2">
              <p className="text-xs text-zinc-400 font-medium">MCD · MCM · Primo · nCr · nPr</p>
              <div className="flex gap-2">
                <input value={extraA} onChange={e => setExtraA(e.target.value)} placeholder="n"
                  className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2 text-sm text-center text-white" />
                <input value={extraB} onChange={e => setExtraB(e.target.value)} placeholder="r"
                  className="flex-1 rounded-lg bg-zinc-800 border border-zinc-700 px-2 py-2 text-sm text-center text-white" />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { l: "MCD", fn: () => `MCD(${extraA},${extraB}) = ${gcd(+extraA,+extraB)}` },
                  { l: "MCM", fn: () => `MCM(${extraA},${extraB}) = ${lcm(+extraA,+extraB)}` },
                  { l: "¿Primo?", fn: () => `${extraA} ${isPrime(+extraA)?"ES":"NO ES"} primo` },
                  { l: "nCr", fn: () => `C(${extraA},${extraB}) = ${nCr(+extraA,+extraB)}` },
                  { l: "nPr", fn: () => `P(${extraA},${extraB}) = ${nPr(+extraA,+extraB)}` },
                  { l: "a^b", fn: () => `${extraA}^${extraB} = ${Math.pow(+extraA,+extraB)}` },
                ].map(({l,fn}) => (
                  <button key={l} onClick={() => setExtraResult(fn())}
                    className="rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 py-2 text-xs font-medium">
                    {l}
                  </button>
                ))}
              </div>
              {extraResult && <p className="text-sm text-yellow-300 font-bold text-center">{extraResult}</p>}
            </div>
          </>
        )}

        {/* Científica */}
        {tab === "cientifica" && renderBtns(BTNS_SCI, pressSci)}

        {/* Geometría */}
        {tab === "geometria" && (
          <div className="flex flex-col gap-3">
            <select value={geoShape} onChange={e => { setGeoShape(e.target.value); setGeoVals(["",""]); setResult(null); }}
              className="rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white">
              {GEO_SHAPES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            {currentGeo.inputs.map((label, i) => (
              <input key={i} value={geoVals[i]} onChange={e => { const v = [...geoVals]; v[i] = e.target.value; setGeoVals(v); }}
                placeholder={label}
                className="rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-center text-lg text-white" />
            ))}
            <button onClick={doGeo} className="rounded-xl bg-primary text-primary-foreground py-3 text-sm font-medium">
              Calcular
            </button>
          </div>
        )}

        {/* Estadística */}
        {tab === "estadistica" && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-zinc-400">Ingresa números separados por comas:</p>
            <textarea value={statInput} onChange={e => setStatInput(e.target.value)}
              placeholder="ej: 4, 7, 13, 2, 9"
              className="rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm resize-none h-20 text-white" />
            <button onClick={doStats} className="rounded-xl bg-primary text-primary-foreground py-3 text-sm font-medium">
              Calcular estadísticas
            </button>
          </div>
        )}

        {/* Convertir */}
        {tab === "convertir" && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-5 gap-1 rounded-xl border border-zinc-700 bg-zinc-900/60 p-1">
              {(["longitud","peso","temperatura","velocidad","area"] as ConvCat[]).map((c) => (
                <button
                  key={c}
                  onClick={() => {
                    setConvCat(c);
                    const u = CONV_UNITS[c];
                    setConvFrom(u[0].code);
                    setConvTo(u[1]?.code || u[0].code);
                  }}
                  className={`rounded-lg py-1.5 text-[10px] font-medium capitalize transition-all ${
                    convCat === c ? "bg-primary text-primary-foreground" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {c === "area" ? "Área" : c}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <select value={convFrom} onChange={(e) => setConvFrom(e.target.value)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white">
                {CONV_UNITS[convCat].map((u) => <option key={u.code} value={u.code}>{u.label}</option>)}
              </select>
              <ArrowLeftRight className="h-5 w-5 text-primary" />
              <select value={convTo} onChange={(e) => setConvTo(e.target.value)}
                className="rounded-xl border border-zinc-700 bg-zinc-900 p-3 text-sm text-white">
                {CONV_UNITS[convCat].map((u) => <option key={u.code} value={u.code}>{u.label}</option>)}
              </select>
            </div>

            <input
              type="number"
              inputMode="decimal"
              value={convInput}
              onChange={(e) => setConvInput(e.target.value)}
              placeholder="Valor a convertir"
              className="rounded-xl border-2 border-primary/30 bg-zinc-900 p-3 text-center text-lg text-white focus:border-primary focus:outline-none"
            />

            <div className="rounded-2xl border-2 border-primary/40 bg-black p-4 text-center"
              style={{ boxShadow: "0 0 20px hsl(var(--primary) / 0.25)" }}>
              <p className="text-3xl font-bold font-mono text-yellow-300">
                {convResult ? fmt(convResult.v) : "—"}
                {convResult && <span className="ml-2 text-base text-zinc-400">{CONV_UNITS[convCat].find(u => u.code === convTo)?.label}</span>}
              </p>
              {convResult?.formula && (
                <p className="mt-2 text-[11px] text-zinc-500 font-mono">{convResult.formula}</p>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
