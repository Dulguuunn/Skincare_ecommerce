// GET /api/auth/me
// Returns the currently logged-in user from session cookie.
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET(request) {
  try {
    const session = await getSession(request);

    if (!session) {
      return NextResponse.json({ data: null }, { status: 200 });
    }

    return NextResponse.json({ data: session.user }, { status: 200 });
  } catch (err) {
    console.error("[GET /api/auth/me]", err.message);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
