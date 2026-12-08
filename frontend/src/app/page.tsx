import Link from "next/link";
import { HeroSearch } from "@/components/home/HeroSearch";
import { PropertyCard } from "@/components/property/PropertyCard";
import { buttonClasses } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { serverFetch } from "@/lib/server-api";
import type { CursorMeta, ListResponse, Overview, Property } from "@/types/property";

// Rebuilt in the background at most once a minute; also refreshed immediately after any listing change.
export const revalidate = 60;

async function loadHome() {
  try {
    const [overview, latest] = await Promise.all([
      serverFetch<{ data: Overview }>("/properties/meta/overview"),
      serverFetch<ListResponse<Property, CursorMeta>>("/properties?limit=8"),
    ]);
    return { overview: overview?.data ?? null, latest: latest?.data ?? [], error: null };
  } catch {
    return {
      overview: null,
      latest: [] as Property[],
      error: "The listings service is not responding. Make sure the backend is running on port 5000.",
    };
  }
}

export default async function HomePage() {
  const { overview, latest, error } = await loadHome();
  const cities = overview?.cities ?? [];
  const stats = overview?.stats;

  return (
    <>
      <section className="bg-slate-900 px-4 py-16 text-white sm:px-6 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Buy, rent and sell property directly with owners.
          </h1>
          <p className="mt-4 max-w-xl text-lg text-slate-300">
            {stats
              ? `${stats.total.toLocaleString("en-IN")} active listings across ${stats.cities} cities. No brokerage.`
              : "Search listings from owners across India. No brokerage."}
          </p>
          <div className="mt-10">
            <HeroSearch topCities={cities.map((c) => c.city)} />
          </div>
        </div>
      </section>

      {stats && (
        <section className="border-b border-slate-200 bg-white" aria-label="Platform statistics">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-slate-200 px-4 sm:px-6 md:grid-cols-4">
            {[
              { label: "Active listings", value: stats.total },
              { label: "For sale", value: stats.for_sale },
              { label: "For rent", value: stats.for_rent },
              { label: "Cities", value: stats.cities },
            ].map((s) => (
              <div key={s.label} className="px-4 py-5 first:pl-0">
                <dd className="text-2xl font-bold text-slate-900">{s.value.toLocaleString("en-IN")}</dd>
                <dt className="text-sm text-slate-500">{s.label}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {error && (
          <div className="py-16">
            <ErrorMessage variant="block" title="Listings unavailable" message={error} />
          </div>
        )}

        {cities.length > 0 && (
          <section className="mt-12" aria-labelledby="cities-heading">
            <h2 id="cities-heading" className="text-xl font-bold text-slate-900">Browse by city</h2>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {cities.slice(0, 12).map((c) => (
                <Link
                  key={c.city}
                  href={`/properties?city=${encodeURIComponent(c.city)}`}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-brand-600"
                >
                  <p className="font-semibold text-slate-900">{c.city}</p>
                  <p className="text-xs text-slate-500">{c.count.toLocaleString("en-IN")} properties</p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {latest.length > 0 && (
          <section className="mt-14" aria-labelledby="latest-heading">
            <div className="flex items-baseline justify-between">
              <h2 id="latest-heading" className="text-xl font-bold text-slate-900">Latest listings</h2>
              <Link href="/properties" className="flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                View all <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latest.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-14 grid gap-5 md:grid-cols-2" aria-label="Get started">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Looking for a property?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Filter by location, budget, property type and bedrooms, then message the owner from the listing page.
            </p>
            <Link href="/properties" className={`${buttonClasses({ variant: "outline" })} mt-5`}>Browse properties</Link>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Selling or renting out?</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Create a free listing with photos and receive buyer and tenant inquiries in your dashboard.
            </p>
            <Link href="/dashboard/new" className={`${buttonClasses()} mt-5`}>Post a property</Link>
          </div>
        </section>
      </div>
    </>
  );
}
