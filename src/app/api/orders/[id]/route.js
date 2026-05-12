// GET /api/orders/[id]  — get one order (admin or owner)
// PUT /api/orders/[id]  — update order status (admin only)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSession, requireRole } from "@/lib/auth";

// ── GET /api/orders/[id] ────────────────────────────────────────────────────
// Requires: auth. Admin sees any order; user sees only their own.
export async function GET(request, { params }) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const result = isNaN(id)
      ? await pool.query("SELECT * FROM orders WHERE order_id = $1", [id])
      : await pool.query("SELECT * FROM orders WHERE id = $1", [parseInt(id)]);

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const order = result.rows[0];

    // Users can only view their own orders
    if (session.user.role !== "admin" && order.user_id !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(order);
  } catch (err) {
    console.error("[GET /api/orders/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// ── PUT /api/orders/[id] ────────────────────────────────────────────────────
// Requires: admin role
// Body: { status: "pending" | "processing" | "shipped" | "delivered" | "cancelled" }
export async function PUT(request, { params }) {
  const { deny } = await requireRole(request, "admin");
  if (deny) return deny;

  try {
    const { id } = await params;
    const { status } = await request.json();

    const allowed = ["pending", "processing", "shipped", "delivered", "cancelled"];
    if (!status || !allowed.includes(status)) {
      return NextResponse.json(
        { error: `status must be one of: ${allowed.join(", ")}` },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "UPDATE orders SET status = $1 WHERE id = $2 RETURNING *",
      [status, parseInt(id)]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(result.rows[0]);
  } catch (err) {
    console.error("[PUT /api/orders/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
