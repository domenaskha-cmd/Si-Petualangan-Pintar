"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AvatarArt from "./AvatarArt";
import {
  Check,
  Coins,
  Globe,
  ListChecks,
  LogOut,
  Music,
  Navigation,
  Shirt,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import type {
  AvatarConfig,
  MissionDefinition,
  PlayerProfile,
  WorldHudSnapshot,
} from "@/types/game";
import { PLAYER_SPAWN, getLevelInfo } from "@/data/levels";
import { getMissionsForLevel } from "@/data/missions";
import { getAvatarPreset } from "@/data/avatars";
import { collectLocalBonusCoin, isLocalPlayerId, patchLocalProfile } from "@/lib/localPlayer";
import { soundEngine } from "@/game/audioEngine";
import GameWorldCanvas, { type GameWorldHandle } from "./GameWorldCanvas";
import MobileControls from "./MobileControls";
import MinimapRadar from "./MinimapRadar";
import QuizModal from "./QuizModal";
import WorldMapModal from "./WorldMapModal";
import MissionListDrawer from "./MissionListDrawer";

interface GamePlayScreenProps {
  player: PlayerProfile;
  musicMuted: boolean;
  sfxMuted: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onPlayerChange: (player: PlayerProfile) => void;
  onOpenAvatarCustomize: () => void;
  onLogout: () => void;
}

export default function GamePlayScreen({
  player,
  musicMuted,
  sfxMuted,
  onToggleMusic,
  onToggleSfx,
  onPlayerChange,
  onOpenAvatarCustomize,
  onLogout,
}: GamePlayScreenProps) {
  const worldRef = useRef<GameWorldHandle | null>(null);
  const lastSavedPosRef = useRef({
    x: player.lastX,
    z: player.lastZ,
  });

  const [sprintActive, setSprintActive] = useState(false);
  const [activeMission, setActiveMission] = useState<MissionDefinition | null>(null);
  const [showWorldMap, setShowWorldMap] = useState(false);
  const [showMissionList, setShowMissionList] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [infoToast, setInfoToast] = useState<string | null>(
    "Geser layar untuk putar kamera • Ikuti panah emas menuju NPC!"
  );

  const [hud, setHud] = useState<WorldHudSnapshot>({
    playerX: player.lastX,
    playerZ: player.lastZ,
    playerRotY: Math.PI,
    cameraYaw: 0,
    isSprinting: false,
    isGrounded: true,
    nearbyMission: null,
    nearbyMissionDistance: 999,
    nearbyPortal: false,
    nearestUncompleted: null,
  });

  const levelInfo = useMemo(
    () => getLevelInfo(player.currentLevel),
    [player.currentLevel]
  );
  const levelMissions = useMemo(
    () => getMissionsForLevel(player.currentLevel),
    [player.currentLevel]
  );
  const completedSet = useMemo(() => {
    const s = new Set<number>();
    for (const m of player.missions) {
      if (m.level === player.currentLevel && m.completed) {
        s.add(m.missionIndex);
      }
    }
    return s;
  }, [player.missions, player.currentLevel]);

  const avatarConfig: AvatarConfig = useMemo(
    () => ({
      avatarId: player.avatarId,
      shirtStyle: player.shirtStyle,
      shirtColor: player.shirtColor,
      hairColor: player.hairColor,
      skinColor: player.skinColor,
      pantsColor: player.pantsColor,
    }),
    [
      player.avatarId,
      player.shirtStyle,
      player.shirtColor,
      player.hairColor,
      player.skinColor,
      player.pantsColor,
    ]
  );

  const avatarPreset = getAvatarPreset(player.avatarId);
  const isLocalMode = isLocalPlayerId(player.id);
  const modalOpen = Boolean(activeMission) || showWorldMap || showMissionList;

  const flashSaved = useCallback(() => {
    setSaveToast(true);
    window.setTimeout(() => setSaveToast(false), 1800);
  }, []);

  const flashInfo = useCallback((msg: string) => {
    setInfoToast(msg);
  }, []);

  // Auto-dismiss info toast after 5s
  useEffect(() => {
    if (!infoToast) return;
    const t = window.setTimeout(() => setInfoToast(null), 5200);
    return () => window.clearTimeout(t);
  }, [infoToast]);

  // Save helper
  const savePosition = useCallback(
    async (keepalive = false) => {
      const pos = worldRef.current?.getPosition();
      if (!pos) return;
      const patch = {
        lastX: Number(pos.x.toFixed(2)),
        lastY: 0,
        lastZ: Number(pos.z.toFixed(2)),
      };
      // Always write to the device first: never lose progress on a bad network.
      patchLocalProfile(player.id, patch);
      lastSavedPosRef.current = { x: pos.x, z: pos.z };
      if (!keepalive) flashSaved();
      if (isLocalPlayerId(player.id)) return;
      try {
        const res = await fetch(`/api/players/${player.id}/save`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          keepalive,
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          console.warn("[GamePlayScreen] Posisi hanya tersimpan di perangkat, server menjawab HTTP", res.status);
        }
      } catch (err) {
        console.warn("[GamePlayScreen] Gagal mengirim posisi ke server; tersimpan di perangkat:", err);
      }
    },
    [player.id, flashSaved]
  );

  // Periodic background autosave every 8s when moved
  useEffect(() => {
    const interval = window.setInterval(() => {
      const pos = worldRef.current?.getPosition();
      if (!pos) return;
      const dist = Math.hypot(
        pos.x - lastSavedPosRef.current.x,
        pos.z - lastSavedPosRef.current.z
      );
      if (dist > 1.5) {
        void savePosition(false);
      }
    }, 8000);

    const handlePageHide = () => {
      void savePosition(true);
    };
    window.addEventListener("pagehide", handlePageHide);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [savePosition]);

  // Collect bonus floating city coin (+15 coins, autosaved!)
  const handleCollectBonusCoin = useCallback(
    async (coinKey: string) => {
      flashInfo("🪙 +15 Koin Bonus ditemukan!");

      const applyLocalCoin = () => {
        const local = collectLocalBonusCoin(player.id, coinKey);
        if (local.player) {
          onPlayerChange(local.player);
          flashSaved();
        }
      };

      if (isLocalPlayerId(player.id)) {
        applyLocalCoin();
        return;
      }
      try {
        const res = await fetch(`/api/players/${player.id}/save`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ collectCoinKey: coinKey }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { player?: PlayerProfile };
        if (data.player) {
          onPlayerChange(data.player);
          flashSaved();
        }
      } catch (err) {
        console.error("[GamePlayScreen] Gagal menyimpan koin bonus ke server; menyimpan di perangkat:", err);
        applyLocalCoin();
      }
    },
    [player.id, onPlayerChange, flashInfo, flashSaved]
  );

  // Switch among the 6 Dunia / Levels
  const handleSelectLevel = useCallback(
    async (targetLevel: number) => {
      setShowWorldMap(false);
      setActiveMission(null);
      if (targetLevel === player.currentLevel) return;

      const info = getLevelInfo(targetLevel);
      flashInfo(`${info.emoji} Selamat datang di Level ${targetLevel}: ${info.worldName}!`);

      const applyLocalLevel = () => {
        const updated = patchLocalProfile(player.id, {
          currentLevel: targetLevel,
          highestUnlockedLevel: Math.max(player.highestUnlockedLevel, targetLevel),
          lastX: PLAYER_SPAWN.x,
          lastY: 0,
          lastZ: PLAYER_SPAWN.z,
        });
        if (updated) {
          onPlayerChange(updated);
          lastSavedPosRef.current = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
          flashSaved();
        } else {
          flashInfo("Gagal pindah dunia, coba lagi ya!");
        }
      };

      if (isLocalPlayerId(player.id)) {
        applyLocalLevel();
        return;
      }
      try {
        const res = await fetch(`/api/players/${player.id}/save`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentLevel: targetLevel,
            lastX: PLAYER_SPAWN.x,
            lastY: 0,
            lastZ: PLAYER_SPAWN.z,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as { player?: PlayerProfile };
        if (data.player) {
          onPlayerChange(data.player);
          lastSavedPosRef.current = { x: PLAYER_SPAWN.x, z: PLAYER_SPAWN.z };
          flashSaved();
        } else {
          applyLocalLevel();
        }
      } catch (err) {
        console.error("[GamePlayScreen] Gagal menyimpan perpindahan dunia ke server; memakai simpanan lokal:", err);
        applyLocalLevel();
      }
    },
    [player.id, player.currentLevel, player.highestUnlockedLevel, onPlayerChange, flashInfo, flashSaved]
  );

  const handleTeleportToMission = useCallback(
    (mission: MissionDefinition) => {
      setShowMissionList(false);
      // Stand 2.7 units in front of the NPC based on their facing direction
      const offsetX = Math.sin(mission.position.rotY) * 2.8;
      const offsetZ = Math.cos(mission.position.rotY) * 2.8;
      const tx = Math.max(-54, Math.min(54, mission.position.x + offsetX));
      const tz = Math.max(-54, Math.min(54, mission.position.z + offsetZ));
      worldRef.current?.teleportTo(tx, tz, mission.position.x, mission.position.z);
      flashInfo(
        `🧭 Sampai di ${mission.landmark}! Ketuk BICARA untuk kuis bersama ${mission.npcName}.`
      );
    },
    [flashInfo]
  );

  const handleInteractButton = useCallback(() => {
    if (hud.nearbyMission) {
      soundEngine.playNpcHello();
      setActiveMission(hud.nearbyMission);
    } else if (hud.nearbyPortal) {
      soundEngine.playPortal();
      setShowWorldMap(true);
    } else if (hud.nearestUncompleted) {
      flashInfo(
        `Dekati #${hud.nearestUncompleted.missionIndex} ${hud.nearestUncompleted.landmark} (${hud.nearestUncompleted.distance}m) atau buka Buku Misi!`
      );
    } else {
      setShowWorldMap(true);
    }
  }, [hud.nearbyMission, hud.nearbyPortal, hud.nearestUncompleted, flashInfo]);

  const activeMissionProgress = useMemo(() => {
    if (!activeMission) return undefined;
    return player.missions.find(
      (m) =>
        m.level === activeMission.level &&
        m.missionIndex === activeMission.missionIndex
    );
  }, [activeMission, player.missions]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-sky-300 select-none">
      {/* FULLSCREEN 3D OPEN-WORLD CITY */}
      <GameWorldCanvas
        ref={worldRef}
        level={player.currentLevel}
        playerName={player.name}
        playerGrade={player.grade}
        avatarConfig={avatarConfig}
        initialPosition={{
          x: player.lastX,
          y: player.lastY,
          z: player.lastZ,
        }}
        missionsProgress={player.missions}
        collectedBonusCoins={player.collectedBonusCoins}
        paused={modalOpen}
        onHudUpdate={setHud}
        onInteractMission={(m) => setActiveMission(m)}
        onInteractPortal={() => setShowWorldMap(true)}
        onCollectBonusCoin={handleCollectBonusCoin}
      />

      {/* TOP HUD BAR (clean, spacious, mobile-safe) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-4">
        {/* Top-Left: Player Badge + Minimap Radar */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <div className="flex items-center gap-2.5 rounded-2xl border-3 border-white bg-white/92 py-1.5 pr-3.5 pl-1.5 shadow-xl backdrop-blur sm:rounded-3xl">
            <button
              type="button"
              onClick={async () => {
                soundEngine.playClick();
                await savePosition(false);
                onOpenAvatarCustomize();
              }}
              title="Ganti Avatar 3D"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-white text-xl shadow transition hover:scale-105 sm:h-11 sm:w-11 sm:rounded-2xl sm:text-2xl"
              style={{ backgroundColor: player.shirtColor }}
            >
              <AvatarArt id={avatarPreset.id} config={avatarConfig} crop="face" className="hud-inline-avatar"/>
            </button>
            <div className="min-w-0 leading-tight">
              <p className="max-w-[130px] truncate text-sm font-black text-slate-900 sm:max-w-[190px] sm:text-base">
                {player.name}
              </p>
              <p className="text-[11px] font-extrabold text-sky-700 sm:text-xs">
                Kelas {player.grade} • Lv.{player.currentLevel} {levelInfo.emoji}
                {isLocalMode && (
                  <span className="text-amber-700" title="Server sedang tidak tersedia. Progres disimpan di perangkat ini.">
                    {" "}• Mode lokal
                  </span>
                )}
              </p>
            </div>
          </div>

          <MinimapRadar
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerRotY={hud.playerRotY}
            missions={levelMissions}
            completedIndices={completedSet}
            onOpenMissionList={() => {
              soundEngine.playClick();
              setShowMissionList(true);
            }}
          />
        </div>

        {/* Top-Center: Level Mission Counter & Autosave Pill (compact on desktop, smart wrap) */}
        <div className="pointer-events-auto hidden flex-col items-center gap-1.5 md:flex">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowMissionList(true);
            }}
            className={`flex items-center gap-2.5 rounded-full border-3 border-white bg-gradient-to-r ${levelInfo.badgeColor} px-4 py-2 text-white shadow-xl transition hover:scale-105`}
          >
            <span className="text-lg leading-none">{levelInfo.emoji}</span>
            <div className="text-left leading-tight">
              <p className="text-xs font-black tracking-wide uppercase">
                Level {levelInfo.level}: {levelInfo.worldName}
              </p>
              <p className="text-[11px] font-bold text-white/95">
                Misi Selesai: {completedSet.size}/10 • {levelInfo.topicSummary}
              </p>
            </div>
          </button>

          {hud.nearestUncompleted && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/70 px-3 py-1 text-xs font-extrabold text-amber-200 shadow backdrop-blur">
              <Navigation className="h-3.5 w-3.5 text-amber-300" />
              <span>
                Misi terdekat: #{hud.nearestUncompleted.missionIndex}{" "}
                {hud.nearestUncompleted.landmark} ({hud.nearestUncompleted.distance}m)
              </span>
            </div>
          )}

          {saveToast && (
            <div className="animate-pop inline-flex items-center gap-1 rounded-full border-2 border-white bg-emerald-500 px-3 py-1 text-xs font-black text-white shadow-lg">
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              Tersimpan otomatis
            </div>
          )}
        </div>

        {/* Top-Right: Coins, Stars & Quick Action Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Coins & Stars row */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 rounded-full border-3 border-white bg-gradient-to-b from-amber-300 to-amber-500 px-3 py-1 text-sm font-black text-slate-900 shadow-lg sm:px-3.5 sm:py-1.5 sm:text-base">
              <Coins className="h-4 w-4 text-amber-900 sm:h-5 sm:w-5" />
              <span>{player.coins}</span>
            </div>
            <div className="flex items-center gap-1 rounded-full border-3 border-white bg-gradient-to-b from-yellow-200 to-orange-400 px-3 py-1 text-sm font-black text-slate-900 shadow-lg sm:px-3.5 sm:py-1.5 sm:text-base">
              <Star className="h-4 w-4 fill-white text-amber-800 sm:h-5 sm:w-5" />
              <span>{player.stars}</span>
            </div>
          </div>

          {/* Primary Menu Buttons */}
          <div className="flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowWorldMap(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border-b-3 border-violet-800 bg-violet-600 px-3 py-1.5 text-xs font-black text-white shadow-lg transition hover:bg-violet-500 active:translate-y-0.5 sm:text-sm"
            >
              <Globe className="h-4 w-4" />
              <span>6 Dunia</span>
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setShowMissionList(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border-b-3 border-sky-800 bg-sky-500 px-3 py-1.5 text-xs font-black text-white shadow-lg transition hover:bg-sky-400 active:translate-y-0.5 sm:text-sm"
            >
              <ListChecks className="h-4 w-4" />
              <span>Misi {completedSet.size}/10</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                soundEngine.playClick();
                await savePosition(false);
                onOpenAvatarCustomize();
              }}
              title="Ganti Avatar 3D"
              className="flex h-8 w-8 items-center justify-center rounded-full border-b-3 border-pink-700 bg-pink-500 text-white shadow-lg hover:bg-pink-400 sm:h-9 sm:w-9"
            >
              <Shirt className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                onToggleMusic();
              }}
              title={musicMuted ? "Nyalakan Musik" : "Matikan Musik"}
              className={`flex h-8 w-8 items-center justify-center rounded-full border-b-3 shadow-lg sm:h-9 sm:w-9 ${
                musicMuted
                  ? "border-slate-400 bg-white/90 text-slate-500"
                  : "border-amber-600 bg-amber-400 text-slate-900"
              }`}
            >
              <Music className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                onToggleSfx();
              }}
              title={sfxMuted ? "Nyalakan Suara" : "Matikan Suara"}
              className={`flex h-8 w-8 items-center justify-center rounded-full border-b-3 shadow-lg sm:h-9 sm:w-9 ${
                sfxMuted
                  ? "border-slate-400 bg-white/90 text-slate-500"
                  : "border-emerald-700 bg-emerald-500 text-white"
              }`}
            >
              {sfxMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={async () => {
                soundEngine.playClick();
                await savePosition(false);
                onLogout();
              }}
              title="Simpan & Ganti Pemain"
              className="flex h-8 w-8 items-center justify-center rounded-full border-b-3 border-slate-400 bg-white/95 text-slate-700 shadow-lg hover:bg-rose-50 hover:text-rose-600 sm:h-9 sm:w-9"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>

          {/* Mobile compact autosave badge */}
          {saveToast && (
            <div className="animate-pop inline-flex items-center gap-1 rounded-full border-2 border-white bg-emerald-500 px-2.5 py-0.5 text-[11px] font-black text-white shadow md:hidden">
              <Check className="h-3 w-3 stroke-[3]" />
              Tersimpan
            </div>
          )}
        </div>
      </div>

      {/* CENTER BOTTOM INTERACTION PROMPT / INFO TOAST */}
      <div className="pointer-events-none fixed inset-x-0 bottom-36 z-20 flex flex-col items-center gap-2 px-4 sm:bottom-8">
        {hud.nearbyMission && !modalOpen && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playNpcHello();
              setActiveMission(hud.nearbyMission);
            }}
            className="pointer-events-auto animate-pop flex items-center gap-2 rounded-full border-3 border-white bg-gradient-to-r from-amber-400 to-yellow-300 px-5 py-2.5 text-sm font-black text-slate-900 shadow-2xl transition hover:scale-105 sm:text-base"
          >
            <span>💬</span>
            <span>
              Misi #{hud.nearbyMission.missionIndex}: {hud.nearbyMission.npcName}{" "}
              <span className="hidden sm:inline">• Tekan [E]</span>
            </span>
          </button>
        )}

        {!hud.nearbyMission && hud.nearbyPortal && !modalOpen && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playPortal();
              setShowWorldMap(true);
            }}
            className="pointer-events-auto animate-pop flex items-center gap-2 rounded-full border-3 border-white bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-2xl sm:text-base"
          >
            <span>🌍</span>
            <span>Portal 6 Dunia • Tekan [E] untuk Pindah Level</span>
          </button>
        )}

        {!hud.nearbyMission && !hud.nearbyPortal && infoToast && !modalOpen && (
          <div className="rounded-full bg-slate-900/72 px-4 py-1.5 text-center text-xs font-extrabold text-white shadow-lg backdrop-blur sm:text-sm">
            {infoToast}
          </div>
        )}
      </div>

      {/* VIRTUAL JOYSTICK & ACTION BUTTONS (Mobile & Touch Friendly!) */}
      {!modalOpen && (
        <MobileControls
          nearbyMission={hud.nearbyMission}
          nearbyPortal={hud.nearbyPortal}
          sprintActive={sprintActive}
          onJoystickChange={(x, y) => worldRef.current?.setJoystick(x, y)}
          onJump={() => worldRef.current?.triggerJump()}
          onToggleSprint={() => {
            setSprintActive((prev) => {
              const next = !prev;
              worldRef.current?.setSprint(next);
              return next;
            });
          }}
          onInteract={handleInteractButton}
        />
      )}

      {/* QUIZ MODAL */}
      {activeMission && (
        <QuizModal
          playerId={player.id}
          mission={activeMission}
          existingProgress={activeMissionProgress}
          onClose={() => setActiveMission(null)}
          onPlayerUpdated={(updated, wasCorrect) => {
            onPlayerChange(updated);
            flashSaved();
            if (wasCorrect) {
              worldRef.current?.celebrate();
            }
          }}
          onGoToNextLevel={(nextLvl) => {
            void handleSelectLevel(nextLvl);
          }}
        />
      )}

      {/* WORLD MAP / 6 DUNIA PORTAL MODAL */}
      {showWorldMap && (
        <WorldMapModal
          currentLevel={player.currentLevel}
          playerGrade={player.grade}
          missionsProgress={player.missions}
          onSelectLevel={(lvl) => void handleSelectLevel(lvl)}
          onClose={() => setShowWorldMap(false)}
        />
      )}

      {/* MISSION LIST DRAWER */}
      {showMissionList && (
        <MissionListDrawer
          levelInfo={levelInfo}
          missions={levelMissions}
          missionsProgress={player.missions}
          onTeleportToMission={handleTeleportToMission}
          onStartMissionDirect={(m) => {
            setShowMissionList(false);
            setActiveMission(m);
          }}
          onClose={() => setShowMissionList(false)}
        />
      )}
    </div>
  );
}
