// DELETE /api/reviews/[id]  — delete a review (owner or admin)
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function DELETE(request, { params }) {
  const session = await getSession(request);
  if (!session) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;

    // Fetch the review first to check ownership
    const existing = await pool.query(
      "SELECT id, user_id FROM reviews WHERE id = $1",
      [parseInt(id)]
    );

    if (existing.rows.length === 0) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    const review = existing.rows[0];

    // Only the review author or an admin may delete
    if (session.user.role !== "admin" && review.user_id !== session.user.id) {
      return NextResponse.json(
        { error: "Forbidden: you can only delete your own reviews" },
        { status: 403 }
      );
    }

    const result = await pool.query(
      "DELETE FROM reviews WHERE id = $1 RETURNING id",
      [parseInt(id)]
    );

    return NextResponse.json({ deleted: result.rows[0] });
  } catch (err) {
    console.error("[DELETE /api/reviews/[id]]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
