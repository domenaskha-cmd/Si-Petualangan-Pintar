import type {
  AvatarConfig,
  MissionProgressItem,
  PlayerProfile,
  PlayerSummary,
} from "@/types/game";
import { getAvatarPreset } from "@/data/avatars";
import { getMission } from "@/data/missions";
import { PLAYER_SPAWN } from "@/data/levels";

/**
 * Offline-safe player storage (browser localStorage).
 *
 * The database is the preferred place to keep a profile, but a child must
 * never be blocked from entering the game because the server or database is
 * unavailable. Every login writes the profile here first; if the API call
 * fails we simply continue in "mode lokal" using this copy.
 *
 * Local players use a negative numeric id so they can never collide with the
 * auto-increment ids coming from PostgreSQL.
 */

const STORE_KEY = "spp_local_players_v1";
const CURRENT_KEY = "spp_local_current_player_v1";
const DEVICE_NAMES_KEY = "spp_device_players";

type LocalStore = Record<string, PlayerProfile>;

export function isLocalPlayerId(id: number): boolean {
  return !Number.isFinite(id) || id < 0;
}

export function cleanPlayerName(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function playerKey(raw: string): string {
  return cleanPlayerName(raw).toLowerCase();
}

function hasStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readStore(): LocalStore {
  if (!hasStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as LocalStore;
  } catch (err) {
    console.error("[localPlayer] Gagal membaca penyimpanan lokal:", err);
    return {};
  }
}

function writeStore(store: LocalStore): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error("[localPlayer] Gagal menulis penyimpanan lokal:", err);
  }
}

let idCounter = 0;
function nextLocalId(): number {
  idCounter = (idCounter + 1) % 1000;
  return -(Date.now() * 1000 + idCounter);
}

function countCompleted(missions: MissionProgressItem[]): number {
  return missions.filter((m) => m.completed).length;
}

function refresh(profile: PlayerProfile): PlayerProfile {
  return { ...profile, completedCount: countCompleted(profile.missions) };
}

function withUpdatedAt(profile: PlayerProfile): PlayerProfile {
  return { ...profile, updatedAt: new Date().toISOString() };
}

