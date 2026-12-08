"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { revalidateListings } from "@/app/actions";
import { ApiClientError, apiFetch } from "@/lib/api";
import { Button } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { TrashIcon } from "../ui/Icons";
import { ConfirmModal } from "../ui/Modal";

/** Owner-only: deletes the listing via DELETE /api/properties/:id, then returns to the dashboard. */
export function DeleteListingButton({ propertyId, title, full }: { propertyId: number; title: string; full?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function onConfirm() {
    setDeleting(true);
    setError("");
    try {
      await apiFetch(`/properties/${propertyId}`, { method: "DELETE" });
      await revalidateListings();
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiClientError ? e.message : "Could not delete the listing");
      setOpen(false);
      setDeleting(false);
    }
  }

  return (
    <>
      {error && <div className="mb-3"><ErrorMessage message={error} /></div>}
      <Button variant="danger" full={full} onClick={() => setOpen(true)}>
        <TrashIcon className="h-4 w-4" /> Delete listing
      </Button>
      <ConfirmModal open={open} title="Delete this listing?" confirmLabel="Delete listing" loading={deleting} onConfirm={onConfirm} onCancel={() => setOpen(false)}>
        <p><strong className="text-slate-900">{title}</strong> and all its inquiries will be permanently removed. This cannot be undone.</p>
      </ConfirmModal>
    </>
  );
}
