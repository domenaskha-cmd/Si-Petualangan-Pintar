import { NextResponse } from "next/server";
import { listRecentPlayers } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureDatabaseReady();
    const recent = await listRecentPlayers(6);
    return NextResponse.json({ players: recent });
  } catch (err) {
    return apiErrorResponse("GET /api/players/recent", err, "Gagal memuat daftar pemain tersimpan.");
  }
}
