"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export { useAuth };

/** For protected pages: redirects to /login (remembering where the user wanted to go) when signed out. */
export function useRequireAuth() {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!auth.loading && !auth.user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [auth.loading, auth.user, router, pathname]);

  return auth;
}

/** Only allow same-site relative redirects (prevents open-redirect via ?next=https://evil.com). */
export function safeNext(next: string | null | undefined, fallback: string): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
