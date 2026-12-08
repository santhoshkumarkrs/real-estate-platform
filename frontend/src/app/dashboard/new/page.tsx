"use client";

import { PropertyForm } from "@/components/property/PropertyForm";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRequireAuth } from "@/hooks/useAuth";

export default function NewPropertyPage() {
  const { user, loading } = useRequireAuth();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Post your property</h1>
      <p className="mb-6 mt-1 text-slate-500">Free to list. Fill in the details and reach buyers and tenants directly.</p>
      {loading || !user ? <Skeleton className="h-96 w-full rounded-xl" /> : <PropertyForm />}
    </div>
  );
}
