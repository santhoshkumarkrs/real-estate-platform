"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError, apiFetch } from "@/lib/api";
import { initials } from "@/lib/format";
import { Button, buttonClasses } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { CheckIcon, PhoneIcon, UserIcon } from "../ui/Icons";
import { DeleteListingButton } from "./DeleteListingButton";
import { Input, Textarea } from "../ui/Input";
import { Skeleton } from "../ui/Skeleton";

interface InquiryFormProps {
  propertyId: number;
  propertyTitle: string;
  ownerId: number;
  ownerName: string;
}

type Status = "idle" | "sending" | "sent" | "duplicate";

export function InquiryForm({ propertyId, propertyTitle, ownerId, ownerName }: InquiryFormProps) {
  const { user, loading } = useAuth();
  const pathname = usePathname();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(`Hi ${ownerName.split(" ")[0]}, I'm interested in "${propertyTitle}". Please share more details.`);
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  // prefill from the account once the session is restored
  useEffect(() => {
    if (user) {
      setName((n) => n || user.name);
      setPhone((p) => p || user.phone || "");
    }
  }, [user]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");

    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Enter your name";
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10))) next.phone = "Enter a valid 10-digit mobile number";
    if (message.trim().length < 10) next.message = "Message must be at least 10 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    setStatus("sending");
    try {
      await apiFetch("/inquiries", {
        method: "POST",
        body: JSON.stringify({ property_id: propertyId, name: name.trim(), phone: phone.replace(/\D/g, "").slice(-10), message: message.trim(), website }),
      });
      setStatus("sent");
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        setStatus("duplicate");
        return;
      }
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors);
        setFormError(err.status === 422 && Object.keys(err.fieldErrors).length ? "" : err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setStatus("idle");
    }
  }

  const shell = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  const header = (
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{initials(ownerName)}</span>
      <div>
        <p className="text-xs text-slate-500">Listed by</p>
        <p className="font-semibold text-slate-900">{ownerName}</p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className={shell}>
        <Skeleton className="mb-4 h-11 w-2/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!user) {
    const next = encodeURIComponent(pathname);
    return (
      <div className={shell}>
        {header}
        <p className="text-sm text-slate-600">Log in or create a free account to contact the owner directly.</p>
        <div className="mt-4 flex gap-3">
          <Link href={`/login?next=${next}`} className={buttonClasses({ variant: "primary", full: true })}>Log in</Link>
          <Link href={`/register?next=${next}`} className={buttonClasses({ variant: "outline", full: true })}>Sign up</Link>
        </div>
      </div>
    );
  }

  if (user.id === ownerId) {
    return (
      <div className={shell}>
        {header}
        <p className="text-sm text-slate-600">This is your own listing.</p>
        <div className="mt-4 space-y-3">
          <Link href={`/dashboard/edit/${propertyId}`} className={buttonClasses({ variant: "outline", full: true })}>Edit listing</Link>
          <DeleteListingButton propertyId={propertyId} title={propertyTitle} full />
        </div>
      </div>
    );
  }

  if (status === "sent" || status === "duplicate") {
    return (
      <div className={shell}>
        <div className="flex flex-col items-center py-4 text-center">
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckIcon className="h-6 w-6" />
          </span>
          <h3 className="font-semibold text-slate-900">{status === "sent" ? "Inquiry sent!" : "Already contacted"}</h3>
          <p className="mt-1 text-sm text-slate-600">
            {status === "sent"
              ? `${ownerName} will see your message and phone number in their dashboard and get back to you.`
              : "You have already sent an inquiry for this property. The owner has your details."}
          </p>
          <Link href="/dashboard" className="mt-4 text-sm font-semibold text-brand-700 hover:underline">View my inquiries</Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={`${shell} space-y-4`}>
      {header}
      {formError && <ErrorMessage message={formError} />}
      <Input label="Your name" name="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} leftIcon={<UserIcon className="h-4 w-4" />} />
      <Input label="Mobile number" name="phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} leftIcon={<PhoneIcon className="h-4 w-4" />} />
      <Textarea label="Message" name="message" rows={4} maxLength={1000} value={message} onChange={(e) => setMessage(e.target.value)} error={errors.message} />

      {/* honeypot: invisible to people, tempting to bots */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" name="website" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </label>
      </div>

      <Button type="submit" full size="lg" loading={status === "sending"}>
        Contact owner
      </Button>
      <p className="text-center text-xs text-slate-400">Your name and phone number are shared only with this owner.</p>
    </form>
  );
}
