"use client";

import { useState } from "react";
import { apiFetch, ApiClientError } from "@/lib/api";
import { buildQuery } from "@/lib/format";
import type { CursorMeta, ListResponse, Property, SearchFilters } from "@/types/property";
import { Button } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { HomeIcon } from "../ui/Icons";
import { PropertyCardSkeleton } from "../ui/Skeleton";
import { PropertyCard } from "./PropertyCard";

interface PropertyListProps {
  initialItems: Property[];
  initialMeta: CursorMeta;
  filters: SearchFilters;
  pageSize: number;
}

/**
 * First page is server-rendered (fast + SEO). "Load more" fetches the next page with the keyset cursor,
 * so page 500 is exactly as fast as page 1. The parent re-mounts this component (via `key`) when filters change.
 */
export function PropertyList({ initialItems, initialMeta, filters, pageSize }: PropertyListProps) {
  const [items, setItems] = useState(initialItems);
  const [cursor, setCursor] = useState(initialMeta.nextCursor);
  const [hasMore, setHasMore] = useState(initialMeta.hasMore);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadMore() {
    if (!cursor || loading) return;
    setLoading(true);
    setError("");
    try {
      const qs = buildQuery({ ...filters, limit: pageSize, cursor });
      const res = await apiFetch<ListResponse<Property, CursorMeta>>(`/properties?${qs}`);
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...res.data.filter((p) => !seen.has(p.id))];
      });
      setCursor(res.meta.nextCursor);
      setHasMore(res.meta.hasMore);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not load more properties");
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <HomeIcon className="h-7 w-7" />
        </span>
        <h2 className="text-lg font-semibold text-slate-900">No properties found</h2>
        <p className="mt-1 text-sm text-slate-500">Try changing your filters or searching a different location.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <PropertyCard key={p.id} property={p} />
        ))}
        {loading && Array.from({ length: 3 }, (_, i) => <PropertyCardSkeleton key={`s${i}`} />)}
      </div>

      {error && (
        <div className="mx-auto mt-6 max-w-md">
          <ErrorMessage message={error} />
        </div>
      )}

      <div className="mt-8 flex flex-col items-center gap-2">
        {hasMore ? (
          <Button variant="outline" size="lg" onClick={loadMore} loading={loading}>
            {loading ? "Loading..." : "Load more properties"}
          </Button>
        ) : (
          <p className="text-sm text-slate-400">You&apos;ve reached the end of the results</p>
        )}
        <p className="text-xs text-slate-400">
          Showing {items.length.toLocaleString("en-IN")}
          {initialMeta.total !== null ? ` of ${initialMeta.total.toLocaleString("en-IN")}` : ""}
        </p>
      </div>
    </div>
  );
}
