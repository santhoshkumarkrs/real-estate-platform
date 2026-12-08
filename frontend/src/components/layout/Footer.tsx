import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { HomeIcon } from "../ui/Icons";

const COLUMNS = [
  {
    title: "Explore",
    links: [
      { href: "/properties?listing_type=sale", label: "Properties for sale" },
      { href: "/properties?listing_type=rent", label: "Properties for rent" },
      { href: "/properties?property_type=villa", label: "Villas" },
      { href: "/properties?property_type=plot", label: "Plots & land" },
    ],
  },
  {
    title: "Popular cities",
    links: ["Mumbai", "Bengaluru", "Chennai", "Hyderabad"].map((c) => ({ href: `/properties?city=${c}`, label: c })),
  },
  {
    title: "For owners",
    links: [
      { href: "/dashboard/new", label: "Post a property" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/register", label: "Create account" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        <div>
          <Link href="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-700 text-white">
              <HomeIcon className="h-4 w-4" />
            </span>
            {SITE_NAME}
          </Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-500">
            Homes, plots and commercial spaces listed directly by owners. No brokerage.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-slate-900">{col.title}</h3>
            <ul className="mt-3 space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-slate-500 hover:text-brand-700">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">
        © {new Date().getUTCFullYear()} {SITE_NAME}. All rights reserved.
      </div>
    </footer>
  );
}
