import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";

const DAILY_INQUIRY_CAP = 20;
const LINK_PATTERN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|click|biz)\b)/gi;

interface CreateInquiryInput {
  propertyId: number;
  sender: { id: number; email: string };
  name: string;
  phone: string;
  message: string;
}

/**
 * Spam / duplicate protection layers (cheapest first):
 *  1. route level: auth required + per-user rate limit (5 / 10 min) + honeypot field (controller)
 *  2. here: owners can't inquire on their own listing, max 1 link per message,
 *     max 20 inquiries / user / 24h
 *  3. database: UNIQUE (property_id, sender_id) and UNIQUE (property_id, email) -> duplicates impossible
 *     even under concurrent requests (we rely on the constraint, not a check-then-insert race)
 */
export async function createInquiry(input: CreateInquiryInput) {
  const { rows } = await pool.query<{ owner_id: number }>("SELECT owner_id FROM properties WHERE id = $1", [
    input.propertyId,
  ]);
  if (!rows[0]) throw ApiError.notFound("Property not found");
  if (rows[0].owner_id === input.sender.id) {
    throw ApiError.badRequest("You cannot send an inquiry on your own listing");
  }

  if ((input.message.match(LINK_PATTERN) ?? []).length > 1) {
    throw new ApiError(422, "Please remove links from your message", [
      { field: "message", message: "Messages with multiple links are not allowed" },
    ]);
  }

  const recent = await pool.query<{ count: number }>(
    "SELECT COUNT(*)::int AS count FROM inquiries WHERE sender_id = $1 AND created_at > NOW() - INTERVAL '24 hours'",
    [input.sender.id]
  );
  if (recent.rows[0].count >= DAILY_INQUIRY_CAP) {
    throw new ApiError(429, "Daily inquiry limit reached. Please try again tomorrow.");
  }

  try {
    const result = await pool.query(
      `INSERT INTO inquiries (property_id, sender_id, name, email, phone, message)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, property_id, name, email, phone, message, created_at`,
      [input.propertyId, input.sender.id, input.name, input.sender.email, input.phone, input.message]
    );
    return result.rows[0];
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      throw ApiError.conflict("You have already contacted the owner of this property");
    }
    throw err;
  }
}

async function paged(sql: string, countSql: string, userId: number, page: number, limit: number) {
  const [rowsRes, countRes] = await Promise.all([
    pool.query(sql, [userId, limit, (page - 1) * limit]),
    pool.query<{ total: number }>(countSql, [userId]),
  ]);
  const total = countRes.rows[0].total;
  return {
    data: rowsRes.rows,
    meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** Leads for the listings I own. */
export function listReceived(ownerId: number, page: number, limit: number) {
  return paged(
    `SELECT i.id, i.name, i.email, i.phone, i.message, i.created_at,
            p.id AS property_id, p.title AS property_title, p.city AS property_city
       FROM inquiries i
       JOIN properties p ON p.id = i.property_id
      WHERE p.owner_id = $1
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT $2 OFFSET $3`,
    `SELECT COUNT(*)::int AS total FROM inquiries i JOIN properties p ON p.id = i.property_id WHERE p.owner_id = $1`,
    ownerId,
    page,
    limit
  );
}

/** Inquiries I have sent. */
export function listSent(senderId: number, page: number, limit: number) {
  return paged(
    `SELECT i.id, i.message, i.created_at,
            p.id AS property_id, p.title AS property_title, p.city AS property_city,
            u.name AS owner_name
       FROM inquiries i
       JOIN properties p ON p.id = i.property_id
       JOIN users u ON u.id = p.owner_id
      WHERE i.sender_id = $1
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT $2 OFFSET $3`,
    "SELECT COUNT(*)::int AS total FROM inquiries WHERE sender_id = $1",
    senderId,
    page,
    limit
  );
}
