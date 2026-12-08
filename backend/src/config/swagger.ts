import { AMENITIES, FURNISHING, LISTING_TYPES, PROPERTY_TYPES, ROLES } from "../constants.js";

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const jsonBody = (schema: unknown, required = true) => ({
  required,
  content: { "application/json": { schema } },
});
const ok = (description: string, schema: unknown) => ({
  description,
  content: { "application/json": { schema } },
});
const errors = (...codes: number[]) =>
  Object.fromEntries(
    codes.map((c) => [
      String(c),
      {
        description: { 400: "Bad request", 401: "Unauthenticated", 403: "Forbidden", 404: "Not found", 409: "Conflict", 422: "Validation failed", 429: "Too many requests" }[c] ?? "Error",
        content: { "application/json": { schema: ref("Error") } },
      },
    ])
  );
const secured = [{ bearerAuth: [] }];
const idParam = { name: "id", in: "path", required: true, schema: { type: "integer" } };
const pageParams = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50 } },
];

const propertyFormFields = {
  title: { type: "string", minLength: 5, maxLength: 200, example: "Spacious 3 BHK near the beach" },
  description: { type: "string", maxLength: 5000 },
  city: { type: "string", example: "Chennai" },
  locality: { type: "string", example: "Adyar" },
  price: { type: "number", description: "Total price (sale) or monthly rent (rent), in INR", example: 12500000 },
  listing_type: { type: "string", enum: LISTING_TYPES },
  property_type: { type: "string", enum: PROPERTY_TYPES },
  bedrooms: { type: "integer", minimum: 0, maximum: 20 },
  bathrooms: { type: "integer", minimum: 0, maximum: 20 },
  area_sqft: { type: "integer" },
  furnishing: { type: "string", enum: FURNISHING },
  amenities: { type: "string", description: `JSON array string, items from: ${AMENITIES.join(", ")}`, example: '["parking","lift"]' },
  images: { type: "array", items: { type: "string", format: "binary" }, description: "Up to 8 JPEG/PNG/WebP files, 5MB each" },
};

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Real Estate Listing Platform API",
    version: "1.0.0",
    description: [
      "REST API for a 99acres / NoBroker style listing platform.",
      "",
      "**Auth:** `POST /auth/login` returns a 15-minute JWT access token (send as `Authorization: Bearer <token>`) and sets an httpOnly **refresh_token** cookie. `POST /auth/refresh` rotates the refresh token and returns a new access token.",
      "",
      "**Pagination:** `GET /properties` uses keyset (cursor) pagination — pass the returned `meta.nextCursor` as `cursor` to get the next page. This stays fast at any depth, unlike OFFSET.",
    ].join("\n"),
  },
  servers: [{ url: "/api", description: "This server" }],
  tags: [
    { name: "Auth" },
    { name: "Properties" },
    { name: "Inquiries" },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" } },
    schemas: {
      Error: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          message: { type: "string" },
          details: { type: "array", items: { type: "object", properties: { field: { type: "string" }, message: { type: "string" } } } },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          phone: { type: "string", nullable: true },
          role: { type: "string", enum: ROLES },
          created_at: { type: "string", format: "date-time" },
        },
      },
      AuthResponse: {
        type: "object",
        properties: {
          success: { type: "boolean" },
          data: { type: "object", properties: { user: ref("User"), accessToken: { type: "string" } } },
        },
      },
      PropertyCard: {
        type: "object",
        properties: {
          id: { type: "integer" },
          title: { type: "string" },
          city: { type: "string" },
          locality: { type: "string", nullable: true },
          price: { type: "string", description: "NUMERIC returned as string to keep precision" },
          listing_type: { type: "string", enum: LISTING_TYPES },
          property_type: { type: "string", enum: PROPERTY_TYPES },
          bedrooms: { type: "integer" },
          bathrooms: { type: "integer" },
          area_sqft: { type: "integer", nullable: true },
          furnishing: { type: "string", enum: FURNISHING },
          images: { type: "array", items: { type: "string" } },
          created_at: { type: "string", format: "date-time" },
        },
      },
      PropertyDetail: {
        allOf: [
          ref("PropertyCard"),
          {
            type: "object",
            properties: {
              owner_id: { type: "integer" },
              description: { type: "string" },
              amenities: { type: "array", items: { type: "string", enum: AMENITIES } },
              updated_at: { type: "string", format: "date-time" },
              owner: { type: "object", properties: { id: { type: "integer" }, name: { type: "string" }, role: { type: "string" }, member_since: { type: "string", format: "date-time" } } },
            },
          },
        ],
      },
      ListMeta: {
        type: "object",
        properties: {
          total: { type: "integer", nullable: true, description: "Only returned for the first page (no cursor)" },
          limit: { type: "integer" },
          hasMore: { type: "boolean" },
          nextCursor: { type: "string", nullable: true },
        },
      },
      InquiryInput: {
        type: "object",
        required: ["property_id", "name", "phone", "message"],
        properties: {
          property_id: { type: "integer" },
          name: { type: "string" },
          phone: { type: "string", example: "9876543210" },
          message: { type: "string", minLength: 10, maxLength: 1000 },
          website: { type: "string", description: "Honeypot — must be left empty" },
        },
      },
    },
  },
  paths: {
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Create an account",
        requestBody: jsonBody({
          type: "object",
          required: ["name", "email", "phone", "password"],
          properties: {
            name: { type: "string", example: "Priya Sharma" },
            email: { type: "string", example: "priya@example.com" },
            phone: { type: "string", example: "9876543210" },
            password: { type: "string", minLength: 8, description: "At least 8 chars with a letter and a number", example: "Password@123" },
            role: { type: "string", enum: ROLES, default: "buyer" },
          },
        }),
        responses: { 201: ok("Account created", ref("AuthResponse")), ...errors(409, 422, 429) },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in",
        requestBody: jsonBody({
          type: "object",
          required: ["email", "password"],
          properties: { email: { type: "string", example: "demo@example.com" }, password: { type: "string", example: "Password@123" } },
        }),
        responses: { 200: ok("Logged in", ref("AuthResponse")), ...errors(401, 422, 429) },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary: "Rotate the refresh-token cookie and get a new access token",
        responses: { 200: ok("New session", ref("AuthResponse")), ...errors(401) },
      },
    },
    "/auth/logout": {
      post: { tags: ["Auth"], summary: "Revoke the refresh token and clear the cookie", responses: { 200: { description: "Logged out" } } },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Current user",
        security: secured,
        responses: { 200: ok("Current user", { type: "object", properties: { success: { type: "boolean" }, data: ref("User") } }), ...errors(401) },
      },
    },
    "/properties": {
      get: {
        tags: ["Properties"],
        summary: "Search, filter, sort and paginate listings",
        parameters: [
          { name: "q", in: "query", description: "Free text — every word must match city, locality or title", schema: { type: "string" } },
          { name: "city", in: "query", description: "Exact city (case-insensitive)", schema: { type: "string" } },
          { name: "listing_type", in: "query", schema: { type: "string", enum: LISTING_TYPES } },
          { name: "property_type", in: "query", schema: { type: "string", enum: PROPERTY_TYPES } },
          { name: "bedrooms", in: "query", description: "Exact match for 0-3, `4` means 4 or more", schema: { type: "integer" } },
          { name: "min_price", in: "query", schema: { type: "number" } },
          { name: "max_price", in: "query", schema: { type: "number" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["newest", "price_asc", "price_desc"], default: "newest" } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 50, default: 12 } },
          { name: "cursor", in: "query", description: "`meta.nextCursor` from the previous page", schema: { type: "string" } },
        ],
        responses: {
          200: ok("A page of listings", {
            type: "object",
            properties: { success: { type: "boolean" }, data: { type: "array", items: ref("PropertyCard") }, meta: ref("ListMeta") },
          }),
          ...errors(400, 422),
        },
      },
      post: {
        tags: ["Properties"],
        summary: "Create a listing (multipart/form-data with images, or JSON without)",
        security: secured,
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": { schema: { type: "object", required: ["title", "city", "price", "listing_type", "property_type"], properties: propertyFormFields } },
            "application/json": { schema: { type: "object", required: ["title", "city", "price", "listing_type", "property_type"], properties: { ...propertyFormFields, images: undefined, amenities: { type: "array", items: { type: "string", enum: AMENITIES } } } } },
          },
        },
        responses: { 201: ok("Created", { type: "object", properties: { success: { type: "boolean" }, data: ref("PropertyDetail") } }), ...errors(401, 422, 429) },
      },
    },
    "/properties/mine": {
      get: {
        tags: ["Properties"],
        summary: "Listings owned by the current user (with inquiry counts)",
        security: secured,
        parameters: pageParams,
        responses: { 200: { description: "Page of my listings" }, ...errors(401) },
      },
    },
    "/properties/meta/overview": {
      get: { tags: ["Properties"], summary: "Homepage stats + top cities (cached 60s)", responses: { 200: { description: "Stats and cities" } } },
    },
    "/properties/{id}": {
      get: {
        tags: ["Properties"],
        summary: "Property details",
        parameters: [idParam],
        responses: { 200: ok("Property", { type: "object", properties: { success: { type: "boolean" }, data: ref("PropertyDetail") } }), ...errors(404) },
      },
      put: {
        tags: ["Properties"],
        summary: "Update my listing (owner only). Send `keepImages` (JSON array) to choose which existing images stay.",
        security: secured,
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: { type: "object", properties: { ...propertyFormFields, keepImages: { type: "string", description: "JSON array of existing image URLs to keep" } } },
            },
          },
        },
        responses: { 200: ok("Updated", { type: "object", properties: { success: { type: "boolean" }, data: ref("PropertyDetail") } }), ...errors(401, 403, 404, 422) },
      },
      delete: {
        tags: ["Properties"],
        summary: "Delete my listing (owner only)",
        security: secured,
        parameters: [idParam],
        responses: { 200: { description: "Deleted" }, ...errors(401, 403, 404) },
      },
    },
    "/properties/{id}/similar": {
      get: {
        tags: ["Properties"],
        summary: "Similar properties (same city & listing type, ±30% price, ±1 bedroom, ranked by score)",
        parameters: [idParam, { name: "limit", in: "query", schema: { type: "integer", default: 6, maximum: 12 } }],
        responses: { 200: ok("Similar properties", { type: "object", properties: { success: { type: "boolean" }, data: { type: "array", items: ref("PropertyCard") } } }) },
      },
    },
    "/inquiries": {
      post: {
        tags: ["Inquiries"],
        summary: "Contact a property owner",
        description: "Protected by auth, a 5-per-10-minute rate limit, a honeypot field, link filtering, a 20/day cap and a DB unique constraint (one inquiry per user per property).",
        security: secured,
        requestBody: jsonBody(ref("InquiryInput")),
        responses: { 201: { description: "Inquiry sent" }, ...errors(400, 401, 404, 409, 422, 429) },
      },
    },
    "/inquiries/received": {
      get: { tags: ["Inquiries"], summary: "Inquiries received on my listings", security: secured, parameters: pageParams, responses: { 200: { description: "Page of leads" }, ...errors(401) } },
    },
    "/inquiries/sent": {
      get: { tags: ["Inquiries"], summary: "Inquiries I have sent", security: secured, parameters: pageParams, responses: { 200: { description: "Page of inquiries" }, ...errors(401) } },
    },
  },
};
