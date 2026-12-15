import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { players } from "@/db/schema";
import { attachMissionsToPlayer } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

const saveSchema = z.object({
  currentLevel: z.number().int().min(1).max(6).optional(),
  grade: z.number().int().min(1).max(6).optional(),
  lastX: z.number().min(-120).max(120).optional(),
  lastY: z.number().min(-10).max(50).optional(),
  lastZ: z.number().min(-120).max(120).optional(),
  soundMuted: z.boolean().optional(),
  musicMuted: z.boolean().optional(),
  collectCoinKey: z
    .string()
    .regex(/^L[1-6]_c([1-9]|1[0-2])$/)
    .optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDatabaseReady();
    const { id } = await context.params;
    const playerId = Number(id);
    if (!Number.isInteger(playerId) || playerId <= 0) {
      return NextResponse.json({ error: "ID pemain tidak valid." }, { status: 400 });
    }

    const body = await req.json();
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data save tidak valid." },
        { status: 400 }
      );
    }

    const existingRows = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    const existing = existingRows[0];
    if (!existing) {
      return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
    }

    const updateData: Partial<typeof players.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (parsed.data.currentLevel !== undefined) {
      updateData.currentLevel = parsed.data.currentLevel;
      if (parsed.data.currentLevel > existing.highestUnlockedLevel) {
        updateData.highestUnlockedLevel = parsed.data.currentLevel;
      }
    }
    if (parsed.data.grade !== undefined) {
      updateData.grade = parsed.data.grade;
    }
    if (parsed.data.lastX !== undefined) updateData.lastX = parsed.data.lastX;
    if (parsed.data.lastY !== undefined) updateData.lastY = parsed.data.lastY;
    if (parsed.data.lastZ !== undefined) updateData.lastZ = parsed.data.lastZ;
    if (parsed.data.soundMuted !== undefined) {
      updateData.soundMuted = parsed.data.soundMuted;
    }
    if (parsed.data.musicMuted !== undefined) {
      updateData.musicMuted = parsed.data.musicMuted;
    }

    let bonusCoinAdded = 0;
    if (parsed.data.collectCoinKey) {
      const currentList = Array.isArray(existing.collectedBonusCoins)
        ? existing.collectedBonusCoins
        : [];
      if (!currentList.includes(parsed.data.collectCoinKey)) {
        updateData.collectedBonusCoins = [...currentList, parsed.data.collectCoinKey];
        bonusCoinAdded = 15;
        updateData.coins = existing.coins + bonusCoinAdded;
      }
    }

    const [updated] = await db
      .update(players)
      .set(updateData)
      .where(eq(players.id, playerId))
      .returning();

    const profile = await attachMissionsToPlayer(updated);
    return NextResponse.json({
      saved: true,
      bonusCoinAdded,
      player: profile,
    });
  } catch (err) {
    return apiErrorResponse("PATCH /api/players/[id]/save", err, "Gagal menyimpan progress game.");
  }
}
