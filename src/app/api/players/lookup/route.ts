import { NextRequest, NextResponse } from "next/server";
import { findPlayerSummaryByName } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    await ensureDatabaseReady();
    const name = req.nextUrl.searchParams.get("name") ?? "";
    if (name.trim().length < 2) {
      return NextResponse.json({ exists: false, player: null });
    }
    const player = await findPlayerSummaryByName(name);
    return NextResponse.json({ exists: Boolean(player), player });
  } catch (err) {
    return apiErrorResponse("GET /api/players/lookup", err, "Gagal memeriksa nama pemain.");
  }
}
