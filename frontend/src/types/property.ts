export type ListingType = "sale" | "rent";
export type PropertyType = "apartment" | "house" | "villa" | "plot" | "commercial";
export type Furnishing = "unfurnished" | "semi-furnished" | "furnished";

/** Card-sized property returned by list endpoints. */
export interface Property {
  id: number;
  title: string;
  city: string;
  locality: string | null;
  price: string;
  listing_type: ListingType;
  property_type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number | null;
  furnishing: Furnishing;
  images: string[];
  created_at: string;
  inquiry_count?: number;
}

export interface PropertyDetail extends Property {
  owner_id: number;
  description: string;
  amenities: string[];
  updated_at: string;
  owner: { id: number; name: string; role: string; member_since: string };
}

export interface CursorMeta {
  total: number | null;
  limit: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListResponse<T, M> {
  success: boolean;
  data: T[];
  meta: M;
}

export interface Overview {
  stats: { total: number; for_sale: number; for_rent: number; cities: number };
  cities: { city: string; count: number }[];
}

export interface ReceivedInquiry {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  created_at: string;
  property_id: number;
  property_title: string;
  property_city: string;
}

export interface SentInquiry {
  id: number;
  message: string;
  created_at: string;
  property_id: number;
  property_title: string;
  property_city: string;
  owner_name: string;
}

/** Filters that live in the URL of /properties. */
export type SearchFilters = Partial<
  Record<"q" | "city" | "listing_type" | "property_type" | "bedrooms" | "min_price" | "max_price" | "sort", string>
>;
