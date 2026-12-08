import type { Furnishing, ListingType, PropertyType } from "@/types/property";
import type { UserRole } from "@/types/user";

export const LISTING_TYPES: { value: ListingType; label: string }[] = [
  { value: "sale", label: "Buy" },
  { value: "rent", label: "Rent" },
];

export const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: "apartment", label: "Apartment" },
  { value: "house", label: "Independent House" },
  { value: "villa", label: "Villa" },
  { value: "plot", label: "Plot / Land" },
  { value: "commercial", label: "Commercial" },
];

export const FURNISHING: { value: Furnishing; label: string }[] = [
  { value: "unfurnished", label: "Unfurnished" },
  { value: "semi-furnished", label: "Semi-furnished" },
  { value: "furnished", label: "Furnished" },
];

export const AMENITIES: { value: string; label: string }[] = [
  { value: "parking", label: "Parking" },
  { value: "lift", label: "Lift" },
  { value: "power_backup", label: "Power backup" },
  { value: "security", label: "24x7 Security" },
  { value: "gym", label: "Gym" },
  { value: "swimming_pool", label: "Swimming pool" },
  { value: "garden", label: "Garden" },
  { value: "clubhouse", label: "Clubhouse" },
  { value: "water_supply", label: "24h Water supply" },
  { value: "gated_community", label: "Gated community" },
  { value: "balcony", label: "Balcony" },
  { value: "air_conditioning", label: "Air conditioning" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

export const BEDROOM_OPTIONS = [
  { value: "1", label: "1 BHK" },
  { value: "2", label: "2 BHK" },
  { value: "3", label: "3 BHK" },
  { value: "4", label: "4+ BHK" },
];

export const SALE_PRICE_STEPS = [2_500_000, 5_000_000, 7_500_000, 10_000_000, 20_000_000, 50_000_000, 100_000_000];
export const RENT_PRICE_STEPS = [5_000, 10_000, 15_000, 25_000, 40_000, 60_000, 100_000];

export const ROLE_OPTIONS: { value: UserRole; title: string; hint: string }[] = [
  { value: "buyer", title: "Buyer / Tenant", hint: "I'm looking for a property" },
  { value: "owner", title: "Owner", hint: "I want to sell or rent out" },
  { value: "agent", title: "Agent", hint: "I list on behalf of clients" },
];

export const labelOf = (list: { value: string; label: string }[], value: string) =>
  list.find((o) => o.value === value)?.label ?? value;
