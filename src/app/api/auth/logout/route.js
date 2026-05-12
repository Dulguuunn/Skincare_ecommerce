// POST /api/auth/logout
// Deletes session from DB and clears cookie.
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function POST(request) {
  try {
    const sessionId = request.cookies.get("session_id")?.value;

    if (sessionId) {
      await pool.query("DELETE FROM sessions WHERE id = $1", [sessionId]);
    }

    const response = NextResponse.json(
      { message: "Logged out successfully" },
      { status: 200 }
    );

    // Clear the cookie
    response.cookies.set("session_id", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      expires: new Date(0),
      path: "/",
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/logout]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
