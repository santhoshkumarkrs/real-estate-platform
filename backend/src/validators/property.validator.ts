import { z } from "zod";
import { AMENITIES, FURNISHING, LISTING_TYPES, MAX_IMAGES, PROPERTY_TYPES } from "../constants.js";

const emptyToUndefined = (v: unknown) => (v === "" || v === null ? undefined : v);

/** Accepts a real array, a JSON-array string, or a comma separated string (multipart form friendly). */
const toList = (v: unknown): unknown => {
  if (v === undefined || v === null || v === "") return [];
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      /* not JSON, fall through */
    }
    return v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return v;
};

const titleCase = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());

const idParam = z.coerce.number().int().positive().max(2_147_483_647);

export const idParamSchema = z.object({
  params: z.object({ id: idParam }),
});

const propertyBody = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(200),
  description: z.string().trim().max(5000).default(""),
  city: z.string().trim().min(2, "City is required").max(100).transform(titleCase),
  locality: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  price: z.coerce
    .number({ error: "Price must be a number" })
    .positive("Price must be greater than 0")
    .max(9_999_999_999, "Price is too large"),
  listing_type: z.enum(LISTING_TYPES),
  property_type: z.enum(PROPERTY_TYPES),
  bedrooms: z.coerce.number().int().min(0).max(20).default(0),
  bathrooms: z.coerce.number().int().min(0).max(20).default(0),
  area_sqft: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().max(1_000_000).optional()),
  furnishing: z.enum(FURNISHING).default("unfurnished"),
  amenities: z.preprocess(toList, z.array(z.enum(AMENITIES)).max(AMENITIES.length)).optional(),
});

export const createPropertySchema = z.object({ body: propertyBody });

export const updatePropertySchema = z.object({
  params: z.object({ id: idParam }),
  body: propertyBody.extend({
    /** URLs of existing images the owner wants to keep; everything else is removed. */
    keepImages: z.preprocess(toList, z.array(z.string().max(300)).max(MAX_IMAGES)).optional(),
  }),
});

export const listPropertiesSchema = z.object({
  query: z
    .object({
      q: z.string().trim().max(100).optional(),
      city: z.string().trim().max(100).optional(),
      listing_type: z.enum(LISTING_TYPES).optional(),
      property_type: z.enum(PROPERTY_TYPES).optional(),
      /** 0-3 = exact match, 4 = "4 or more". */
      bedrooms: z.coerce.number().int().min(0).max(10).optional(),
      min_price: z.coerce.number().min(0).optional(),
      max_price: z.coerce.number().min(0).optional(),
      sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
      limit: z.coerce.number().int().min(1).max(50).default(12),
      cursor: z.string().max(300).optional(),
    })
    .refine((v) => v.min_price === undefined || v.max_price === undefined || v.min_price <= v.max_price, {
      message: "min_price cannot be greater than max_price",
      path: ["min_price"],
    }),
});

export const similarSchema = z.object({
  params: z.object({ id: idParam }),
  query: z.object({ limit: z.coerce.number().int().min(1).max(12).default(6) }),
});

export const mineSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(10),
  }),
});

export type ListPropertiesQuery = z.infer<typeof listPropertiesSchema>["query"];
export type PropertyInput = z.infer<typeof propertyBody>;
export type UpdatePropertyInput = z.infer<typeof updatePropertySchema>["body"];
