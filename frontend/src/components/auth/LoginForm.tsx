"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { safeNext, useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { Button } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { MailIcon } from "../ui/Icons";
import { Input } from "../ui/Input";
import { PasswordInput } from "./PasswordInput";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const { user, loading: authLoading, login } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"), "/dashboard");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // already signed in -> skip the form
  useEffect(() => {
    if (!authLoading && user && !submitting) router.replace(next);
  }, [authLoading, user, submitting, router, next]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const nextErrors: Record<string, string> = {};
    if (!EMAIL_RE.test(email.trim())) nextErrors.email = "Enter a valid email address";
    if (!password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace(next);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors);
        setFormError(err.status === 422 ? "" : err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <ErrorMessage message={formError} />}

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email}
        leftIcon={<MailIcon className="h-4 w-4" />}
      />
      <PasswordInput
        label="Password"
        name="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password}
      />

      <Button type="submit" full size="lg" loading={submitting}>
        Log in
      </Button>

      <p className="text-center text-sm text-slate-600">
        New to the platform?{" "}
        <Link href={`/register${next !== "/dashboard" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>

      {process.env.NODE_ENV !== "production" && (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
        <p className="font-semibold text-slate-700">Demo account (after running the seed)</p>
        <p className="mt-0.5">
          demo@example.com / Password@123{" "}
          <button
            type="button"
            className="font-semibold text-brand-700 hover:underline"
            onClick={() => {
              setEmail("demo@example.com");
              setPassword("Password@123");
            }}
          >
            Fill in
          </button>
        </p>
      </div>
      )}
    </form>
  );
}
