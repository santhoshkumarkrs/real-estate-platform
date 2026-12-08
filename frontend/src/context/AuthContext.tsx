"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { apiFetch, refreshSession, setAccessToken, setAuthLostHandler } from "@/lib/api";
import type { AuthPayload, RegisterInput, User } from "@/types/user";

interface AuthContextValue {
  user: User | null;
  /** true while the initial session restore (refresh-cookie exchange) is running */
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // restore the session after a page load using the httpOnly refresh cookie
  useEffect(() => {
    let active = true;
    refreshSession().then((session) => {
      if (!active) return;
      setUser(session?.user ?? null);
      setLoading(false);
    });
    setAuthLostHandler(() => setUser(null));
    return () => {
      active = false;
      setAuthLostHandler(null);
    };
  }, []);

  const startSession = useCallback((payload: AuthPayload) => {
    setAccessToken(payload.accessToken);
    setUser(payload.user);
    return payload.user;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ data: AuthPayload }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      return startSession(res.data);
    },
    [startSession]
  );

  const register = useCallback(
    async (input: RegisterInput) => {
      const res = await apiFetch<{ data: AuthPayload }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(input),
      });
      return startSession(res.data);
    },
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading, login, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
