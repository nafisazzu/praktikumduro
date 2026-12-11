// =============================================
// AUTH CONTEXT (Modul 4 - Codelab 4)
// "Markas pusat" status login: semua halaman cukup memanggil useAuth().
// =============================================
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  namaToko: string | null;
  isLoading: boolean; // true selama aplikasi masih mengecek sesi tersimpan
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // 1) Rehidrasi: saat aplikasi dibuka, cek apakah ada sesi tersimpan di SecureStore
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setIsLoading(false));

    // 2) Dengarkan login / logout / token refresh secara langsung
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut(); // menghapus sesi di cloud & token di perangkat
  };

  const user = session?.user ?? null;
  const namaToko =
    typeof user?.user_metadata?.nama_toko === "string" ? user.user_metadata.nama_toko : null;

  return (
    <AuthContext.Provider value={{ session, user, namaToko, isLoading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam AuthProvider");
  return ctx;
}
