import { NextRequest, NextResponse } from "next/server";
import { findPlayerSummaryByName } from "@/lib/playerService";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const name = req.nextUrl.searchParams.get("name") ?? "";
    if (name.trim().length < 2) {
      return NextResponse.json({ exists: false, player: null });
    }
    const player = await findPlayerSummaryByName(name);
    return NextResponse.json({ exists: Boolean(player), player });
  } catch (err) {
    console.error("GET /api/players/lookup error:", err);
    return NextResponse.json(
      { error: "Gagal memeriksa nama pemain." },
      { status: 500 }
    );
  }
}