function rememberDeviceName(name: string): void {
  if (!hasStorage()) return;
  try {
    const raw = window.localStorage.getItem(DEVICE_NAMES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    const names = Array.isArray(parsed)
      ? parsed.filter((n): n is string => typeof n === "string")
      : [];
    const key = playerKey(name);
    const next = [cleanPlayerName(name), ...names.filter((n) => playerKey(n) !== key)].slice(0, 10);
    window.localStorage.setItem(DEVICE_NAMES_KEY, JSON.stringify(next));
  } catch (err) {
    console.error("[localPlayer] Gagal menyimpan daftar nama perangkat:", err);
  }
}

/** Save / update the profile in localStorage. `reset` wipes progress. */
export function upsertLocalProfile(input: {
  name: string;
  grade: number;
  config: AvatarConfig;
  reset?: boolean;
  soundMuted?: boolean;
  musicMuted?: boolean;
}): PlayerProfile {
  const store = readStore();
  const key = playerKey(input.name);
  const display = cleanPlayerName(input.name);
  const existing = store[key];
  const now = new Date().toISOString();

  let profile: PlayerProfile;
  if (existing && !input.reset) {
    profile = refresh({
      ...existing,
      name: display,
      grade: input.grade,
      ...input.config,
      avatarConfigured: true,
      soundMuted: input.soundMuted ?? existing.soundMuted,
      musicMuted: input.musicMuted ?? existing.musicMuted,
      updatedAt: now,
    });
  } else {
    profile = {
      id: existing?.id ?? nextLocalId(),
      name: display,
      grade: input.grade,
      ...input.config,
      avatarConfigured: true,
      currentLevel: input.grade,
      highestUnlockedLevel: input.grade,
      coins: 0,
      stars: 0,
      collectedBonusCoins: [],
      lastX: PLAYER_SPAWN.x,
      lastY: PLAYER_SPAWN.y,
      lastZ: PLAYER_SPAWN.z,
      soundMuted: input.soundMuted ?? false,
      musicMuted: input.musicMuted ?? false,
      updatedAt: now,
      missions: [],
      completedCount: 0,
    };
  }

  store[key] = profile;
  writeStore(store);
  rememberDeviceName(display);
  return profile;
}

/** Mirror any server profile into localStorage so it is available offline. */
export function persistLocalProfile(profile: PlayerProfile): void {
  const store = readStore();
  store[playerKey(profile.name)] = refresh(withUpdatedAt(profile));
  writeStore(store);
  rememberDeviceName(profile.name);
}

export function findLocalProfile(name: string): PlayerProfile | null {
  return readStore()[playerKey(name)] ?? null;
}

export function findLocalProfileById(id: number): PlayerProfile | null {
  if (!isLocalPlayerId(id)) return null;
  return Object.values(readStore()).find((p) => p.id === id) ?? null;
}

export function listLocalProfiles(): PlayerProfile[] {
  return Object.values(readStore());
}

export function setCurrentLocalPlayer(profile: PlayerProfile | null): void {
  if (!hasStorage()) return;
  try {
    if (profile) window.localStorage.setItem(CURRENT_KEY, JSON.stringify(refresh(profile)));
    else window.localStorage.removeItem(CURRENT_KEY);
  } catch (err) {
    console.error("[localPlayer] Gagal menyimpan pemain aktif:", err);
  }
}

export function getCurrentLocalPlayer(): PlayerProfile | null {
  if (!hasStorage()) return null;
  try {
    const raw = window.localStorage.getItem(CURRENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerProfile;
    if (!parsed || typeof parsed.name !== "string") return null;
    return findLocalProfile(parsed.name) ?? parsed;
  } catch (err) {
    console.error("[localPlayer] Gagal membaca pemain aktif:", err);
    return null;
  }
}

export function listDeviceNames(extra: string[] = []): string[] {
  const names: string[] = [];
  if (hasStorage()) {
    try {
      const raw = window.localStorage.getItem(DEVICE_NAMES_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) {
        for (const n of parsed) if (typeof n === "string" && n.trim().length > 1) names.push(n);
      }
    } catch (err) {
      console.error("[localPlayer] Gagal membaca daftar nama perangkat:", err);
    }
  }
  for (const p of listLocalProfiles()) names.push(p.name);
  names.push(...extra);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const n of names) {
    const key = playerKey(n);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(cleanPlayerName(n));
  }
  return unique.slice(0, 10);
}

export function toPlayerSummary(profile: PlayerProfile): PlayerSummary {
  return {
    id: profile.id,
    name: profile.name,
    grade: profile.grade,
    avatarId: profile.avatarId,
    shirtColor: profile.shirtColor,
    hairColor: profile.hairColor,
    shirtStyle: profile.shirtStyle,
    skinColor: profile.skinColor,
    pantsColor: profile.pantsColor,
    avatarConfigured: profile.avatarConfigured,
    currentLevel: profile.currentLevel,
    highestUnlockedLevel: profile.highestUnlockedLevel,
    coins: profile.coins,
    stars: profile.stars,
    completedCount: countCompleted(profile.missions),
    updatedAt: profile.updatedAt,
  };
}

function mutateLocalProfile(
  id: number,
  mutate: (profile: PlayerProfile) => PlayerProfile
): PlayerProfile | null {
  const store = readStore();
  const key = Object.keys(store).find((k) => store[k].id === id);
  if (!key) return null;
  const next = refresh(withUpdatedAt(mutate(store[key])));
  store[key] = next;
  writeStore(store);
  return next;
}

export function patchLocalProfile(
  id: number,
  patch: Partial<PlayerProfile>
): PlayerProfile | null {
  return mutateLocalProfile(id, (profile) => ({ ...profile, ...patch }));
}

export function saveLocalAvatar(
  id: number,
  config: AvatarConfig
): PlayerProfile | null {
  return mutateLocalProfile(id, (profile) => ({
    ...profile,
    ...config,
    avatarConfigured: true,
  }));
}

export function collectLocalBonusCoin(
  id: number,
  coinKey: string
): { player: PlayerProfile | null; added: number } {
  let added = 0;
  const player = mutateLocalProfile(id, (profile) => {
    if (profile.collectedBonusCoins.includes(coinKey)) return profile;
    added = 15;
    return {
      ...profile,
      coins: profile.coins + 15,
      collectedBonusCoins: [...profile.collectedBonusCoins, coinKey],
    };
  });
  return { player, added };
}

export interface LocalMissionResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  earnedCoins: number;
  earnedStars: number;
  missionStars: number;
  alreadyCompleted: boolean;
  levelCompleted: boolean;
  levelBonusCoins: number;
  nextLevelUnlocked: number | null;
  player: PlayerProfile | null;
}

/**
 * Mirrors POST /api/players/[id]/mission so a mission answered while the API
 * is unreachable is still scored, rewarded and stored on the device.
 */
