"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { revalidateListings } from "@/app/actions";
import { ApiClientError, apiFetch } from "@/lib/api";
import { AMENITIES, FURNISHING, LISTING_TYPES, PROPERTY_TYPES } from "@/lib/constants";
import { formatCompactPrice } from "@/lib/format";
import { imageSrc } from "@/lib/images";
import type { Furnishing, ListingType, PropertyDetail, PropertyType } from "@/types/property";
import { Button } from "../ui/Button";
import { ErrorMessage } from "../ui/ErrorMessage";
import { UploadIcon, XIcon } from "../ui/Icons";
import { Input, Select, Textarea } from "../ui/Input";

const MAX_IMAGES = 8;
const MAX_MB = 5;

interface Values {
  listing_type: ListingType;
  property_type: PropertyType;
  title: string;
  description: string;
  city: string;
  locality: string;
  price: string;
  bedrooms: string;
  bathrooms: string;
  area_sqft: string;
  furnishing: Furnishing;
  amenities: string[];
}

const EMPTY: Values = {
  listing_type: "sale",
  property_type: "apartment",
  title: "",
  description: "",
  city: "",
  locality: "",
  price: "",
  bedrooms: "2",
  bathrooms: "2",
  area_sqft: "",
  furnishing: "unfurnished",
  amenities: [],
};

function fromProperty(p: PropertyDetail): Values {
  return {
    listing_type: p.listing_type,
    property_type: p.property_type,
    title: p.title,
    description: p.description ?? "",
    city: p.city,
    locality: p.locality ?? "",
    price: String(Math.round(Number(p.price))),
    bedrooms: String(p.bedrooms),
    bathrooms: String(p.bathrooms),
    area_sqft: p.area_sqft ? String(p.area_sqft) : "",
    furnishing: p.furnishing,
    amenities: p.amenities ?? [],
  };
}

