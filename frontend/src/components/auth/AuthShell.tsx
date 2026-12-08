import type { ReactNode } from "react";
import type { Overview } from "@/types/property";
import { CheckIcon } from "../ui/Icons";

const BENEFITS = [
  "Contact owners directly, with no brokerage",
  "List your own property for free",
  "Search by city, budget, type and bedrooms",
  "Receive buyer and tenant inquiries in your dashboard",
];

interface AuthShellProps {
  title: string;
  subtitle: string;
  stats: Overview["stats"] | null;
  children: ReactNode;
}

/** Two-column layout shared by the login and register pages. */
export function AuthShell({ title, subtitle, stats, children }: AuthShellProps) {
  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-[5fr_6fr]">
      <aside className="hidden bg-slate-900 p-12 text-white lg:flex lg:flex-col lg:justify-center">
        <div className="max-w-sm">
          <h2 className="text-3xl font-bold leading-snug">Find a home directly from the owner.</h2>
          <ul className="mt-8 space-y-3.5">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm text-slate-300">
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" />
                {b}
              </li>
            ))}
          </ul>

          {stats && (
            <dl className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-700 pt-8">
              <div>
                <dd className="text-2xl font-bold">{stats.total.toLocaleString("en-IN")}</dd>
                <dt className="text-xs text-slate-400">Active listings</dt>
              </div>
              <div>
                <dd className="text-2xl font-bold">{stats.cities}</dd>
                <dt className="text-xs text-slate-400">Cities</dt>
              </div>
            </dl>
          )}
        </div>
      </aside>

      <section className="flex items-center justify-center px-4 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </section>
    </div>
  );
}
