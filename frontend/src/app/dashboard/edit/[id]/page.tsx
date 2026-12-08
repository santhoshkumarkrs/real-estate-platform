"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { DeleteListingButton } from "@/components/property/DeleteListingButton";
import { PropertyForm } from "@/components/property/PropertyForm";
import { buttonClasses } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRequireAuth } from "@/hooks/useAuth";
import { ApiClientError, apiFetch } from "@/lib/api";
import type { PropertyDetail } from "@/types/property";

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useRequireAuth();
  const [property, setProperty] = useState<PropertyDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiFetch<{ data: PropertyDetail }>(`/properties/${id}`)
      .then((res) => setProperty(res.data))
      .catch((e) => setError(e instanceof ApiClientError && e.status === 404 ? "This property does not exist." : "Could not load the property."));
  }, [user, id]);

  const notOwner = !!(user && property && property.owner_id !== user.id);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Edit property</h1>
      <div className="mt-6">
        {error ? (
          <ErrorMessage variant="block" message={error} />
        ) : notOwner ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-semibold text-slate-900">You can only edit your own listings.</p>
            <Link href="/dashboard" className={`${buttonClasses()} mt-4`}>Back to dashboard</Link>
          </div>
        ) : authLoading || !user || !property ? (
          <Skeleton className="h-96 w-full rounded-xl" />
        ) : (
          <>
            <PropertyForm initial={property} />
            <div className="mt-8 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm text-red-800">Delete this listing permanently.</p>
              <DeleteListingButton propertyId={property.id} title={property.title} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
