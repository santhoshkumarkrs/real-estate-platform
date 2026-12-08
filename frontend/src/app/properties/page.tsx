import type { Metadata } from "next";
import { Suspense } from "react";
import { FilterBar } from "@/components/property/FilterBar";
import { PropertyList } from "@/components/property/PropertyList";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { labelOf, PROPERTY_TYPES } from "@/lib/constants";
import { buildQuery } from "@/lib/format";
import { serverFetch } from "@/lib/server-api";
import type { CursorMeta, ListResponse, Property, SearchFilters } from "@/types/property";

const PAGE_SIZE = 12;
const FILTER_KEYS = ["q", "city", "listing_type", "property_type", "bedrooms", "min_price", "max_price", "sort"] as const;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function toFilters(raw: Record<string, string | string[] | undefined>): SearchFilters {
  const filters: SearchFilters = {};
  for (const key of FILTER_KEYS) {
    const v = raw[key];
    const value = Array.isArray(v) ? v[0] : v;
    if (value) filters[key] = value;
  }
  return filters;
}

function heading(f: SearchFilters): string {
  const kind = f.property_type ? `${labelOf(PROPERTY_TYPES, f.property_type)} Properties` : "Properties";
  const action = f.listing_type === "rent" ? "for Rent" : f.listing_type === "sale" ? "for Sale" : "";
  const where = f.city ?? f.q;
  return [kind, action, where ? `in ${where}` : ""].filter(Boolean).join(" ");
}

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const filters = toFilters(await searchParams);
  const title = heading(filters);
  return {
    title,
    description: `Browse ${title.toLowerCase()} directly from owners. Filter by budget, bedrooms and property type.`,
    alternates: { canonical: "/properties" },
  };
}

export default async function PropertiesPage({ searchParams }: { searchParams: SearchParams }) {
  const filters = toFilters(await searchParams);
  const qs = buildQuery({ ...filters, limit: PAGE_SIZE });

  let result: ListResponse<Property, CursorMeta> | null = null;
  let error = "";
  try {
    result = await serverFetch<ListResponse<Property, CursorMeta>>(`/properties?${qs}`, 15);
    if (!result) error = "No results returned.";
  } catch {
    error = "We couldn't load properties. Please check that the backend is running.";
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{heading(filters)}</h1>
        {result?.meta.total !== null && result?.meta.total !== undefined && (
          <p className="mt-1 text-sm text-slate-500">{result.meta.total.toLocaleString("en-IN")} properties found</p>
        )}
      </div>

      <Suspense fallback={<div className="shimmer h-24 rounded-xl" />}>
        <FilterBar />
      </Suspense>

      <div className="mt-8">
        {result ? (
          // key resets the client list state whenever the filters change
          <PropertyList key={qs} initialItems={result.data} initialMeta={result.meta} filters={filters} pageSize={PAGE_SIZE} />
        ) : (
          <ErrorMessage variant="block" title="Couldn't load properties" message={error} />
        )}
      </div>
    </div>
  );
}
