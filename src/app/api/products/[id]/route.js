// GET /api/products/[id]  — get one product (public)
// PUT /api/products/[id]  — update a product (admin only)
// DELETE /api/products/[id]  — delete a product (admin only)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireRole } from "@/lib/auth";

// ── GET /api/products/[id] ──────────────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const result = await pool.query(
      "SELECT * FROM products WHERE id = $1",
      [parseInt(id)]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("[GET /api/products/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── PUT /api/products/[id] ──────────────────────────────────────────────────
// Requires: admin role
export async function PUT(request, { params }) {
  const { deny } = await requireRole(request, "admin");
  if (deny) return deny;

  try {
    const { id } = await params;
    const body = await request.json();

    const allowedFields = [
      "slug", "brand", "name", "name_mn", "description",
      "price", "original_price", "image", "badge",
      "rating", "reviews_count", "category", "category_mn",
      "tags", "in_stock",
    ];

    const updates = [];
    const values = [];
    let idx = 1;

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates.push(`${field} = $${idx++}`);
        values.push(body[field]);
      }
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 });
    }

    values.push(parseInt(id));

    const result = await pool.query(
      `UPDATE products SET ${updates.join(", ")} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("[PUT /api/products/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── DELETE /api/products/[id] ───────────────────────────────────────────────
// Requires: admin role
export async function DELETE(request, { params }) {
  const { deny } = await requireRole(request, "admin");
  if (deny) return deny;

  try {
    const { id } = await params;
    const result = await pool.query(
      "DELETE FROM products WHERE id = $1 RETURNING id, name",
      [parseInt(id)]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: result.rows[0] });
  } catch (err) {
    console.error("[DELETE /api/products/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
