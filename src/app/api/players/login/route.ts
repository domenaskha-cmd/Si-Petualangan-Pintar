import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { missionProgress, players } from "@/db/schema";
import {
  attachMissionsToPlayer,
  normalizePlayerName,
} from "@/lib/playerService";
import { PLAYER_SPAWN } from "@/data/levels";
import { getAvatarPreset } from "@/data/avatars";
import { apiErrorResponse, isUniqueViolation } from "@/lib/apiError";

const loginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 huruf ya!")
    .max(60, "Nama terlalu panjang (maksimal 60 huruf)!"),
  grade: z
    .number({ message: "Kelas harus berupa angka 1 sampai 6." })
    .int("Kelas harus berupa angka bulat 1 sampai 6.")
    .min(1, "Kelas paling kecil 1.")
    .max(6, "Kelas paling besar 6."),
  mode: z.enum(["auto", "continue", "reset"]).optional().default("auto"),
  avatarId: z
    .enum(["boy_1", "boy_2", "boy_3", "girl_1", "girl_2", "girl_3"])
    .default("boy_2"),
  musicMuted: z.boolean().optional().default(false),
  soundMuted: z.boolean().optional().default(false),
});

export async function POST(req: NextRequest) {
  try {
    // 1) Parse & validate the request body first, so a typo in the form never
    //    depends on the database and always gets a specific message.
    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch (err) {
      console.error("[api:POST /api/players/login] body bukan JSON valid:", err);
      return NextResponse.json(
        { error: "Data yang dikirim tidak bisa dibaca. Coba muat ulang halaman.", code: "BAD_JSON" },
        { status: 400 }
      );
    }

    const parsed = loginSchema.safeParse(rawBody);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message ?? "Data login tidak valid.";
      console.warn("[api:POST /api/players/login] validasi gagal:", parsed.error.issues);
      return NextResponse.json({ error: message, code: "VALIDATION_ERROR" }, { status: 400 });
    }

    const { display, key } = normalizePlayerName(parsed.data.name);
    if (display.length < 2) {
      return NextResponse.json(
        { error: "Nama minimal 2 huruf ya. Tulis nama lengkapmu dulu.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const grade = parsed.data.grade;
    const mode = parsed.data.mode;
    const avatarId = parsed.data.avatarId;

    // 2) Make sure the database is reachable and the tables exist. If this
    //    fails, apiErrorResponse() logs the real error and explains it.
    await ensureDatabaseReady();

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
            ...getAvatarPreset(avatarId).defaultConfig,
            avatarConfigured: false,
            currentLevel: grade,
            highestUnlockedLevel: grade,
            coins: 0,
            stars: 0,
            collectedBonusCoins: [],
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

      // Keep saved progress; allow a higher grade to unlock more worlds.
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

    // 3) Brand new player.
    try {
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
          ...getAvatarPreset(avatarId).defaultConfig,
          musicMuted: parsed.data.musicMuted,
          soundMuted: parsed.data.soundMuted,
          avatarConfigured: false,
          lastX: PLAYER_SPAWN.x,
          lastY: PLAYER_SPAWN.y,
          lastZ: PLAYER_SPAWN.z,
        })
        .returning();

      const profile = await attachMissionsToPlayer(created);
      return NextResponse.json({ isReturning: false, player: profile }, { status: 201 });
    } catch (insertErr) {
      // Two clicks at the same time can race on the unique name index.
      // Treat it as a normal "welcome back" instead of an error.
      if (isUniqueViolation(insertErr)) {
        console.warn(
          "[api:POST /api/players/login] nama sudah tersimpan (race), memuat profil yang ada:",
          display
        );
        const again = await db
          .select()
          .from(players)
          .where(eq(players.nameKey, key))
          .limit(1);
        if (again[0]) {
          const profile = await attachMissionsToPlayer(again[0]);
          return NextResponse.json({ isReturning: true, player: profile });
        }
      }
      throw insertErr;
    }
  } catch (err) {
    return apiErrorResponse(
      "POST /api/players/login",
      err,
      "Profil belum bisa disimpan ke penyimpanan online. Periksa pengaturan database di server, lalu coba lagi."
    );
  }
}
