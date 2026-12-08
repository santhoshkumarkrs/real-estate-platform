import type { Property } from "@/types/property";
import { PropertyCard } from "./PropertyCard";

/** Similar listings for the detail page (ranked by the API: type, locality, bedrooms and price closeness). */
export function SimilarProperties({ items }: { items: Property[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="similar-heading" className="mt-14">
      <h2 id="similar-heading" className="text-2xl font-bold text-slate-900">Similar properties you may like</h2>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((p) => (
          <PropertyCard key={p.id} property={p} />
        ))}
      </div>
    </section>
  );
}
