import { useState } from "react";
import { Loader2, User as UserIcon, Lock, Calendar, EyeOff, Eye } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Mode = "login" | "register";
type Gender = "senor" | "senora";

const USERNAME_DOMAIN = "brainbotai.app";
const toEmail = (username: string) =>
  `${username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "")}@${USERNAME_DOMAIN}`;

export function LoginScreen({ onGuest }: { onGuest?: () => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<Gender>("senor");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanUser = username.trim();
    if (!cleanUser || !password) {
      setErrorMsg("Usuario y contraseña son obligatorios");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    const email = toEmail(cleanUser);
    if (!email.startsWith("@") === false && email.split("@")[0].length < 2) {
      setErrorMsg("Nombre de usuario inválido");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Bienvenido");
      } else {
        const ageNum = Number(age);
        if (!ageNum || ageNum < 1 || ageNum > 120) {
          setErrorMsg("Edad inválida");
          setLoading(false);
          return;
        }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { username: cleanUser, gender, age: ageNum },
          },
        });
        if (error) throw error;
        // Auto-confirm habilitado: intentar iniciar sesión inmediatamente
        const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
        if (signInErr) throw signInErr;
        toast.success("Cuenta creada");
      }
    } catch (e: any) {
      const msg = e?.message ?? "Error de autenticación";
      console.error("[Auth]", e);
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-background px-4 py-8"
      style={{
        backgroundImage: "url(/images/hologram-bg.png)",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-background/70 backdrop-blur-sm" />
      <div className="relative z-10 w-full max-w-md rounded-3xl glass-strong p-6 shadow-float">
        <div className="flex flex-col items-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-primary/30 blur-2xl animate-pulse" />
            <img
              src="/images/ferbot-icon.png"
              alt="Brainbot AI"
              className="relative h-20 w-20 rounded-full object-cover ring-2 ring-primary/60 shadow-glow"
            />
          </div>
          <h1 className="mt-4 text-gradient-primary text-3xl font-bold leading-tight">
            Brainbot AI
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login" ? "Inicia sesión para continuar" : "Crea tu cuenta"}
          </p>
        </div>

        {errorMsg && (
          <div className="mt-5 rounded-xl border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              required
              autoCapitalize="none"
              autoCorrect="off"
              placeholder="Nombre de usuario"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-xl glass border border-border/60 bg-transparent py-3 pl-10 pr-3 text-sm outline-none transition-all focus:border-primary focus:shadow-glow"
            />
          </div>

          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl glass border border-border/60 bg-transparent py-3 pl-10 pr-10 text-sm outline-none transition-all focus:border-primary focus:shadow-glow"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {mode === "register" && (
            <>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="number"
                  required
                  min={1}
                  max={120}
                  placeholder="Edad"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl glass border border-border/60 bg-transparent py-3 pl-10 pr-3 text-sm outline-none transition-all focus:border-primary focus:shadow-glow"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(["senor", "senora"] as Gender[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${
                      gender === g
                        ? "border-primary bg-primary/15 text-primary shadow-glow"
                        : "border-border/60 glass text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g === "senor" ? "Señor" : "Señora"}
                  </button>
                ))}
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-all hover:brightness-110 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        </form>

        {onGuest && (
          <button
            type="button"
            onClick={onGuest}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border/50 bg-transparent px-4 py-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground hover:border-border"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Entrar como invitado
          </button>
        )}

        <p className="mt-5 text-center text-sm text-muted-foreground">
          {mode === "login" ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setMode(mode === "login" ? "register" : "login");
            }}
            className="font-semibold text-primary hover:underline"
          >
            {mode === "login" ? "Regístrate" : "Inicia sesión"}
          </button>
        </p>
      </div>
    </div>
  );
}
