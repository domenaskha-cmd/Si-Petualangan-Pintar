import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { missionProgress, players } from "@/db/schema";
import {
  attachMissionsToPlayer,
  normalizePlayerName,
} from "@/lib/playerService";
import { PLAYER_SPAWN } from "@/data/levels";
import { getAvatarPreset } from "@/data/avatars";

const loginSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 huruf ya!").max(60, "Nama terlalu panjang!"),
  grade: z.number().int().min(1).max(6).default(1),
  mode: z.enum(["auto", "continue", "reset"]).optional().default("auto"),
  avatarId: z.enum(["boy_1", "boy_2", "boy_3", "girl_1", "girl_2", "girl_3"]).default("boy_2"),
  musicMuted: z.boolean().default(false),
  soundMuted: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." },
        { status: 400 }
      );
    }

    const { display, key } = normalizePlayerName(parsed.data.name);
    if (display.length < 2) {
      return NextResponse.json(
        { error: "Yuk tulis nama lengkap minimal 2 huruf!" },
        { status: 400 }
      );
    }

    const grade = parsed.data.grade;
    const mode = parsed.data.mode;

    const existingRows = await db
      .select()
      .from(players)
      .where(eq(players.nameKey, key))
      .limit(1);

    const existing = existingRows[0];

    if (existing) {
      if (mode === "reset") {
        await db
          .delete(missionProgress)
          .where(eq(missionProgress.playerId, existing.id));

        const [updated] = await db
          .update(players)
          .set({
            name: display,
            grade,
            currentLevel: grade,
            highestUnlockedLevel: grade,
            coins: 0,
            stars: 0,
            collectedBonusCoins: [],
            avatarConfigured: false,
            lastX: PLAYER_SPAWN.x,
            lastY: PLAYER_SPAWN.y,
            lastZ: PLAYER_SPAWN.z,
            updatedAt: new Date(),
          })
          .where(eq(players.id, existing.id))
          .returning();

        const profile = await attachMissionsToPlayer(updated);
        return NextResponse.json({ isReturning: false, player: profile });
      }

      // Preserve saved level/coins/stars/avatar; if player selected a higher grade update unlocked nicely
      const newHighest = Math.max(existing.highestUnlockedLevel, grade);
      const [touched] = await db
        .update(players)
        .set({
          highestUnlockedLevel: newHighest,
          updatedAt: new Date(),
        })
        .where(eq(players.id, existing.id))
        .returning();

      const profile = await attachMissionsToPlayer(touched);
      return NextResponse.json({ isReturning: true, player: profile });
    }

    // Create brand new player
    const [created] = await db
      .insert(players)
      .values({
        name: display,
        nameKey: key,
        grade,
        currentLevel: grade,
        highestUnlockedLevel: grade,
        coins: 0,
        stars: 0,
        collectedBonusCoins: [],
        ...getAvatarPreset(parsed.data.avatarId).defaultConfig,
        musicMuted: parsed.data.musicMuted,
        soundMuted: parsed.data.soundMuted,
        avatarConfigured: false,
        lastX: PLAYER_SPAWN.x,
        lastY: PLAYER_SPAWN.y,
        lastZ: PLAYER_SPAWN.z,
      })
      .returning();

    const profile = await attachMissionsToPlayer(created);
    return NextResponse.json(
      { isReturning: false, player: profile },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/players/login error:", err);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat masuk ke game." },
      { status: 500 }
    );
  }
}
