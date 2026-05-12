// Auth middleware helpers.
// Used by API route handlers to verify sessions and enforce roles.
import { NextResponse } from "next/server";
import pool from "@/lib/db";

/**
 * Reads the session_id cookie, validates it against the DB,
 * and returns { user } if valid, or null if not.
 *
 * @param {Request} request
 * @returns {Promise<{ user: object }|null>}
 */
export async function getSession(request) {
  const sessionId = request.cookies.get("session_id")?.value;
  if (!sessionId) return null;

  try {
    const result = await pool.query(
      `SELECT s.id AS session_id, s.expires_at,
              u.id, u.email, u.first_name, u.last_name, u.role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.id = $1 AND s.expires_at > NOW()`,
      [sessionId]
    );

    if (result.rows.length === 0) return null;

    const row = result.rows[0];
    return {
      user: {
        id: row.id,
        email: row.email,
        firstName: row.first_name,
        lastName: row.last_name,
        role: row.role,
      },
    };
  } catch {
    return null;
  }
}

/**
 * Returns a 401 response if no valid session exists.
 * Otherwise returns null (meaning "proceed").
 *
 * Usage in a route handler:
 *   const deny = await requireAuth(request);
 *   if (deny) return deny;
 *
 * @param {Request} request
 * @returns {Promise<NextResponse|null>}
 */
export async function requireAuth(request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
  return null;
}

/**
 * Returns a 401/403 response if the user doesn't have the required role.
 * Returns { session } on success so the caller can use the user data.
 *
 * Usage:
 *   const { deny, session } = await requireRole(request, "admin");
 *   if (deny) return deny;
 *   // session.user is available here
 *
 * @param {Request} request
 * @param {string} role - "admin" | "user"
 * @returns {Promise<{ deny: NextResponse|null, session: object|null }>}
 */
export async function requireRole(request, role) {
  const session = await getSession(request);
  if (!session) {
    return {
      deny: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
      session: null,
    };
  }
  if (session.user.role !== role) {
    return {
      deny: NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      ),
      session: null,
    };
  }
  return { deny: null, session };
}
