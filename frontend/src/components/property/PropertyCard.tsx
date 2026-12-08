import Link from "next/link";
import { labelOf, PROPERTY_TYPES } from "@/lib/constants";
import { formatArea, formatDate, formatPrice, pricePerSqft } from "@/lib/format";
import type { Property } from "@/types/property";
import { AreaIcon, BathIcon, BedIcon, MapPinIcon } from "../ui/Icons";
import { PropertyImage } from "./PropertyImage";

export function PropertyCard({ property: p }: { property: Property }) {
  const typeLabel = labelOf(PROPERTY_TYPES, p.property_type);
  const perSqft = p.listing_type === "sale" ? pricePerSqft(p.price, p.area_sqft) : null;
  const location = [p.locality, p.city].filter(Boolean).join(", ");

  return (
    <Link
      href={`/properties/${p.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-all hover:shadow-md"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <PropertyImage
          src={p.images[0]}
          alt={p.title}
          type={p.property_type}
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        />
        <span
          className={`absolute left-3 top-3 rounded-md px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-white shadow ${
            p.listing_type === "sale" ? "bg-brand-700" : "bg-slate-800"
          }`}
        >
          {p.listing_type === "sale" ? "For Sale" : "For Rent"}
        </span>
        <span className="absolute bottom-3 left-3 rounded-md bg-white/95 px-2 py-1 text-xs font-medium text-slate-700 shadow-sm">{typeLabel}</span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xl font-bold text-slate-900">{formatPrice(p.price, p.listing_type)}</p>
          {perSqft && <p className="text-xs text-slate-500">{perSqft}</p>}
        </div>
        <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-slate-800 group-hover:text-brand-700">{p.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
          <MapPinIcon className="h-4 w-4 shrink-0" />
          <span className="line-clamp-1">{location}</span>
        </p>

        <div className="mt-4 flex items-center gap-4 border-t border-slate-100 pt-3 text-sm text-slate-600">
          {p.property_type !== "plot" && (
            <>
              <span className="flex items-center gap-1.5" title="Bedrooms"><BedIcon className="h-4 w-4 text-slate-400" />{p.bedrooms || "–"}</span>
              <span className="flex items-center gap-1.5" title="Bathrooms"><BathIcon className="h-4 w-4 text-slate-400" />{p.bathrooms || "–"}</span>
            </>
          )}
          <span className="flex items-center gap-1.5" title="Area"><AreaIcon className="h-4 w-4 text-slate-400" />{formatArea(p.area_sqft)}</span>
        </div>
        <p className="mt-3 text-xs text-slate-400">Posted {formatDate(p.created_at)}</p>
      </div>
    </Link>
  );
}
