import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { serverFetch } from "@/lib/server-api";
import type { Overview } from "@/types/property";

export const metadata: Metadata = { title: "Create your account", robots: { index: false } };
export const revalidate = 60;

export default async function RegisterPage() {
  const overview = await serverFetch<{ data: Overview }>("/properties/meta/overview").catch(() => null);
  return (
    <AuthShell title="Create your account" subtitle="Join free to post properties and contact owners." stats={overview?.data.stats ?? null}>
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthShell>
  );
}
