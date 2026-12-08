import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InquiryForm } from "@/components/property/InquiryForm";
import { PropertyGallery } from "@/components/property/PropertyGallery";
import { SimilarProperties } from "@/components/property/SimilarProperties";
import { AreaIcon, BathIcon, BedIcon, CheckIcon, MapPinIcon } from "@/components/ui/Icons";
import { AMENITIES, FURNISHING, labelOf, PROPERTY_TYPES } from "@/lib/constants";
import { formatArea, formatDate, formatPrice, pricePerSqft } from "@/lib/format";
import { imageSrc } from "@/lib/images";
import { serverFetch } from "@/lib/server-api";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Property, PropertyDetail } from "@/types/property";

/**
 * SEO strategy: ISR. Pages are rendered on the server (full HTML for crawlers), cached, and regenerated in the
 * background at most once per minute. 50k+ pages are generated lazily on first visit instead of at build time.
 */
export const revalidate = 60;

type Params = Promise<{ id: string }>;

const parseId = (raw: string) => (/^\d+$/.test(raw) ? Number(raw) : null);

async function getProperty(rawId: string): Promise<PropertyDetail | null> {
  const id = parseId(rawId);
  if (!id) return null;
  const res = await serverFetch<{ data: PropertyDetail }>(`/properties/${id}`, 60);
  return res?.data ?? null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const p = await getProperty(id).catch(() => null);
  if (!p) return { title: "Property not found", robots: { index: false } };

  const price = formatPrice(p.price, p.listing_type);
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  const title = `${p.title} – ${price}`;
  const description = (p.description || `${p.title} in ${where}`).replace(/\s+/g, " ").slice(0, 155);

  return {
    title,
    description,
    alternates: { canonical: `/properties/${p.id}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `${SITE_URL}/properties/${p.id}`,
      images: p.images.length ? [{ url: imageSrc(p.images[0]) }] : undefined,
    },
    twitter: { card: p.images.length ? "summary_large_image" : "summary", title, description },
  };
}

export default async function PropertyPage({ params }: { params: Params }) {
  const { id: rawId } = await params;
  const property = await getProperty(rawId);
  if (!property) notFound();

  const similar = await serverFetch<{ data: Property[] }>(`/properties/${property.id}/similar?limit=6`, 120)
    .then((r) => r?.data ?? [])
    .catch(() => [] as Property[]); // similar listings are a bonus: never break the page if they fail

  const p = property;
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  const perSqft = p.listing_type === "sale" ? pricePerSqft(p.price, p.area_sqft) : null;
  const typeLabel = labelOf(PROPERTY_TYPES, p.property_type);

  const details: [string, string][] = [
    ["Property type", typeLabel],
    ["Listed for", p.listing_type === "sale" ? "Sale" : "Rent"],
    ["Bedrooms", p.property_type === "plot" ? "—" : String(p.bedrooms)],
    ["Bathrooms", p.property_type === "plot" ? "—" : String(p.bathrooms)],
    ["Area", formatArea(p.area_sqft)],
    ["Furnishing", p.property_type === "plot" ? "—" : labelOf(FURNISHING, p.furnishing)],
    ["Posted on", formatDate(p.created_at)],
    ["Listing ID", `#${p.id}`],
  ];

  // structured data helps search engines show rich results
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    description: p.description,
    url: `${SITE_URL}/properties/${p.id}`,
    datePosted: p.created_at,
    image: p.images.map(imageSrc),
    offers: { "@type": "Offer", price: Number(p.price), priceCurrency: "INR" },
    about: {
      "@type": "Residence",
      numberOfRooms: p.bedrooms,
      floorSize: p.area_sqft ? { "@type": "QuantitativeValue", value: p.area_sqft, unitCode: "FTK" } : undefined,
      address: { "@type": "PostalAddress", addressLocality: p.locality ?? p.city, addressRegion: p.city, addressCountry: "IN" },
    },
    provider: { "@type": "Person", name: p.owner.name },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-slate-500">
        <Link href="/" className="hover:text-brand-700">Home</Link>
        <span>/</span>
        <Link href="/properties" className="hover:text-brand-700">Properties</Link>
        <span>/</span>
        <Link href={`/properties?city=${encodeURIComponent(p.city)}`} className="hover:text-brand-700">{p.city}</Link>
        <span>/</span>
        <span className="line-clamp-1 text-slate-700">{p.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <PropertyGallery images={p.images} title={p.title} type={p.property_type} />

          <header className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase text-white ${p.listing_type === "sale" ? "bg-brand-700" : "bg-slate-800"}`}>
                {p.listing_type === "sale" ? "For Sale" : "For Rent"}
              </span>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{typeLabel}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{p.title}</h1>
            <p className="mt-1.5 flex items-center gap-1.5 text-slate-500">
              <MapPinIcon className="h-4 w-4" /> {where}
            </p>
            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <p className="text-3xl font-bold text-brand-700">{formatPrice(p.price, p.listing_type)}</p>
              {perSqft && <p className="text-sm text-slate-500">{perSqft}</p>}
            </div>
          </header>

          {p.property_type !== "plot" && (
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { icon: BedIcon, label: "Bedrooms", value: p.bedrooms || "–" },
                { icon: BathIcon, label: "Bathrooms", value: p.bathrooms || "–" },
                { icon: AreaIcon, label: "Area", value: formatArea(p.area_sqft) },
              ].map((f) => (
                <div key={f.label} className="rounded-xl border border-slate-200 bg-white p-4 text-center">
                  <f.icon className="mx-auto h-6 w-6 text-brand-600" />
                  <p className="mt-2 text-lg font-bold text-slate-900">{f.value}</p>
                  <p className="text-xs text-slate-500">{f.label}</p>
                </div>
              ))}
            </div>
          )}

          <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">About this property</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600">{p.description || "The owner hasn't added a description yet."}</p>
          </section>

          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Property details</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {details.map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-slate-100 pb-2 text-sm">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-medium text-slate-900">{v}</dd>
                </div>
              ))}
            </dl>
          </section>

          {p.amenities.length > 0 && (
            <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-bold text-slate-900">Amenities</h2>
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {p.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2 text-sm text-slate-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <CheckIcon className="h-3.5 w-3.5" />
                    </span>
                    {labelOf(AMENITIES, a)}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <InquiryForm propertyId={p.id} propertyTitle={p.title} ownerId={p.owner_id} ownerName={p.owner.name} />
          <p className="mt-3 text-center text-xs text-slate-400">Listed on {SITE_NAME} · Last updated {formatDate(p.updated_at)}</p>
        </aside>
      </div>

      <SimilarProperties items={similar} />
    </div>
  );
}
