// GET  /api/products  — list with filter, sort, pagination (public)
// POST /api/products  — create a new product (admin only)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireRole } from "@/lib/auth";

// ── GET /api/products ───────────────────────────────────────────────────────
// Query params:
//   cat    = category key (serum, mask, ...)
//   brand  = brand name (COSRX, CeraVe, ...)
//   q      = free text search
//   sale   = "1" → only discounted items
//   sort   = featured | price-asc | price-desc | rating | newest
//   page   = page number (default 1)
//   limit  = items per page (default 12, max 50)
export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const cat   = searchParams.get("cat");
  const brand = searchParams.get("brand");
  const q     = searchParams.get("q");
  const sale  = searchParams.get("sale");
  const sort  = searchParams.get("sort") || "featured";
  const page  = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "12")));
  const offset = (page - 1) * limit;

  try {
    const conditions = [];
    const values = [];
    let idx = 1;

    if (cat) {
      conditions.push(`category = $${idx++}`);
      values.push(cat);
    }
    if (brand) {
      conditions.push(`brand ILIKE $${idx++}`);
      values.push(brand);
    }
    if (q) {
      conditions.push(
        `(name_mn ILIKE $${idx} OR name ILIKE $${idx} OR brand ILIKE $${idx} OR category_mn ILIKE $${idx})`
      );
      values.push(`%${q}%`);
      idx++;
    }
    if (sale === "1") {
      conditions.push(`original_price IS NOT NULL`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const orderBy = {
      "price-asc":  "ORDER BY price ASC",
      "price-desc": "ORDER BY price DESC",
      "rating":     "ORDER BY rating DESC",
      "newest":     "ORDER BY created_at DESC",
      "featured":   "ORDER BY id ASC",
    }[sort] || "ORDER BY id ASC";

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM products ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await pool.query(
      `SELECT * FROM products ${where} ${orderBy} LIMIT $${idx} OFFSET $${idx + 1}`,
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
    console.error("[GET /api/products]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── POST /api/products ──────────────────────────────────────────────────────
// Requires: admin role
// Body (JSON):
//   slug*, brand*, name*, name_mn*, price*, category* (required)
//   description, original_price, image, badge, rating, category_mn, tags, in_stock
export async function POST(request) {
  const { deny } = await requireRole(request, "admin");
  if (deny) return deny;

  try {
    const body = await request.json();
    const {
      slug, brand, name, name_mn, description,
      price, original_price, image, badge,
      rating, category, category_mn, tags, in_stock,
    } = body;

    if (!slug || !brand || !name || !price || !category) {
      return NextResponse.json(
        { error: "slug, brand, name, price, category are required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO products
         (slug, brand, name, name_mn, description, price, original_price,
          image, badge, rating, category, category_mn, tags, in_stock)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [
        slug, brand, name, name_mn ?? name, description ?? null,
        price, original_price ?? null, image ?? null, badge ?? null,
        rating ?? 0, category, category_mn ?? category,
        tags ?? [], in_stock ?? true,
      ]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    console.error("[POST /api/products]", err.message);
    if (err.code === "23505") {
      return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