export function applyLocalMission(
  playerId: number,
  level: number,
  missionIndex: number,
  selectedIndex: number,
  sessionWrongAttempts: number
): LocalMissionResult | null {
  const mission = getMission(level, missionIndex);
  if (!mission) return null;

  const outcome: { result: LocalMissionResult | null } = { result: null };

  const player = mutateLocalProfile(playerId, (profile) => {
    const existing = profile.missions.find(
      (m) => m.level === level && m.missionIndex === missionIndex
    );
    const attempts = (existing?.attempts ?? 0) + 1;
    const isCorrect = selectedIndex === mission.correctIndex;
    const missions = [...profile.missions];

    if (!isCorrect) {
      const failed: MissionProgressItem = existing
        ? { ...existing, attempts }
        : {
            level,
            missionIndex,
            completed: false,
            starsEarned: 0,
            coinsEarned: 0,
            attempts: 1,
            bestCorrectFirstTry: false,
          };
      if (existing) missions[missions.indexOf(existing)] = failed;
      else missions.push(failed);

      outcome.result = {
        correct: false,
        correctIndex: mission.correctIndex,
        explanation: mission.explanation,
        earnedCoins: 0,
        earnedStars: 0,
        missionStars: existing?.starsEarned ?? 0,
        alreadyCompleted: Boolean(existing?.completed),
        levelCompleted: false,
        levelBonusCoins: 0,
        nextLevelUnlocked: null,
        player: null,
      };
      return { ...profile, missions };
    }

    const computedStars =
      sessionWrongAttempts === 0 ? 3 : sessionWrongAttempts === 1 ? 2 : 1;

    if (existing?.completed) {
      const starDiff = Math.max(0, computedStars - existing.starsEarned);
      const updatedMission: MissionProgressItem = {
        ...existing,
        attempts,
        starsEarned: Math.max(existing.starsEarned, computedStars),
        bestCorrectFirstTry: existing.bestCorrectFirstTry || sessionWrongAttempts === 0,
      };
      missions[missions.indexOf(existing)] = updatedMission;
      outcome.result = {
        correct: true,
        correctIndex: mission.correctIndex,
        explanation: mission.explanation,
        earnedCoins: 0,
        earnedStars: starDiff,
        missionStars: updatedMission.starsEarned,
        alreadyCompleted: true,
        levelCompleted: false,
        levelBonusCoins: 0,
        nextLevelUnlocked: null,
        player: null,
      };
      return { ...profile, stars: profile.stars + starDiff, missions };
    }

    const earnedStars = computedStars;
    const earnedCoins =
      mission.rewardCoins + (computedStars === 3 ? 25 : computedStars === 2 ? 10 : 0);
    const completedMission: MissionProgressItem = existing
      ? {
          ...existing,
          completed: true,
          starsEarned: earnedStars,
          coinsEarned: earnedCoins,
          attempts,
          bestCorrectFirstTry: sessionWrongAttempts === 0,
        }
      : {
          level,
          missionIndex,
          completed: true,
          starsEarned: earnedStars,
          coinsEarned: earnedCoins,
          attempts: 1,
          bestCorrectFirstTry: sessionWrongAttempts === 0,
        };
    if (existing) missions[missions.indexOf(existing)] = completedMission;
    else missions.push(completedMission);

    const levelDone = missions.filter((m) => m.level === level && m.completed).length >= 10;
    const levelBonusCoins = levelDone ? 250 : 0;
    let nextLevelUnlocked: number | null = null;
    let highestUnlockedLevel = profile.highestUnlockedLevel;
    if (levelDone && level < 6 && level + 1 > highestUnlockedLevel) {
      highestUnlockedLevel = level + 1;
      nextLevelUnlocked = level + 1;
    }

    outcome.result = {
      correct: true,
      correctIndex: mission.correctIndex,
      explanation: mission.explanation,
      earnedCoins,
      earnedStars,
      missionStars: earnedStars,
      alreadyCompleted: false,
      levelCompleted: levelDone,
      levelBonusCoins,
      nextLevelUnlocked,
      player: null,
    };

    return {
      ...profile,
      missions,
      coins: profile.coins + earnedCoins + levelBonusCoins,
      stars: profile.stars + earnedStars,
      highestUnlockedLevel,
    };
  });

  if (!outcome.result) return null;
  return { ...outcome.result, player };
}

/** Default avatar config, re-exported for convenience in client components. */
export function defaultAvatarConfig(avatarId: string): AvatarConfig {
  return { ...getAvatarPreset(avatarId).defaultConfig };
}
