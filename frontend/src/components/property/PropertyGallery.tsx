"use client";

import { useState } from "react";
import type { PropertyType } from "@/types/property";
import { ChevronLeftIcon, ChevronRightIcon } from "../ui/Icons";
import { PropertyImage } from "./PropertyImage";

interface PropertyGalleryProps {
  images: string[];
  title: string;
  type: PropertyType;
}

export function PropertyGallery({ images, title, type }: PropertyGalleryProps) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-slate-100">
        <PropertyImage key={images[index] ?? "none"} src={images[index]} alt={title} type={type} className="h-full w-full" eager />
        {count > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow hover:bg-white">
              <ChevronLeftIcon />
            </button>
            <button onClick={() => go(1)} aria-label="Next image" className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 shadow hover:bg-white">
              <ChevronRightIcon />
            </button>
            <span className="absolute bottom-3 right-3 rounded-md bg-slate-900/70 px-2.5 py-1 text-xs font-medium text-white">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src}
              onClick={() => setIndex(i)}
              aria-label={`Show image ${i + 1}`}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${i === index ? "border-brand-600" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <PropertyImage src={src} alt="" type={type} className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