export function PropertyForm({ initial }: { initial?: PropertyDetail }) {
  const router = useRouter();
  const isEdit = !!initial;

  const [values, setValues] = useState<Values>(initial ? fromProperty(initial) : EMPTY);
  const [keptImages, setKeptImages] = useState<string[]>(initial?.images ?? []);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => newFiles.map((f) => URL.createObjectURL(f)), [newFiles]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => setValues((v) => ({ ...v, [key]: value }));
  const noBedrooms = values.property_type === "plot";
  const totalImages = keptImages.length + newFiles.length;

  function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    const problems: string[] = [];
    const accepted: File[] = [];
    for (const f of picked) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) problems.push(`${f.name}: only JPEG, PNG or WebP allowed`);
      else if (f.size > MAX_MB * 1024 * 1024) problems.push(`${f.name}: larger than ${MAX_MB}MB`);
      else accepted.push(f);
    }
    const room = MAX_IMAGES - totalImages;
    if (accepted.length > room) problems.push(`You can add up to ${MAX_IMAGES} images`);
    setNewFiles((prev) => [...prev, ...accepted.slice(0, Math.max(0, room))]);
    setErrors((er) => ({ ...er, images: problems[0] ?? "" }));
  }

  function validate(): Record<string, string> {
    const er: Record<string, string> = {};
    if (values.title.trim().length < 5) er.title = "Title must be at least 5 characters";
    if (values.city.trim().length < 2) er.city = "City is required";
    if (!(Number(values.price) > 0)) er.price = "Enter a valid price";
    if (values.area_sqft && !(Number(values.area_sqft) > 0)) er.area_sqft = "Enter a valid area";
    return er;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      setFormError("Please fix the highlighted fields.");
      return;
    }

    const fd = new FormData();
    fd.set("listing_type", values.listing_type);
    fd.set("property_type", values.property_type);
    fd.set("title", values.title.trim());
    fd.set("description", values.description.trim());
    fd.set("city", values.city.trim());
    fd.set("locality", values.locality.trim());
    fd.set("price", values.price);
    fd.set("bedrooms", noBedrooms ? "0" : values.bedrooms);
    fd.set("bathrooms", noBedrooms ? "0" : values.bathrooms);
    fd.set("area_sqft", values.area_sqft);
    fd.set("furnishing", values.furnishing);
    fd.set("amenities", JSON.stringify(values.amenities));
    if (isEdit) fd.set("keepImages", JSON.stringify(keptImages));
    newFiles.forEach((f) => fd.append("images", f));

    setSubmitting(true);
    try {
      if (isEdit) {
        await apiFetch(`/properties/${initial.id}`, { method: "PUT", body: fd });
        await revalidateListings();
        router.push("/dashboard");
      } else {
        const res = await apiFetch<{ data: { id: number } }>("/properties", { method: "POST", body: fd });
        await revalidateListings();
        router.push(`/properties/${res.data.id}`);
      }
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  const card = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6";
  const heading = "mb-4 text-base font-bold text-slate-900";
  const isRent = values.listing_type === "rent";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {formError && <ErrorMessage message={formError} />}

      <section className={card}>
        <h2 className={heading}>Basic details</h2>
        <div className="mb-5 inline-flex rounded-lg bg-slate-100 p-1">
          {LISTING_TYPES.map((t) => (
            <button
              type="button"
              key={t.value}
              onClick={() => set("listing_type", t.value)}
              className={`rounded-md px-6 py-2 text-sm font-semibold ${values.listing_type === t.value ? "bg-white text-brand-700 shadow-sm" : "text-slate-600"}`}
            >
              {t.value === "sale" ? "Sell" : "Rent out"}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Property type" value={values.property_type} onChange={(e) => set("property_type", e.target.value as PropertyType)}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </Select>
          <Select label="Furnishing" value={values.furnishing} onChange={(e) => set("furnishing", e.target.value as Furnishing)} disabled={noBedrooms}>
            {FURNISHING.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </Select>
          <div className="sm:col-span-2">
            <Input label="Title" required placeholder="e.g. Spacious 3 BHK apartment near the metro" value={values.title} onChange={(e) => set("title", e.target.value)} error={errors.title} maxLength={200} />
          </div>
          <div className="sm:col-span-2">
            <Textarea label="Description" rows={5} placeholder="Describe the property, surroundings, nearby facilities…" value={values.description} onChange={(e) => set("description", e.target.value)} error={errors.description} maxLength={5000} />
          </div>
        </div>
      </section>

      <section className={card}>
        <h2 className={heading}>Location & price</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="City" required placeholder="e.g. Chennai" value={values.city} onChange={(e) => set("city", e.target.value)} error={errors.city} />
          <Input label="Locality" placeholder="e.g. Adyar" value={values.locality} onChange={(e) => set("locality", e.target.value)} error={errors.locality} />
          <Input
            label={isRent ? "Monthly rent (₹)" : "Expected price (₹)"}
            required
            type="number"
            min={1}
            inputMode="numeric"
            placeholder={isRent ? "25000" : "7500000"}
            value={values.price}
            onChange={(e) => set("price", e.target.value)}
            error={errors.price}
            hint={Number(values.price) > 0 ? `= ${formatCompactPrice(values.price)}${isRent ? " per month" : ""}` : undefined}
          />
          <Input label="Area (sq.ft)" type="number" min={1} inputMode="numeric" placeholder="1200" value={values.area_sqft} onChange={(e) => set("area_sqft", e.target.value)} error={errors.area_sqft} />
        </div>
      </section>

      {!noBedrooms && (
        <section className={card}>
          <h2 className={heading}>Rooms & amenities</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Bedrooms" value={values.bedrooms} onChange={(e) => set("bedrooms", e.target.value)}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>{n === 0 ? "Studio / none" : `${n} BHK`}</option>
              ))}
            </Select>
            <Select label="Bathrooms" value={values.bathrooms} onChange={(e) => set("bathrooms", e.target.value)}>
              {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </Select>
          </div>
          <p className="mb-2 mt-5 text-sm font-medium text-slate-700">Amenities</p>
          <div className="flex flex-wrap gap-2">
            {AMENITIES.map((a) => {
              const on = values.amenities.includes(a.value);
              return (
                <button
                  type="button"
                  key={a.value}
                  aria-pressed={on}
                  onClick={() => set("amenities", on ? values.amenities.filter((x) => x !== a.value) : [...values.amenities, a.value])}
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${on ? "border-brand-600 bg-brand-50 font-semibold text-brand-700" : "border-slate-300 text-slate-600 hover:border-brand-300"}`}
                >
                  {a.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section className={card}>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-base font-bold text-slate-900">Photos</h2>
          <span className="text-xs text-slate-500">{totalImages}/{MAX_IMAGES} · JPEG, PNG or WebP · max {MAX_MB}MB each</span>
        </div>

        {totalImages < MAX_IMAGES && (
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-slate-500 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700"
          >
            <UploadIcon className="h-7 w-7" />
            <span className="text-sm font-semibold">Click to add photos</span>
          </button>
        )}
        <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={onFiles} />
        {errors.images && <p className="mt-2 text-xs text-red-600" role="alert">{errors.images}</p>}

        {totalImages > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {keptImages.map((url) => (
              <li key={url} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageSrc(url)} alt="Property" className="h-full w-full object-cover" />
                <RemoveButton onClick={() => setKeptImages((k) => k.filter((u) => u !== url))} />
              </li>
            ))}
            {previews.map((url, i) => (
              <li key={url} className="group relative aspect-[4/3] overflow-hidden rounded-lg bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="New upload" className="h-full w-full object-cover" />
                <span className="absolute left-1.5 top-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">New</span>
                <RemoveButton onClick={() => setNewFiles((f) => f.filter((_, idx) => idx !== i))} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-center justify-end gap-3">
        <Button type="button" variant="outline" size="lg" onClick={() => router.back()} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" size="lg" loading={submitting}>
          {isEdit ? "Save changes" : "Post property"}
        </Button>
      </div>
    </form>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Remove image"
      className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-red-600"
    >
      <XIcon className="h-4 w-4" />
    </button>
  );
}
