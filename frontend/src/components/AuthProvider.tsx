"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { User } from "@/lib/types";

/** `signedOut` is true only when the server said so, not when it could not be reached. */
interface AuthState { user: User | null; loading: boolean; signedOut: boolean; setUser: (u: User | null) => void; refresh: () => Promise<void>; logout: () => Promise<void>; }

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedOut, setSignedOut] = useState(false);

  const refresh = useCallback(async () => {
    try { const me = (await api<User | undefined>("/auth/me")) ?? null; setUser(me); setSignedOut(!me); }
    catch (e) { setUser(null); setSignedOut(e instanceof ApiError && e.status === 401); }
    finally { setLoading(false); }
  }, []);

  const logout = useCallback(async () => {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  return <AuthContext.Provider value={{ user, loading, signedOut, setUser, refresh, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
