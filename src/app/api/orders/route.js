// GET  /api/orders  — list orders (admin sees all; user sees own)
// POST /api/orders  — place a new order (requires auth)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSession } from "@/lib/auth";

// ── GET /api/orders ─────────────────────────────────────────────────────────
// Requires: auth
// Query params:
//   status = pending | processing | shipped | delivered | cancelled
//   page   = page number (default 1)
//   limit  = items per page (default 20, max 50)
export async function GET(request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);

  const status = searchParams.get("status");
  const page   = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit  = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20")));
  const offset = (page - 1) * limit;

  try {
    const conditions = [];
    const values = [];
    let idx = 1;

    // Regular users see only their own orders
    if (session.user.role !== "admin") {
      conditions.push(`user_id = $${idx++}`);
      values.push(session.user.id);
    }

    if (status) {
      conditions.push(`status = $${idx++}`);
      values.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM orders ${where}`,
      values
    );
    const total = parseInt(countResult.rows[0].count);

    const dataResult = await pool.query(
      `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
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
    console.error("[GET /api/orders]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── POST /api/orders ────────────────────────────────────────────────────────
// Requires: auth (any logged-in user can place an order)
// Body (JSON):
//   address*         = { firstName, lastName, phone, email, district, khoroo, detail }
//   items*           = [{ id, name, price, quantity, image }, ...]
//   subtotal*        = number
//   shipping_fee*    = number
//   total*           = number
//   delivery_method  = standard | express | free
export async function POST(request) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { address, items, subtotal, shipping_fee, total, delivery_method } = body;

    if (!address || !items || !subtotal || total === undefined) {
      return NextResponse.json(
        { error: "address, items, subtotal, total are required" },
        { status: 400 }
      );
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "items must be a non-empty array" },
        { status: 400 }
      );
    }

    const orderId = `#AUR-${Math.floor(10000 + Math.random() * 90000)}`;
    const customerName = `${address.firstName} ${address.lastName}`.trim();

    const result = await pool.query(
      `INSERT INTO orders
         (order_id, user_id, customer_name, customer_email, customer_phone,
          address, items, subtotal, shipping_fee, total, delivery_method, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'pending')
       RETURNING *`,
      [
        orderId,
        session.user.id,
        customerName,
        address.email ?? null,
        address.phone ?? null,
        JSON.stringify(address),
        JSON.stringify(items),
        subtotal,
        shipping_fee ?? 0,
        total,
        delivery_method ?? "standard",
      ]
    );

    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (err) {
    console.error("[POST /api/orders]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
