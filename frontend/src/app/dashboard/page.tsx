"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PropertyImage } from "@/components/property/PropertyImage";
import { buttonClasses } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { ChatIcon, EditIcon, HomeIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { ConfirmModal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { revalidateListings } from "@/app/actions";
import { useRequireAuth } from "@/hooks/useAuth";
import { ApiClientError, apiFetch } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import type { ListResponse, PageMeta, Property, ReceivedInquiry, SentInquiry } from "@/types/property";

type Tab = "listings" | "received" | "sent";
type Paged<T> = { items: T[]; meta: PageMeta | null };
const empty = <T,>(): Paged<T> => ({ items: [], meta: null });

const msg = (e: unknown) => (e instanceof ApiClientError ? e.message : "Something went wrong");

export default function DashboardPage() {
  const { user, loading: authLoading } = useRequireAuth();
  const [tab, setTab] = useState<Tab>("listings");

  const [listings, setListings] = useState<Paged<Property>>(empty());
  const [received, setReceived] = useState<Paged<ReceivedInquiry>>(empty());
  const [sent, setSent] = useState<Paged<SentInquiry>>(empty());
  const [listingPage, setListingPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [toDelete, setToDelete] = useState<Property | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (page: number) => {
    setLoading(true);
    setError("");
    try {
      const [mine, rec, snt] = await Promise.all([
        apiFetch<ListResponse<Property, PageMeta>>(`/properties/mine?page=${page}&limit=8`),
        apiFetch<ListResponse<ReceivedInquiry, PageMeta>>("/inquiries/received?limit=50"),
        apiFetch<ListResponse<SentInquiry, PageMeta>>("/inquiries/sent?limit=50"),
      ]);
      setListings({ items: mine.data, meta: mine.meta });
      setReceived({ items: rec.data, meta: rec.meta });
      setSent({ items: snt.data, meta: snt.meta });
    } catch (e) {
      setError(msg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load(listingPage);
  }, [user, listingPage, load]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await apiFetch(`/properties/${toDelete.id}`, { method: "DELETE" });
      await revalidateListings();
      setNotice(`"${toDelete.title}" was deleted.`);
      setToDelete(null);
      // if that was the last item on this page, go back one page
      const nextPage = listings.items.length === 1 && listingPage > 1 ? listingPage - 1 : listingPage;
      if (nextPage !== listingPage) setListingPage(nextPage);
      else await load(nextPage);
    } catch (e) {
      setError(msg(e));
      setToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  if (authLoading || !user) {
    return (
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  const stats = [
    { label: "My listings", value: listings.meta?.total, icon: HomeIcon },
    { label: "Inquiries received", value: received.meta?.total, icon: ChatIcon },
    { label: "Inquiries sent", value: sent.meta?.total, icon: ChatIcon },
  ];
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "listings", label: "My listings", count: listings.meta?.total },
    { id: "received", label: "Inquiries received", count: received.meta?.total },
    { id: "sent", label: "Inquiries sent", count: sent.meta?.total },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-slate-500">Signed in as {user.email}. Manage your listings and the inquiries they receive.</p>
        </div>
        <Link href="/dashboard/new" className={buttonClasses({ size: "lg" })}>
          <PlusIcon className="h-5 w-5" /> Post property
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <s.icon className="h-6 w-6" />
            </span>
            <div>
              {s.value === undefined ? <Skeleton className="h-7 w-10" /> : <p className="text-2xl font-bold text-slate-900">{s.value}</p>}
              <p className="text-sm text-slate-500">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {notice && (
        <div role="status" className="mt-6 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
          <button onClick={() => setNotice("")} className="font-semibold hover:underline">Dismiss</button>
        </div>
      )}
      {error && (
        <div className="mt-6">
          <ErrorMessage message={error} />
          <button onClick={() => load(listingPage)} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">Retry</button>
        </div>
      )}

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${tab === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}
          >
            {t.label}
            {t.count !== undefined && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{t.count}</span>}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {loading && !listings.meta ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
          </div>
        ) : tab === "listings" ? (
          <ListingsTab items={listings.items} meta={listings.meta} loading={loading} onPage={setListingPage} onDelete={setToDelete} />
        ) : tab === "received" ? (
          <ReceivedTab items={received.items} />
        ) : (
          <SentTab items={sent.items} />
        )}
      </div>

      <ConfirmModal open={!!toDelete} title="Delete this listing?" confirmLabel="Delete listing" loading={deleting} onConfirm={confirmDelete} onCancel={() => setToDelete(null)}>
        <p>
          <strong className="text-slate-900">{toDelete?.title}</strong> and all of its inquiries will be permanently removed. This cannot be undone.
        </p>
      </ConfirmModal>
    </div>
  );
}

function EmptyState({ title, text, cta }: { title: string; text: string; cta?: { href: string; label: string } }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{text}</p>
      {cta && <Link href={cta.href} className={`${buttonClasses()} mt-5`}>{cta.label}</Link>}
    </div>
  );
}

function ListingsTab({
  items,
  meta,
  loading,
  onPage,
  onDelete,
}: {
  items: Property[];
  meta: PageMeta | null;
  loading: boolean;
  onPage: (p: number) => void;
  onDelete: (p: Property) => void;
}) {
  if (items.length === 0) {
    return <EmptyState title="You haven't listed anything yet" text="Post your first property for free and start receiving inquiries from interested buyers and tenants." cta={{ href: "/dashboard/new", label: "Post your first property" }} />;
  }
  return (
    <div className={loading ? "opacity-60 transition-opacity" : ""}>
      <ul className="space-y-3">
        {items.map((p) => (
          <li key={p.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
            <Link href={`/properties/${p.id}`} className="h-28 w-full shrink-0 overflow-hidden rounded-xl sm:h-24 sm:w-36">
              <PropertyImage src={p.images[0]} alt={p.title} type={p.property_type} className="h-full w-full" />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase text-white ${p.listing_type === "sale" ? "bg-brand-700" : "bg-slate-800"}`}>{p.listing_type === "sale" ? "Sale" : "Rent"}</span>
                <span className="text-xs text-slate-400">Posted {formatDate(p.created_at)}</span>
              </div>
              <Link href={`/properties/${p.id}`} className="mt-1 block truncate font-semibold text-slate-900 hover:text-brand-700">{p.title}</Link>
              <p className="text-sm text-slate-500">{[p.locality, p.city].filter(Boolean).join(", ")}</p>
              <p className="mt-1 font-bold text-brand-700">{formatPrice(p.price, p.listing_type)}</p>
            </div>
            <div className="flex items-center gap-3 sm:flex-col sm:items-end">
              <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                <ChatIcon className="h-3.5 w-3.5" /> {p.inquiry_count ?? 0} inquiries
              </span>
              <div className="ml-auto flex gap-2 sm:ml-0">
                <Link href={`/dashboard/edit/${p.id}`} className={buttonClasses({ variant: "outline", size: "sm" })}><EditIcon className="h-4 w-4" /> Edit</Link>
                <button onClick={() => onDelete(p)} className={buttonClasses({ variant: "ghost", size: "sm" }) + " text-red-600 hover:bg-red-50"} aria-label={`Delete ${p.title}`}>
                  <TrashIcon className="h-4 w-4" /> Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {meta && (
        <div className="mt-6">
          <Pagination page={meta.page} totalPages={meta.totalPages} onChange={onPage} disabled={loading} />
        </div>
      )}
    </div>
  );
}

function ReceivedTab({ items }: { items: ReceivedInquiry[] }) {
  if (items.length === 0) {
    return <EmptyState title="No inquiries yet" text="When someone contacts you about a listing, their message and phone number will show up here." />;
  }
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.id} className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900">{i.name}</p>
              <p className="text-sm text-slate-500">
                {i.phone && <a href={`tel:${i.phone}`} className="font-medium text-brand-700 hover:underline">{i.phone}</a>}
                {i.phone && " · "}
                <a href={`mailto:${i.email}`} className="hover:underline">{i.email}</a>
              </p>
            </div>
            <span className="text-xs text-slate-400">{formatDate(i.created_at)}</span>
          </div>
          <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{i.message}</p>
          <p className="mt-3 text-xs text-slate-500">
            For <Link href={`/properties/${i.property_id}`} className="font-semibold text-brand-700 hover:underline">{i.property_title}</Link> · {i.property_city}
          </p>
        </li>
      ))}
    </ul>
  );
}

function SentTab({ items }: { items: SentInquiry[] }) {
  if (items.length === 0) {
    return <EmptyState title="You haven't contacted any owners" text="Found a property you like? Send the owner an inquiry from the property page." cta={{ href: "/properties", label: "Browse properties" }} />;
  }
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.id} className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link href={`/properties/${i.property_id}`} className="font-semibold text-slate-900 hover:text-brand-700">{i.property_title}</Link>
            <span className="text-xs text-slate-400">{formatDate(i.created_at)}</span>
          </div>
          <p className="text-sm text-slate-500">{i.property_city} · Owner: {i.owner_name}</p>
          <p className="mt-3 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{i.message}</p>
        </li>
      ))}
    </ul>
  );
}
