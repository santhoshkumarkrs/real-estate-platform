"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { LISTING_TYPES, PROPERTY_TYPES } from "@/lib/constants";
import { buildQuery } from "@/lib/format";
import type { ListingType } from "@/types/property";
import { MapPinIcon, SearchIcon } from "../ui/Icons";

// "min-max" presets; empty side = open ended
const BUDGETS: Record<ListingType, { label: string; value: string }[]> = {
  sale: [
    { label: "Any budget", value: "" },
    { label: "Under ₹50 L", value: "-5000000" },
    { label: "₹50 L – ₹1 Cr", value: "5000000-10000000" },
    { label: "₹1 Cr – ₹2 Cr", value: "10000000-20000000" },
    { label: "Above ₹2 Cr", value: "20000000-" },
  ],
  rent: [
    { label: "Any budget", value: "" },
    { label: "Under ₹15,000", value: "-15000" },
    { label: "₹15,000 – ₹30,000", value: "15000-30000" },
    { label: "₹30,000 – ₹60,000", value: "30000-60000" },
    { label: "Above ₹60,000", value: "60000-" },
  ],
};

export function HeroSearch({ topCities }: { topCities: string[] }) {
  const router = useRouter();
  const [listing, setListing] = useState<ListingType>("sale");
  const [text, setText] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const [min, max] = budget.split("-");
    const qs = buildQuery({ listing_type: listing, q: text.trim(), property_type: type, min_price: min, max_price: max });
    router.push(`/properties?${qs}`);
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="inline-flex rounded-t-xl bg-white/15 p-1 backdrop-blur">
        {LISTING_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => {
              setListing(t.value);
              setBudget("");
            }}
            className={`rounded-lg px-7 py-2 text-sm font-semibold transition-colors ${listing === t.value ? "bg-white text-brand-700" : "text-white hover:bg-white/10"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="grid gap-3 rounded-b-2xl rounded-tr-2xl bg-white p-3 shadow-lg sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_auto]">
        <div className="relative">
          <MapPinIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            list="city-suggestions"
            placeholder="Search city, locality or project"
            aria-label="Location"
            className="h-12 w-full rounded-lg border border-slate-200 pl-10 pr-3 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
          <datalist id="city-suggestions">
            {topCities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Property type" className="h-12 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100">
          <option value="">All property types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
        <select value={budget} onChange={(e) => setBudget(e.target.value)} aria-label="Budget" className="h-12 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100">
          {BUDGETS[listing].map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
        <button type="submit" className="flex h-12 items-center justify-center gap-2 rounded-lg bg-brand-700 px-8 text-sm font-bold text-white hover:bg-brand-800 sm:col-span-2 lg:col-span-1">
          <SearchIcon className="h-5 w-5" /> Search
        </button>
      </form>
    </div>
  );
}
