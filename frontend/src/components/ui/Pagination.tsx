import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
}

/** Compact numbered pager used for small, owner-scoped lists (dashboard). Public search uses cursor "load more". */
export function Pagination({ page, totalPages, onChange, disabled }: PaginationProps) {
  if (totalPages <= 1) return null;

  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const list = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const btn =
    "flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button className={`${btn} border-slate-300 bg-white hover:border-brand-500`} disabled={disabled || page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeftIcon className="h-4 w-4" />
      </button>
      {list.map((p, i) => (
        <span key={p} className="flex items-center gap-1.5">
          {i > 0 && p - list[i - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
          <button
            className={`${btn} ${p === page ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white hover:border-brand-500"}`}
            disabled={disabled}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
          >
            {p}
          </button>
        </span>
      ))}
      <button className={`${btn} border-slate-300 bg-white hover:border-brand-500`} disabled={disabled || page === totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRightIcon className="h-4 w-4" />
      </button>
    </nav>
  );
}
