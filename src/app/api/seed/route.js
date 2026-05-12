// GET /api/seed?secret=YOUR_SECRET — Creates tables and inserts seed data.
// Protected by SEED_SECRET env var. Never call this without the secret in production.
import { NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed";

export async function GET(request) {
  // Require a secret key to prevent public access
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret");
  const expected = process.env.SEED_SECRET || process.env.SESSION_SECRET?.slice(0, 16);

  if (!secret || secret !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await seedDatabase();
    return NextResponse.json(result);
  } catch (err) {
    console.error("[SEED ERROR]", err.message);
    return NextResponse.json(
      { error: err.message },
      { status: 500 }
    );
  }
}
