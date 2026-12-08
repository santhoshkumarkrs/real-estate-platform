export const LISTING_TYPES = ["sale", "rent"] as const;
export const PROPERTY_TYPES = ["apartment", "house", "villa", "plot", "commercial"] as const;
export const FURNISHING = ["unfurnished", "semi-furnished", "furnished"] as const;
export const ROLES = ["buyer", "owner", "agent"] as const;
export const AMENITIES = [
  "parking",
  "lift",
  "power_backup",
  "security",
  "gym",
  "swimming_pool",
  "garden",
  "clubhouse",
  "water_supply",
  "gated_community",
  "balcony",
  "air_conditioning",
] as const;

export const MAX_IMAGES = 8;
export const MAX_IMAGE_SIZE_MB = 5;

export type ListingType = (typeof LISTING_TYPES)[number];
export type PropertyType = (typeof PROPERTY_TYPES)[number];
