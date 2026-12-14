import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { players } from "@/db/schema";
import { loadFullPlayerProfile } from "@/lib/playerService";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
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
    console.error("GET /api/players/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal memuat data pemain." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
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
    console.error("DELETE /api/players/[id] error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus profil pemain." },
      { status: 500 }
    );
  }
}
