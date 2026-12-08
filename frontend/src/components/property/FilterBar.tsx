"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { FormEvent } from "react";
import {
  BEDROOM_OPTIONS,
  LISTING_TYPES,
  PROPERTY_TYPES,
  RENT_PRICE_STEPS,
  SALE_PRICE_STEPS,
  SORT_OPTIONS,
} from "@/lib/constants";
import { buildQuery, formatCompactPrice } from "@/lib/format";
import { FilterIcon, MapPinIcon, SearchIcon } from "../ui/Icons";
import { Select } from "../ui/Input";
import { Spinner } from "../ui/Spinner";

const KEYS = ["q", "city", "listing_type", "property_type", "bedrooms", "min_price", "max_price", "sort"] as const;

/** All filter state lives in the URL, so results are shareable, bookmarkable and server-rendered. */
export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);

  const current = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ""])) as Record<(typeof KEYS)[number], string>;
  const [text, setText] = useState(current.q || current.city);
  useEffect(() => setText(current.q || current.city), [current.q, current.city]);

  const steps = current.listing_type === "rent" ? RENT_PRICE_STEPS : SALE_PRICE_STEPS;

  function apply(patch: Partial<Record<(typeof KEYS)[number], string>>) {
    const next = { ...current, ...patch };
    // changing the listing type invalidates the price range
    if (patch.listing_type !== undefined && patch.listing_type !== current.listing_type) {
      next.min_price = "";
      next.max_price = "";
    }
    startTransition(() => router.push(`/properties${buildQuery(next) ? `?${buildQuery(next)}` : ""}`));
  }

  function onSearch(e: FormEvent) {
    e.preventDefault();
    apply({ q: text.trim(), city: "" });
  }

  const hasFilters = KEYS.some((k) => k !== "sort" && current[k]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <form onSubmit={onSearch} className="relative flex-1">
          <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Search by city, locality or project…"
            aria-label="Search properties"
            className="h-11 w-full rounded-lg border border-slate-300 pl-10 pr-24 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <button type="submit" className="absolute right-1.5 top-1/2 flex h-8 -translate-y-1/2 items-center gap-1.5 rounded-md bg-brand-600 px-3 text-sm font-semibold text-white hover:bg-brand-700">
            {isPending ? <Spinner className="h-4 w-4" /> : <SearchIcon className="h-4 w-4" />}
            Search
          </button>
        </form>

        <div className="flex rounded-lg bg-slate-100 p-1" role="tablist" aria-label="Listing type">
          {[{ value: "", label: "All" }, ...LISTING_TYPES].map((t) => (
            <button
              key={t.value || "all"}
              role="tab"
              aria-selected={current.listing_type === t.value}
              onClick={() => apply({ listing_type: t.value })}
              className={`flex-1 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                current.listing_type === t.value ? "bg-white text-brand-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button onClick={() => setMobileOpen((o) => !o)} className="flex h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 lg:hidden">
          <FilterIcon className="h-4 w-4" /> {mobileOpen ? "Hide filters" : "More filters"}
        </button>
      </div>

      <div className={`${mobileOpen ? "grid" : "hidden"} mt-4 gap-3 sm:grid-cols-2 lg:grid lg:grid-cols-5`}>
        <Select aria-label="Property type" value={current.property_type} onChange={(e) => apply({ property_type: e.target.value })}>
          <option value="">All property types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </Select>
        <Select aria-label="Bedrooms" value={current.bedrooms} onChange={(e) => apply({ bedrooms: e.target.value })}>
          <option value="">Any bedrooms</option>
          {BEDROOM_OPTIONS.map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </Select>
        <Select aria-label="Minimum budget" value={current.min_price} onChange={(e) => apply({ min_price: e.target.value })}>
          <option value="">Min budget</option>
          {steps.filter((s) => !current.max_price || s < Number(current.max_price)).map((s) => (
            <option key={s} value={s}>{formatCompactPrice(s)}</option>
          ))}
        </Select>
        <Select aria-label="Maximum budget" value={current.max_price} onChange={(e) => apply({ max_price: e.target.value })}>
          <option value="">Max budget</option>
          {steps.filter((s) => !current.min_price || s > Number(current.min_price)).map((s) => (
            <option key={s} value={s}>{formatCompactPrice(s)}</option>
          ))}
        </Select>
        <Select aria-label="Sort by" value={current.sort || "newest"} onChange={(e) => apply({ sort: e.target.value === "newest" ? "" : e.target.value })}>
          {SORT_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
      </div>

      {hasFilters && (
        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-500">Filters applied</p>
          <button onClick={() => startTransition(() => router.push("/properties"))} className="text-sm font-semibold text-brand-700 hover:underline">
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
