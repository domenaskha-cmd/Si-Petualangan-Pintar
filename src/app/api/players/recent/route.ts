import { NextResponse } from "next/server";
import { listRecentPlayers } from "@/lib/playerService";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const recent = await listRecentPlayers(6);
    return NextResponse.json({ players: recent });
  } catch (err) {
    console.error("GET /api/players/recent error:", err);
    return NextResponse.json(
      { error: "Gagal memuat daftar pemain tersimpan." },
      { status: 500 }
    );
  }
}
