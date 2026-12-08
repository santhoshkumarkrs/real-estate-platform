CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id            SERIAL PRIMARY KEY,
  owner_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         VARCHAR(200) NOT NULL,
  description   TEXT,
  city          VARCHAR(100) NOT NULL,
  price         NUMERIC(14,2) NOT NULL,
  property_type VARCHAR(30) NOT NULL,
  bedrooms      INT NOT NULL DEFAULT 0,
  bathrooms     INT NOT NULL DEFAULT 0,
  area_sqft     INT,
  images        TEXT[] NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inquiries (
  id          SERIAL PRIMARY KEY,
  property_id INT NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (property_id, email)
);

CREATE INDEX IF NOT EXISTS idx_properties_city       ON properties (LOWER(city));
CREATE INDEX IF NOT EXISTS idx_properties_price      ON properties (price);
CREATE INDEX IF NOT EXISTS idx_properties_type       ON properties (property_type);
CREATE INDEX IF NOT EXISTS idx_properties_bedrooms   ON properties (bedrooms);
CREATE INDEX IF NOT EXISTS idx_properties_owner      ON properties (owner_id);
CREATE INDEX IF NOT EXISTS idx_properties_created    ON properties (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_properties_similar    ON properties (city, property_type, bedrooms, price);
