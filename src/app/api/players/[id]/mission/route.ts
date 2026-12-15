import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { missionProgress, players } from "@/db/schema";
import { getMission } from "@/data/missions";
import { attachMissionsToPlayer } from "@/lib/playerService";
import { ensureDatabaseReady } from "@/db/bootstrap";
import { apiErrorResponse } from "@/lib/apiError";

const submitSchema = z.object({
  level: z.number().int().min(1).max(6),
  missionIndex: z.number().int().min(1).max(10),
  selectedIndex: z.number().int().min(0).max(3),
  sessionWrongAttempts: z.number().int().min(0).max(20).optional().default(0),
});

export async function POST(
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
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Jawaban tidak valid." },
        { status: 400 }
      );
    }

    const { level, missionIndex, selectedIndex, sessionWrongAttempts } = parsed.data;
    const mission = getMission(level, missionIndex);
    if (!mission) {
      return NextResponse.json({ error: "Misi tidak ditemukan." }, { status: 404 });
    }

    const playerRows = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    const player = playerRows[0];
    if (!player) {
      return NextResponse.json({ error: "Pemain tidak ditemukan." }, { status: 404 });
    }

    const existingRows = await db
      .select()
      .from(missionProgress)
      .where(
        and(
          eq(missionProgress.playerId, playerId),
          eq(missionProgress.level, level),
          eq(missionProgress.missionIndex, missionIndex)
        )
      )
      .limit(1);

    const existing = existingRows[0];
    const isCorrect = selectedIndex === mission.correctIndex;
    const alreadyCompleted = Boolean(existing?.completed);

    let earnedCoins = 0;
    let earnedStars = 0;
    let levelBonusCoins = 0;
    let levelCompleted = false;
    let nextLevelUnlocked: number | null = null;

    const totalAttempts = (existing?.attempts ?? 0) + 1;

    if (!isCorrect) {
      if (existing) {
        await db
          .update(missionProgress)
          .set({
            attempts: totalAttempts,
            updatedAt: new Date(),
          })
          .where(eq(missionProgress.id, existing.id));
      } else {
        await db.insert(missionProgress).values({
          playerId,
          level,
          missionIndex,
          completed: false,
          starsEarned: 0,
          coinsEarned: 0,
          attempts: 1,
          bestCorrectFirstTry: false,
        });
      }

      const [touched] = await db
        .update(players)
        .set({ updatedAt: new Date() })
        .where(eq(players.id, playerId))
        .returning();

      const profile = await attachMissionsToPlayer(touched);
      return NextResponse.json({
        correct: false,
        correctIndex: mission.correctIndex,
        explanation: mission.explanation,
        earnedCoins: 0,
        earnedStars: 0,
        alreadyCompleted,
        levelCompleted: false,
        levelBonusCoins: 0,
        nextLevelUnlocked: null,
        player: profile,
      });
    }

    // Correct answer! Compute stars (3 stars if 1st try, 2 stars if 1 wrong try, 1 star if 2+ wrong tries)
    const computedStars =
      sessionWrongAttempts === 0 ? 3 : sessionWrongAttempts === 1 ? 2 : 1;

    if (alreadyCompleted && existing) {
      // Allow upgrading stars if player replayed and got a better score!
      const starDiff = Math.max(0, computedStars - existing.starsEarned);
      earnedStars = starDiff;
      earnedCoins = 0;

      await db
        .update(missionProgress)
        .set({
          attempts: totalAttempts,
          starsEarned: Math.max(existing.starsEarned, computedStars),
          bestCorrectFirstTry:
            existing.bestCorrectFirstTry || sessionWrongAttempts === 0,
          updatedAt: new Date(),
        })
        .where(eq(missionProgress.id, existing.id));

      const [updatedPlayer] = await db
        .update(players)
        .set({
          stars: player.stars + starDiff,
          updatedAt: new Date(),
        })
        .where(eq(players.id, playerId))
        .returning();

      const profile = await attachMissionsToPlayer(updatedPlayer);
      return NextResponse.json({
        correct: true,
        correctIndex: mission.correctIndex,
        explanation: mission.explanation,
        earnedCoins: 0,
        earnedStars: starDiff,
        missionStars: Math.max(existing.starsEarned, computedStars),
        alreadyCompleted: true,
        levelCompleted: false,
        levelBonusCoins: 0,
        nextLevelUnlocked: null,
        player: profile,
      });
    }

    // First time completing this mission!
    earnedStars = computedStars;
    earnedCoins =
      mission.rewardCoins + (computedStars === 3 ? 25 : computedStars === 2 ? 10 : 0);

    if (existing) {
      await db
        .update(missionProgress)
        .set({
          completed: true,
          starsEarned: earnedStars,
          coinsEarned: earnedCoins,
          attempts: totalAttempts,
          bestCorrectFirstTry: sessionWrongAttempts === 0,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(missionProgress.id, existing.id));
    } else {
      await db.insert(missionProgress).values({
        playerId,
        level,
        missionIndex,
        completed: true,
        starsEarned: earnedStars,
        coinsEarned: earnedCoins,
        attempts: 1,
        bestCorrectFirstTry: sessionWrongAttempts === 0,
        completedAt: new Date(),
      });
    }

    // Check if all 10 missions in this level are now completed
    const levelDoneRows = await db
      .select({ id: missionProgress.id })
      .from(missionProgress)
      .where(
        and(
          eq(missionProgress.playerId, playerId),
          eq(missionProgress.level, level),
          eq(missionProgress.completed, true)
        )
      );

    let newHighest = player.highestUnlockedLevel;
    if (levelDoneRows.length >= 10) {
      levelCompleted = true;
      levelBonusCoins = 250;
      if (level < 6 && level + 1 > newHighest) {
        newHighest = level + 1;
        nextLevelUnlocked = level + 1;
      }
    }

    const [updatedPlayer] = await db
      .update(players)
      .set({
        coins: player.coins + earnedCoins + levelBonusCoins,
        stars: player.stars + earnedStars,
        highestUnlockedLevel: newHighest,
        updatedAt: new Date(),
      })
      .where(eq(players.id, playerId))
      .returning();

    const profile = await attachMissionsToPlayer(updatedPlayer);
    return NextResponse.json({
      correct: true,
      correctIndex: mission.correctIndex,
      explanation: mission.explanation,
      earnedCoins,
      earnedStars,
      missionStars: earnedStars,
      alreadyCompleted: false,
      levelCompleted,
      levelBonusCoins,
      nextLevelUnlocked,
      player: profile,
    });
  } catch (err) {
    return apiErrorResponse("POST /api/players/[id]/mission", err, "Gagal memproses jawaban misi.");
  }
}
