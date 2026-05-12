// GET    /api/reviews  — list with filter and pagination (public)
// POST   /api/reviews  — submit a new review (requires auth)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSession } from "@/lib/auth";

// ── GET /api/reviews ────────────────────────────────────────────────────────
// Query params:
//   product_id = filter by product ID
//   rating     = filter by exact star count (1-5)
//   page       = page number (default 1)
//   limit      = items per page (default 10, max 50)
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const product_id = searchParams.get("product_id");
  const rating     = searchParams.get("rating");
  const page       = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit      = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "10")));
  const offset     = (page - 1) * limit;

  try {
    const conditions = [];
    const values = [];
    let idx = 1;

    if (product_id) {
      conditions.push(`product_id = $${idx++}`);
      values.push(parseInt(product_id));
    }
    if (rating) {
      conditions.push(`rating = $${idx++}`);
      values.push(parseInt(rating));
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM reviews ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await pool.query(
      `SELECT * FROM reviews ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
      [...values, limit, offset]
    );

    return NextResponse.json({
      data: dataResult.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (err) {
    console.error("[GET /api/reviews]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── POST /api/reviews ───────────────────────────────────────────────────────
// Requires: auth (logged-in user)
// Body (JSON):
//   product_name*, rating* (1-5), text* (required)
//   product_id (optional)
export async function POST(request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { product_name, product_id, rating, text } = body;

    // Use the logged-in user's name automatically
    const name = `${session.user.firstName} ${session.user.lastName}`.trim();

    if (!product_name || !rating || !text) {
      return NextResponse.json(
        { error: "product_name, rating, text are required" },
        { status: 400 }
      );
    }
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO reviews (name, product_name, product_id, user_id, rating, text)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, product_name, product_id ?? null, session.user.id, parseInt(rating), text]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    console.error("[POST /api/reviews]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
