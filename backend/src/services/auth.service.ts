import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  created_at: string;
}

interface UserRow extends PublicUser {
  password_hash: string;
}

const USER_COLUMNS = "id, name, email, phone, role, created_at";
const BCRYPT_ROUNDS = 10;
// compared against when the email doesn't exist so login timing doesn't reveal registered emails
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

export interface Session {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

async function createSession(user: PublicUser): Promise<Session> {
  const accessToken = signAccessToken({ id: user.id, email: user.email });
  const refreshToken = signRefreshToken(user.id);
  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 || ' days')::interval)`,
    [user.id, hashToken(refreshToken), String(env.refreshTtlDays)]
  );
  return { user, accessToken, refreshToken };
}

export async function registerUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
}): Promise<Session> {
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  try {
    const { rows } = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, phone, role, password_hash)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${USER_COLUMNS}`,
      [input.name, input.email, input.phone, input.role, passwordHash]
    );
    return createSession(rows[0]);
  } catch (err) {
    if ((err as { code?: string }).code === "23505") {
      throw ApiError.conflict("An account with this email already exists");
    }
    throw err;
  }
}

export async function loginUser(email: string, password: string): Promise<Session> {
  const { rows } = await pool.query<UserRow>(
    `SELECT ${USER_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email]
  );
  const row = rows[0];
  const valid = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  if (!row || !valid) throw ApiError.unauthorized("Invalid email or password");

  // opportunistic cleanup of expired tokens
  void pool.query("DELETE FROM refresh_tokens WHERE expires_at < NOW() - INTERVAL '1 day'").catch(() => undefined);

  const { password_hash: _omit, ...user } = row;
  return createSession(user);
}

/** Rotation: the presented refresh token is revoked and a brand new pair is issued. */
export async function refreshSession(refreshToken: string | undefined): Promise<Session> {
  if (!refreshToken) throw ApiError.unauthorized("Missing refresh token");

  let userId: number;
  try {
    userId = verifyRefreshToken(refreshToken).userId;
  } catch {
    throw ApiError.unauthorized("Invalid or expired refresh token");
  }

  // atomic revoke: only one concurrent request can consume a given token
  const { rowCount } = await pool.query(
    `UPDATE refresh_tokens
        SET revoked_at = NOW()
      WHERE token_hash = $1 AND user_id = $2 AND revoked_at IS NULL AND expires_at > NOW()`,
    [hashToken(refreshToken), userId]
  );
  if (!rowCount) throw ApiError.unauthorized("Refresh token is no longer valid");

  const { rows } = await pool.query<PublicUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [userId]);
  if (!rows[0]) throw ApiError.unauthorized("User no longer exists");
  return createSession(rows[0]);
}

export async function logoutUser(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  await pool.query(
    "UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL",
    [hashToken(refreshToken)]
  );
}

export async function getUserById(id: number): Promise<PublicUser> {
  const { rows } = await pool.query<PublicUser>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
  if (!rows[0]) throw ApiError.notFound("User not found");
  return rows[0];
}
