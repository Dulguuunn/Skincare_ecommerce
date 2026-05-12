// GET /api/seed — Creates tables and inserts seed data.
// Visit http://localhost:3000/api/seed once after starting the server.
import { NextResponse } from "next/server";
import { seedDatabase } from "@/lib/seed";

export async function GET() {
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
