import { NextResponse } from "next/server";
import { initDb } from "@/lib/db";

export async function GET() {
  try {
    await initDb();
    return NextResponse.json({
      success: true,
      dbAvailable: true,
      message: "PostgreSQL database initialized successfully."
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, dbAvailable: false, error: err.message }, { status: 503 });
  }
}
export async function POST() {
  try {
    await initDb();
    return NextResponse.json({
      success: true,
      dbAvailable: true,
      message: "PostgreSQL database initialized successfully."
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, dbAvailable: false, error: err.message }, { status: 503 });
  }
}
