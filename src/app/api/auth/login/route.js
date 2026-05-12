// POST /api/auth/login
// Body: { email, password }
// Sets HttpOnly session cookie on success.
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import pool from "@/lib/db";

// ── In-memory brute-force tracker ─────────────────────────────────────────────
// Map<email, { count: number, lockedUntil: number|null }>
const loginAttempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

function getAttemptRecord(email) {
  if (!loginAttempts.has(email)) {
    loginAttempts.set(email, { count: 0, lockedUntil: null });
  }
  return loginAttempts.get(email);
}

function isLocked(record) {
  if (!record.lockedUntil) return false;
  if (Date.now() > record.lockedUntil) {
    // Lock expired — reset
    record.count = 0;
    record.lockedUntil = null;
    return false;
  }
  return true;
}

function recordFailedAttempt(email) {
  const record = getAttemptRecord(email);
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.lockedUntil = Date.now() + LOCK_DURATION_MS;
  }
}

function resetAttempts(email) {
  loginAttempts.delete(email);
}

// ── POST /api/auth/login ───────────────────────────────────────────────────────
export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "email and password are required" },
        { status: 400 }
      );
    }

    const normalEmail = email.toLowerCase().trim();
    const record = getAttemptRecord(normalEmail);

    // ── Brute-force check ────────────────────────────────────────────────────
    if (isLocked(record)) {
      const remainingMs = record.lockedUntil - Date.now();
      const remainingMin = Math.ceil(remainingMs / 60000);
      return NextResponse.json(
        {
          error: `Too many failed attempts. Try again in ${remainingMin} minute(s).`,
          lockedUntil: record.lockedUntil,
        },
        { status: 429 }
      );
    }

    // ── Find user ────────────────────────────────────────────────────────────
    const userResult = await pool.query(
      "SELECT * FROM users WHERE email = $1",
      [normalEmail]
    );

    if (userResult.rows.length === 0) {
      recordFailedAttempt(normalEmail);
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const user = userResult.rows[0];

    // ── Verify password ──────────────────────────────────────────────────────
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      recordFailedAttempt(normalEmail);
      const remaining = MAX_ATTEMPTS - getAttemptRecord(normalEmail).count;
      return NextResponse.json(
        {
          error: `Invalid email or password. ${remaining > 0 ? `${remaining} attempt(s) remaining.` : "Account locked."}`,
        },
        { status: 401 }
      );
    }

    // ── Success: create session ──────────────────────────────────────────────
    resetAttempts(normalEmail);
    const sessionId = randomUUID();
    const expiresAt = new Date(
      Date.now() + parseInt(process.env.SESSION_EXPIRES_HOURS || "24") * 3600000
    );

    await pool.query(
      `INSERT INTO sessions (id, user_id, expires_at)
       VALUES ($1, $2, $3)`,
      [sessionId, user.id, expiresAt]
    );

    const response = NextResponse.json(
      {
        data: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
        },
        message: "Logged in successfully",
      },
      { status: 200 }
    );

    // Set HttpOnly cookie
    response.cookies.set("session_id", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: expiresAt,
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/login]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
