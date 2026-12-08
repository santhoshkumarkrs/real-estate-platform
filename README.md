# NestFinder – Real-Estate Listing Platform (99acres / NoBroker style)

**Stack:** Next.js 15 (App Router) · Tailwind CSS 4 · Node.js + Express 5 · PostgreSQL · TypeScript everywhere · Swagger/OpenAPI

## Run it

```bash
# 1. Database (once)
createdb realestate            # or create it in pgAdmin

# 2. Backend  → http://localhost:5000   (Swagger: http://localhost:5000/api-docs)
cd backend
cp .env.example .env           # edit DATABASE_URL + secrets (your existing .env works)
npm install
npm run migrate                # creates tables + indexes
npm run seed                   # 50,000 listings + demo users (npm run seed:reset to start over)
npm run dev

# 3. Frontend → http://localhost:3000
cd ../frontend
npm install
npm run dev
```

Demo login: `demo@example.com` / `Password@123`

## Pages
| Route | What |
|---|---|
| `/` | Hero search (Buy/Rent), live stats, top cities, latest listings – all from the API (ISR, 60s) |
| `/properties` | Search + filters (city/text, budget, type, bedrooms, sort) in the URL, SSR first page, cursor "Load more" |
| `/properties/[id]` | SSR + ISR detail page, gallery, amenities, inquiry form, similar properties, JSON-LD + metadata |
| `/login`, `/register` | Split-screen auth like NoBroker/99acres, role picker, password strength meter |
| `/dashboard` | My listings (edit/delete), inquiries received, inquiries sent |
| `/dashboard/new`, `/dashboard/edit/[id]` | Create / edit with multi-image upload |

## Design decisions (what the assignment asks to explain)

**Auth** – bcrypt passwords; 15-min JWT access token (kept in memory only) + 7-day refresh token in an httpOnly, SameSite cookie scoped to `/api/auth`. Refresh tokens are stored hashed and **rotated** on every refresh (atomic revoke, so a token can't be used twice). Middleware: `authenticate` → `validate` (zod) → controller → central error handler.

**Ownership** – every update/delete checks `owner_id` (404 vs 403), `keepImages` is intersected with the listing's real images.

**Images** – multer disk storage, random file names, extension from verified MIME type, 5MB × 8 files, orphan cleanup on errors. For production swap the storage engine for S3/Cloudinary (only `upload.middleware.ts` changes).

**50k+ records** – seeded with 50,000 rows.
- *Keyset (cursor) pagination* on `(created_at,id)` / `(price,id)` – O(log n) at any depth, no OFFSET.
- Indexes: `(LOWER(city), created_at DESC, id DESC)`, `(LOWER(city), price, id)`, `(price,id)`, `(listing_type, created_at…)`, similar-property index, and a **pg_trgm GIN index** on a generated `search_text` column for "contains" search.
- Card queries return no description and only 2 images; `COUNT(*)` only runs on the first page; homepage overview is cached 60s; list/detail responses send `Cache-Control`.
- Check with `EXPLAIN ANALYZE` on any query from `property.service.ts`.

**Similar properties** – same city + listing type, price ±30 %, bedrooms ±1 (index-friendly pre-filters), then ranked by score: type match (3) + locality match (2) + bedroom closeness (0–2) + price closeness (0–2). Only a few hundred candidates are scored.

**Inquiries / spam** – login required; per-user rate limit (5 / 10 min); honeypot field; max 1 link per message; 20/day cap; owners can't inquire on their own listing; **UNIQUE (property_id, sender_id)** in the database prevents duplicates even under race conditions. Global + auth + write rate limiters, helmet, CORS allow-list, 100kb JSON limit.

**SEO** – ISR (`revalidate = 60`) for detail pages: full HTML for crawlers, pages generated lazily on first hit (not 50k at build). `generateMetadata` (title, description, canonical, OpenGraph, Twitter), JSON-LD `RealEstateListing`, `sitemap.xml` (from `/api/properties/meta/sitemap`), `robots.txt`.

**Data freshness** – after any create / edit / delete the client calls a server action (`app/actions.ts`) that clears the Next.js data cache (tag `properties`), the full-route cache and the browser router cache, so home, search, detail and dashboard all show the change immediately with no manual refresh. The API itself sends `Cache-Control: no-store` for listing data, and the homepage stats cache on the API is cleared on every write. Changes made by *other* users appear within the 15–60s ISR window.

**API docs** – `/api-docs` (UI) and `/api-docs.json`.

## Layout
```
backend/src  config · constants · controllers · services · routes · middlewares · validators · db(migrations, seed) · utils
frontend/src app(routes) · components(ui, layout, property, auth, home) · context · hooks · lib · types
```
