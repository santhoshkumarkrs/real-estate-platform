import { pool } from "../config/db.js";
import { removeUploadedFiles } from "../middlewares/upload.middleware.js";
import { ApiError } from "../utils/ApiError.js";
import type {
  ListPropertiesQuery,
  PropertyInput,
  UpdatePropertyInput,
} from "../validators/property.validator.js";
import { MAX_IMAGES } from "../constants.js";

/** Card-sized projection: no description, only the first 2 images -> small API responses. */
const CARD_COLUMNS = `
  p.id, p.title, p.city, p.locality, p.price, p.listing_type, p.property_type,
  p.bedrooms, p.bathrooms, p.area_sqft, p.furnishing, p.images[1:2] AS images, p.created_at`;

const escapeLike = (s: string) => s.replace(/[\\%_]/g, "\\$&");

// ───────────────────────── list / search / filter ─────────────────────────

interface SortConfig {
  order: string;
  cmp: "<" | ">";
  key: string;
  cast: string;
  cursorColumn: "_created_text" | "_price_text";
}

/**
 * Every sort ends with `id` as a unique tie-breaker so keyset pagination is stable.
 * All three orders are backed by indexes (see 002_platform.sql).
 */
const SORTS: Record<ListPropertiesQuery["sort"], SortConfig> = {
  newest: {
    order: "p.created_at DESC, p.id DESC",
    cmp: "<",
    key: "(p.created_at, p.id)",
    cast: "timestamptz",
    cursorColumn: "_created_text",
  },
  price_asc: {
    order: "p.price ASC, p.id ASC",
    cmp: ">",
    key: "(p.price, p.id)",
    cast: "numeric",
    cursorColumn: "_price_text",
  },
  price_desc: {
    order: "p.price DESC, p.id DESC",
    cmp: "<",
    key: "(p.price, p.id)",
    cast: "numeric",
    cursorColumn: "_price_text",
  },
};

function buildFilters(q: ListPropertiesQuery) {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, value: unknown) => {
    params.push(value);
    where.push(sql.replace("?", `$${params.length}`));
  };

  if (q.city) add("LOWER(p.city) = ?", q.city.toLowerCase());
  if (q.q) {
    // every word must appear somewhere in "city locality title" (trigram-indexed)
    for (const term of q.q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5)) {
      add("p.search_text LIKE ? ESCAPE '\\'", `%${escapeLike(term)}%`);
    }
  }
  if (q.listing_type) add("p.listing_type = ?", q.listing_type);
  if (q.property_type) add("p.property_type = ?", q.property_type);
  if (q.bedrooms !== undefined) add(q.bedrooms >= 4 ? "p.bedrooms >= ?" : "p.bedrooms = ?", q.bedrooms);
  if (q.min_price !== undefined) add("p.price >= ?", q.min_price);
  if (q.max_price !== undefined) add("p.price <= ?", q.max_price);

  return { where, params };
}

interface Cursor {
  s: string;
  v: string;
  id: number;
}

const encodeCursor = (c: Cursor) => Buffer.from(JSON.stringify(c)).toString("base64url");

function decodeCursor(raw: string, sort: string): Cursor {
  try {
    const c = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Cursor;
    if (c.s === sort && typeof c.v === "string" && Number.isInteger(c.id)) return c;
  } catch {
    /* fallthrough */
  }
  throw ApiError.badRequest("Invalid pagination cursor");
}

