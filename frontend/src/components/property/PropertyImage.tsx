"use client";

import { useState } from "react";
import { imageSrc } from "@/lib/images";
import type { PropertyType } from "@/types/property";
import { BuildingIcon, HomeIcon } from "../ui/Icons";

const GRADIENTS: Record<PropertyType, string> = {
  apartment: "from-sky-100 to-indigo-200 text-indigo-400",
  house: "from-amber-100 to-orange-200 text-orange-400",
  villa: "from-emerald-100 to-teal-200 text-teal-500",
  plot: "from-lime-100 to-green-200 text-green-500",
  commercial: "from-slate-200 to-slate-300 text-slate-500",
};

interface PropertyImageProps {
  src?: string;
  alt: string;
  type: PropertyType;
  className?: string;
  eager?: boolean;
}

/** Shows the uploaded photo, or a tasteful placeholder when there is none (or it fails to load). */
export function PropertyImage({ src, alt, type, className = "", eager }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const Icon = type === "apartment" || type === "commercial" ? BuildingIcon : HomeIcon;
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br ${GRADIENTS[type]} ${className}`} role="img" aria-label={alt}>
        <Icon className="h-1/3 w-1/3 max-h-24 max-w-24 opacity-70" strokeWidth={1.3} />
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageSrc(src)}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
