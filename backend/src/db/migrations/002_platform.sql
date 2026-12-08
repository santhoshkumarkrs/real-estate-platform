-- 002: richer schema, refresh tokens, and indexes for 50k+ rows.

-- ---------- users ----------
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS role  VARCHAR(20) NOT NULL DEFAULT 'buyer';

-- ---------- refresh tokens (rotated, stored hashed) ----------
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_refresh_user ON refresh_tokens (user_id);

-- ---------- properties ----------
ALTER TABLE properties ADD COLUMN IF NOT EXISTS locality     VARCHAR(120);
ALTER TABLE properties ADD COLUMN IF NOT EXISTS listing_type VARCHAR(10) NOT NULL DEFAULT 'sale';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS furnishing   VARCHAR(20) NOT NULL DEFAULT 'unfurnished';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS amenities    TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE properties ADD COLUMN IF NOT EXISTS updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Lower-cased searchable text so "city / locality / title" search is a single trigram-indexable column.
ALTER TABLE properties ADD COLUMN IF NOT EXISTS search_text TEXT
  GENERATED ALWAYS AS (LOWER(city || ' ' || COALESCE(locality, '') || ' ' || title)) STORED;

ALTER TABLE properties DROP CONSTRAINT IF EXISTS chk_properties_listing_type;
ALTER TABLE properties ADD CONSTRAINT chk_properties_listing_type
  CHECK (listing_type IN ('sale', 'rent')) NOT VALID;
ALTER TABLE properties DROP CONSTRAINT IF EXISTS chk_properties_price;
ALTER TABLE properties ADD CONSTRAINT chk_properties_price CHECK (price > 0) NOT VALID;
ALTER TABLE properties DROP CONSTRAINT IF EXISTS chk_properties_type;
ALTER TABLE properties ADD CONSTRAINT chk_properties_type
  CHECK (property_type IN ('apartment', 'house', 'villa', 'plot', 'commercial')) NOT VALID;

-- ---------- inquiries ----------
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS phone     VARCHAR(20);
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS sender_id INT REFERENCES users(id) ON DELETE SET NULL;

-- One inquiry per (property, user): duplicate prevention enforced by the database itself.
CREATE UNIQUE INDEX IF NOT EXISTS uq_inquiries_property_sender
  ON inquiries (property_id, sender_id) WHERE sender_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_inquiries_property ON inquiries (property_id);
CREATE INDEX IF NOT EXISTS idx_inquiries_sender   ON inquiries (sender_id, created_at DESC);

-- ---------- indexes for list / filter / keyset pagination ----------
DROP INDEX IF EXISTS idx_properties_price;       -- superseded by (price, id)
DROP INDEX IF EXISTS idx_properties_similar;     -- superseded by idx_properties_similar2

-- Global sort orders (keyset pagination walks these indexes, no OFFSET scans).
CREATE INDEX IF NOT EXISTS idx_properties_price_id          ON properties (price, id);
CREATE INDEX IF NOT EXISTS idx_properties_listing_created   ON properties (listing_type, created_at DESC, id DESC);

-- City-scoped sort orders (the most common query: "properties in <city>").
CREATE INDEX IF NOT EXISTS idx_properties_city_created      ON properties (LOWER(city), created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_properties_city_price        ON properties (LOWER(city), price, id);

-- Similar-properties lookup.
CREATE INDEX IF NOT EXISTS idx_properties_similar2          ON properties (LOWER(city), listing_type, property_type, price);

-- Fast "contains" search on city/locality/title. Skipped (not fatal) if pg_trgm is unavailable.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_trgm not available (%): text search will use sequential scans', SQLERRM;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_properties_search_trgm ON properties USING gin (search_text gin_trgm_ops)';
  END IF;
END $$;

ANALYZE properties;
