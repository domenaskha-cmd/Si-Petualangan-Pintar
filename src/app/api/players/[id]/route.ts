import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import { loadFullPlayerProfile } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    const playerId = Number(id);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      return NextResponse.json({ error: "ID pemain tidak valid." }, { status: 400 });
    }

    const profile = await loadFullPlayerProfile(playerId);
    if (!profile) {
      return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ player: profile });
  } catch (err) {
    return apiErrorResponse("GET /api/players/[id]", err, "Gagal memuat data pemain.");
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    const playerId = Number(id);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      return NextResponse.json({ error: "ID pemain tidak valid." }, { status: 400 });
    }

    const deleted = await db
      .delete(players)
      .where(eq(players.id, playerId))
      .returning({ id: players.id });

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id: playerId });
  } catch (err) {
    return apiErrorResponse("DELETE /api/players/[id]", err, "Gagal menghapus profil pemain.");
  }
}