export async function listProperties(q: ListPropertiesQuery) {
  const sort = SORTS[q.sort];
  const { where, params: filterParams } = buildFilters(q);

  const rowParams = [...filterParams];
  const rowWhere = [...where];

  if (q.cursor) {
    const c = decodeCursor(q.cursor, q.sort);
    rowParams.push(c.v, c.id);
    // row-value comparison lets Postgres seek straight into the index: O(log n) at any depth
    rowWhere.push(`${sort.key} ${sort.cmp} ($${rowParams.length - 1}::${sort.cast}, $${rowParams.length}::int)`);
  }
  rowParams.push(q.limit + 1); // fetch one extra row to know whether another page exists

  const rowsSql = `
    SELECT ${CARD_COLUMNS}, p.created_at::text AS _created_text, p.price::text AS _price_text
      FROM properties p
     ${rowWhere.length ? `WHERE ${rowWhere.join(" AND ")}` : ""}
     ORDER BY ${sort.order}
     LIMIT $${rowParams.length}`;

  const countSql = `SELECT COUNT(*)::int AS total FROM properties p ${where.length ? `WHERE ${where.join(" AND ")}` : ""}`;

  // the total is only computed for the first page; later pages reuse it on the client
  const [rowsRes, countRes] = await Promise.all([
    pool.query(rowsSql, rowParams),
    q.cursor ? Promise.resolve(null) : pool.query<{ total: number }>(countSql, filterParams),
  ]);

  const hasMore = rowsRes.rows.length > q.limit;
  const page = hasMore ? rowsRes.rows.slice(0, q.limit) : rowsRes.rows;
  const last = page[page.length - 1];

  const data = page.map(({ _created_text, _price_text, ...row }) => row);

  return {
    data,
    meta: {
      total: countRes ? countRes.rows[0].total : null,
      limit: q.limit,
      hasMore,
      nextCursor:
        hasMore && last ? encodeCursor({ s: q.sort, v: String(last[sort.cursorColumn]), id: last.id }) : null,
    },
  };
}

// ───────────────────────── detail ─────────────────────────

const DETAIL_SQL = `
  SELECT p.id, p.owner_id, p.title, p.description, p.city, p.locality, p.price, p.listing_type,
         p.property_type, p.bedrooms, p.bathrooms, p.area_sqft, p.furnishing, p.amenities,
         p.images, p.created_at, p.updated_at,
         u.name AS owner_name, u.role AS owner_role, u.created_at AS owner_since
    FROM properties p
    JOIN users u ON u.id = p.owner_id
   WHERE p.id = $1`;

export async function getPropertyById(id: number) {
  const { rows } = await pool.query(DETAIL_SQL, [id]);
  const r = rows[0];
  if (!r) throw ApiError.notFound("Property not found");
  const { owner_name, owner_role, owner_since, ...property } = r;
  return { ...property, owner: { id: r.owner_id, name: owner_name, role: owner_role, member_since: owner_since } };
}

// ───────────────────────── similar properties ─────────────────────────

/**
 * Similarity = same city + same listing type, price within ±30% and bedrooms within ±1
 * (all index-friendly pre-filters), then ranked by a weighted score:
 *   property type match (3) + locality match (2) + bedroom closeness (0-2) + price closeness (0-2).
 * Only a few hundred candidates are scored and only the top N are returned.
 */
export async function getSimilarProperties(id: number, limit: number) {
  const { rows } = await pool.query(
    `
    WITH base AS (
      SELECT id, city, locality, listing_type, property_type, bedrooms, price
        FROM properties WHERE id = $1
    )
    SELECT ${CARD_COLUMNS},
           ( 3 * (p.property_type = b.property_type)::int
           + 2 * (p.locality IS NOT NULL AND p.locality = b.locality)::int
           + (2 - ABS(p.bedrooms - b.bedrooms))
           + 2 * (1 - LEAST(1, ABS(p.price - b.price) / b.price))
           ) AS score
      FROM base b
      JOIN properties p
        ON LOWER(p.city) = LOWER(b.city)
       AND p.listing_type = b.listing_type
       AND p.id <> b.id
       AND p.price BETWEEN b.price * 0.7 AND b.price * 1.3
       AND ABS(p.bedrooms - b.bedrooms) <= 1
     ORDER BY score DESC, p.created_at DESC
     LIMIT $2`,
    [id, limit]
  );
  return rows.map(({ score, ...row }) => row);
}

// ───────────────────────── create / update / delete ─────────────────────────

