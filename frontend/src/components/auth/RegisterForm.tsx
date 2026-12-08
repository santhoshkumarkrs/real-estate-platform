"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { safeNext, useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { ROLE_OPTIONS } from "@/lib/constants";
import type { UserRole } from "@/types/user";
import { Button } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { CheckIcon, MailIcon, PhoneIcon, UserIcon } from "../ui/Icons";
import { Input } from "../ui/Input";
import { PasswordInput } from "./PasswordInput";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

function passwordRules(pw: string) {
  return [
    { label: "At least 8 characters", ok: pw.length >= 8 },
    { label: "Contains a letter", ok: /[A-Za-z]/.test(pw) },
    { label: "Contains a number", ok: /\d/.test(pw) },
  ];
}

export function RegisterForm() {
  const { user, loading: authLoading, register } = useAuth();
  const router = useRouter();
  const nextParam = useSearchParams().get("next");

  const [role, setRole] = useState<UserRole>("buyer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const rules = useMemo(() => passwordRules(password), [password]);
  const strength = rules.filter((r) => r.ok).length + (password.length >= 12 ? 1 : 0);

  useEffect(() => {
    if (!authLoading && user && !submitting) router.replace(safeNext(nextParam, "/dashboard"));
  }, [authLoading, user, submitting, router, nextParam]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const nextErrors: Record<string, string> = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name";
    if (!EMAIL_RE.test(email.trim())) nextErrors.email = "Enter a valid email address";
    if (!PHONE_RE.test(phone.replace(/\D/g, "").slice(-10))) nextErrors.phone = "Enter a valid 10-digit mobile number";
    if (rules.some((r) => !r.ok)) nextErrors.password = "Password does not meet the requirements";
    if (!agree) nextErrors.agree = "Please accept the terms to continue";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.replace(/\D/g, "").slice(-10),
        password,
        role,
      });
      router.replace(safeNext(nextParam, role === "buyer" ? "/properties" : "/dashboard/new"));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors);
        setFormError(err.status === 422 && Object.keys(err.fieldErrors).length ? "" : err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {formError && <ErrorMessage message={formError} />}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">I am a</legend>
        <div className="grid grid-cols-3 gap-2">
          {ROLE_OPTIONS.map((r) => (
            <label
              key={r.value}
              className={`cursor-pointer rounded-xl border p-3 text-center transition-colors ${
                role === r.value ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600" : "border-slate-300 bg-white hover:border-brand-300"
              }`}
            >
              <input type="radio" name="role" value={r.value} checked={role === r.value} onChange={() => setRole(r.value)} className="sr-only" />
              <span className="block text-sm font-semibold text-slate-900">{r.title}</span>
              <span className="mt-0.5 block text-[11px] leading-tight text-slate-500">{r.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Input label="Full name" name="name" autoComplete="name" placeholder="Priya Sharma" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} leftIcon={<UserIcon className="h-4 w-4" />} />
      <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email} leftIcon={<MailIcon className="h-4 w-4" />} />
      <Input label="Mobile number" name="phone" type="tel" inputMode="numeric" autoComplete="tel" placeholder="9876543210" maxLength={13} value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} hint="Owners and buyers use this to reach you" leftIcon={<PhoneIcon className="h-4 w-4" />} />

      <div>
        <PasswordInput label="Password" name="password" autoComplete="new-password" placeholder="Create a password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        {password && (
          <div className="mt-2.5">
            <div className="flex gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= strength ? (strength <= 2 ? "bg-red-400" : strength === 3 ? "bg-amber-400" : "bg-emerald-500") : "bg-slate-200"}`} />
              ))}
            </div>
            <ul className="mt-2 space-y-1">
              {rules.map((r) => (
                <li key={r.label} className={`flex items-center gap-1.5 text-xs ${r.ok ? "text-emerald-600" : "text-slate-500"}`}>
                  <CheckIcon className={`h-3.5 w-3.5 ${r.ok ? "" : "opacity-30"}`} />
                  {r.label}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-600">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500" />
          <span>I agree to the Terms of Use and Privacy Policy</span>
        </label>
        {errors.agree && <p className="mt-1.5 text-xs text-red-600" role="alert">{errors.agree}</p>}
      </div>

      <Button type="submit" full size="lg" loading={submitting}>
        Create account
      </Button>

      <p className="text-center text-sm text-slate-600">
        Already registered?{" "}
        <Link href={`/login${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`} className="font-semibold text-brand-700 hover:underline">
          Log in
        </Link>
      </p>
    </form>
  );
}
