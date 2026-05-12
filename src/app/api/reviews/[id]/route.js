// DELETE /api/reviews/[id]  — delete a review (admin only)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function DELETE(request, { params }) {
  const { deny } = await requireRole(request, "admin");
  if (deny) return deny;

  try {
    const { id } = await params;
    const result = await pool.query(
      "DELETE FROM reviews WHERE id = $1 RETURNING id, name",
      [parseInt(id)]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({ deleted: result.rows[0] });
  } catch (err) {
    console.error("[DELETE /api/reviews/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