export async function createProperty(ownerId: number, input: PropertyInput, images: string[]) {
  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO properties
       (owner_id, title, description, city, locality, price, listing_type, property_type,
        bedrooms, bathrooms, area_sqft, furnishing, amenities, images)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     RETURNING id`,
    [
      ownerId,
      input.title,
      input.description,
      input.city,
      input.locality ?? null,
      input.price,
      input.listing_type,
      input.property_type,
      input.bedrooms,
      input.bathrooms,
      input.area_sqft ?? null,
      input.furnishing,
      input.amenities ?? [],
      images,
    ]
  );
  invalidateOverview();
  return getPropertyById(rows[0].id);
}

async function assertOwner(id: number, userId: number): Promise<string[]> {
  const { rows } = await pool.query<{ owner_id: number; images: string[] }>(
    "SELECT owner_id, images FROM properties WHERE id = $1",
    [id]
  );
  if (!rows[0]) throw ApiError.notFound("Property not found");
  if (rows[0].owner_id !== userId) throw ApiError.forbidden("You can only modify your own listings");
  return rows[0].images;
}

export async function updateProperty(
  id: number,
  userId: number,
  input: UpdatePropertyInput,
  newImages: string[]
) {
  const existing = await assertOwner(id, userId);

  // keep only images that really belong to this listing (client can't smuggle arbitrary URLs)
  const keep = input.keepImages ? existing.filter((url) => input.keepImages!.includes(url)) : existing;
  const finalImages = [...keep, ...newImages];
  if (finalImages.length > MAX_IMAGES) {
    removeUploadedFiles(newImages);
    throw new ApiError(422, `A listing can have at most ${MAX_IMAGES} images`);
  }

  await pool.query(
    `UPDATE properties SET
        title=$3, description=$4, city=$5, locality=$6, price=$7, listing_type=$8, property_type=$9,
        bedrooms=$10, bathrooms=$11, area_sqft=$12, furnishing=$13, amenities=$14, images=$15,
        updated_at=NOW()
      WHERE id=$1 AND owner_id=$2`,
    [
      id,
      userId,
      input.title,
      input.description,
      input.city,
      input.locality ?? null,
      input.price,
      input.listing_type,
      input.property_type,
      input.bedrooms,
      input.bathrooms,
      input.area_sqft ?? null,
      input.furnishing,
      input.amenities ?? [],
      finalImages,
    ]
  );

  removeUploadedFiles(existing.filter((url) => !finalImages.includes(url)));
  invalidateOverview();
  return getPropertyById(id);
}

export async function deleteProperty(id: number, userId: number) {
  const { rows } = await pool.query<{ images: string[] }>(
    "DELETE FROM properties WHERE id = $1 AND owner_id = $2 RETURNING images",
    [id, userId]
  );
  if (!rows[0]) {
    await assertOwner(id, userId); // throws 404 or 403 with the right message
    throw ApiError.notFound("Property not found");
  }
  removeUploadedFiles(rows[0].images);
  invalidateOverview();
}

// ───────────────────────── dashboard / meta ─────────────────────────

export async function listMyProperties(ownerId: number, page: number, limit: number) {
  const offset = (page - 1) * limit;
  const [rowsRes, countRes] = await Promise.all([
    pool.query(
      `SELECT ${CARD_COLUMNS},
              (SELECT COUNT(*)::int FROM inquiries i WHERE i.property_id = p.id) AS inquiry_count
         FROM properties p
        WHERE p.owner_id = $1
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT $2 OFFSET $3`,
      [ownerId, limit, offset]
    ),
    pool.query<{ total: number }>("SELECT COUNT(*)::int AS total FROM properties WHERE owner_id = $1", [ownerId]),
  ]);
  const total = countRes.rows[0].total;
  return {
    data: rowsRes.rows,
    meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

let overviewCache: { at: number; value: unknown } | null = null;
const OVERVIEW_TTL_MS = 60_000;

/** Called after every write so homepage stats and city counts never lag behind the data. */
const invalidateOverview = () => {
  overviewCache = null;
};

/** Homepage stats + top cities. Cached in-process for 60s so the homepage never hammers the DB. */
export async function getOverview() {
  if (overviewCache && Date.now() - overviewCache.at < OVERVIEW_TTL_MS) return overviewCache.value;

  const [stats, cities] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE listing_type = 'sale')::int AS for_sale,
              COUNT(*) FILTER (WHERE listing_type = 'rent')::int AS for_rent,
              COUNT(DISTINCT LOWER(city))::int AS cities
         FROM properties`
    ),
    pool.query(
      `SELECT MIN(city) AS city, COUNT(*)::int AS count
         FROM properties
        GROUP BY LOWER(city)
        ORDER BY count DESC
        LIMIT 12`
    ),
  ]);

  const value = { stats: stats.rows[0], cities: cities.rows };
  overviewCache = { at: Date.now(), value };
  return value;
}

/** Used by the Next.js sitemap. */
export async function getSitemapEntries(limit = 5000) {
  const { rows } = await pool.query(
    "SELECT id, updated_at FROM properties ORDER BY created_at DESC, id DESC LIMIT $1",
    [limit]
  );
  return rows;
}
