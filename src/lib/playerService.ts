import { desc, eq, and } from "drizzle-orm";
import { db } from "@/db";
import { missionProgress, players, type PlayerRow } from "@/db/schema";
import type {
  AvatarId,
  MissionProgressItem,
  PlayerProfile,
  PlayerSummary,
  ShirtStyle,
} from "@/types/game";

export function normalizePlayerName(raw: string): { display: string; key: string } {
  const collapsed = raw.trim().replace(/\s+/g, " ");
  const clamped = collapsed.slice(0, 60);
  return {
    display: clamped,
    key: clamped.toLowerCase(),
  };
}

export function isValidHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val);
}

const VALID_AVATARS = new Set<string>([
  "boy_1",
  "boy_2",
  "boy_3",
  "girl_1",
  "girl_2",
  "girl_3",
]);

const VALID_SHIRTS = new Set<string>(["uniform", "jacket", "sporty", "hoodie"]);

export function sanitizeAvatarId(id: string): AvatarId {
  return (VALID_AVATARS.has(id) ? id : "boy_1") as AvatarId;
}

export function sanitizeShirtStyle(style: string): ShirtStyle {
  return (VALID_SHIRTS.has(style) ? style : "uniform") as ShirtStyle;
}

export async function loadFullPlayerProfile(
  playerId: number
): Promise<PlayerProfile | null> {
  const rows = await db
    .select()
    .from(players)
    .where(eq(players.id, playerId))
    .limit(1);

  const player = rows[0];
  if (!player) return null;

  return attachMissionsToPlayer(player);
}

export async function attachMissionsToPlayer(
  player: PlayerRow
): Promise<PlayerProfile> {
  const progressRows = await db
    .select()
    .from(missionProgress)
    .where(eq(missionProgress.playerId, player.id));

  const missions: MissionProgressItem[] = progressRows.map((r) => ({
    level: r.level,
    missionIndex: r.missionIndex,
    completed: r.completed,
    starsEarned: r.starsEarned,
    coinsEarned: r.coinsEarned,
    attempts: r.attempts,
    bestCorrectFirstTry: r.bestCorrectFirstTry,
  }));

  const completedCount = missions.filter((m) => m.completed).length;

  return {
    id: player.id,
    name: player.name,
    grade: player.grade,
    avatarId: sanitizeAvatarId(player.avatarId),
    shirtStyle: sanitizeShirtStyle(player.shirtStyle),
    shirtColor: player.shirtColor,
    hairColor: player.hairColor,
    skinColor: player.skinColor,
    pantsColor: player.pantsColor,
    avatarConfigured: player.avatarConfigured,
    currentLevel: player.currentLevel,
    highestUnlockedLevel: player.highestUnlockedLevel,
    coins: player.coins,
    stars: player.stars,
    collectedBonusCoins: Array.isArray(player.collectedBonusCoins)
      ? player.collectedBonusCoins
      : [],
    lastX: player.lastX,
    lastY: player.lastY,
    lastZ: player.lastZ,
    soundMuted: player.soundMuted,
    musicMuted: player.musicMuted,
    updatedAt: player.updatedAt.toISOString(),
    missions,
    completedCount,
  };
}

export async function findPlayerSummaryByName(
  rawName: string
): Promise<PlayerSummary | null> {
  const { key } = normalizePlayerName(rawName);
  if (!key) return null;

  const rows = await db
    .select()
    .from(players)
    .where(eq(players.nameKey, key))
    .limit(1);

  const p = rows[0];
  if (!p) return null;

  const done = await db
    .select({ id: missionProgress.id })
    .from(missionProgress)
    .where(
      and(
        eq(missionProgress.playerId, p.id),
        eq(missionProgress.completed, true)
      )
    );

  return toPlayerSummary(p, done.length);
}

export async function listRecentPlayers(limitCount = 6): Promise<PlayerSummary[]> {
  const rows = await db
    .select()
    .from(players)
    .orderBy(desc(players.updatedAt))
    .limit(limitCount);

  const results: PlayerSummary[] = [];
  for (const p of rows) {
    const done = await db
      .select({ id: missionProgress.id })
      .from(missionProgress)
      .where(
        and(
          eq(missionProgress.playerId, p.id),
          eq(missionProgress.completed, true)
        )
      );
    results.push(toPlayerSummary(p, done.length));
  }
  return results;
}

function toPlayerSummary(p: PlayerRow, completedCount: number): PlayerSummary {
  return {
    id: p.id,
    name: p.name,
    grade: p.grade,
    avatarId: sanitizeAvatarId(p.avatarId),
    shirtStyle: sanitizeShirtStyle(p.shirtStyle),
    shirtColor: p.shirtColor,
    hairColor: p.hairColor,
    skinColor: p.skinColor,
    pantsColor: p.pantsColor,
    avatarConfigured: p.avatarConfigured,
    currentLevel: p.currentLevel,
    highestUnlockedLevel: p.highestUnlockedLevel,
    coins: p.coins,
    stars: p.stars,
    completedCount,
    updatedAt: p.updatedAt.toISOString(),
  };
}
