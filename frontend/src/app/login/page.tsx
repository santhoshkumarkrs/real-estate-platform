import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { serverFetch } from "@/lib/server-api";
import type { Overview } from "@/types/property";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };
export const revalidate = 60;

export default async function LoginPage() {
  const overview = await serverFetch<{ data: Overview }>("/properties/meta/overview").catch(() => null);
  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your listings and inquiries." stats={overview?.data.stats ?? null}>
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
