import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { isGuest as readGuest, setGuest, subscribeGuest } from "@/lib/guest-mode";

type AuthCtx = {
  session: Session | null;
  isGuest: boolean;
  enterGuest: () => void;
  exitGuest: () => void;
};
const Ctx = createContext<AuthCtx>({
  session: null,
  isGuest: false,
  enterGuest: () => {},
  exitGuest: () => {},
});
export const useAuthSession = () => useContext(Ctx);

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [guest, setGuestState] = useState<boolean>(readGuest());

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const unsub = subscribeGuest(() => setGuestState(readGuest()));
    return () => {
      sub.subscription.unsubscribe();
      unsub();
    };
  }, []);

  const enterGuest = () => setGuest(true);
  const exitGuest = () => setGuest(false);

  if (!ready) {
    return (
      <div className="flex min-h-[100dvh] w-full items-center justify-center bg-background">
        <div className="relative">
          <div className="absolute inset-0 rounded-full bg-primary/40 blur-2xl animate-pulse" />
          <img
            src="/images/ferbot-icon.png"
            alt="Cargando"
            className="relative h-16 w-16 animate-pulse rounded-full ring-2 ring-primary/60"
          />
        </div>
      </div>
    );
  }

  if (!session && !guest) return <LoginScreen onGuest={enterGuest} />;

  return (
    <Ctx.Provider value={{ session, isGuest: guest, enterGuest, exitGuest }}>
      {children}
    </Ctx.Provider>
  );
}
