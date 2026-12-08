import type { ListingType } from "@/types/property";

const trim = (n: number) => Number(n.toFixed(2)).toString();

/** 12500000 -> "₹1.25 Cr", 4500000 -> "₹45 L", 25000 -> "₹25,000" */
export function formatCompactPrice(value: number | string): string {
  const n = Number(value);
  if (n >= 10_000_000) return `₹${trim(n / 10_000_000)} Cr`;
  if (n >= 100_000) return `₹${trim(n / 100_000)} L`;
  return `₹${n.toLocaleString("en-IN")}`;
}

export function formatPrice(value: number | string, listing: ListingType): string {
  const base = listing === "rent" ? `₹${Number(value).toLocaleString("en-IN")}` : formatCompactPrice(value);
  return listing === "rent" ? `${base}/mo` : base;
}

export function formatArea(sqft: number | null): string {
  return sqft ? `${sqft.toLocaleString("en-IN")} sq.ft` : "—";
}

/** Fixed timezone so server-rendered and client-rendered output always match. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function pricePerSqft(price: string, area: number | null): string | null {
  if (!area) return null;
  return `₹${Math.round(Number(price) / area).toLocaleString("en-IN")}/sq.ft`;
}

export function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v) !== "") sp.set(k, String(v));
  }
  return sp.toString();
}
