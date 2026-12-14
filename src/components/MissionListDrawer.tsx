"use client";

import {
  BookOpen,
  Calculator,
  CheckCircle2,
  MapPin,
  Navigation,
  Play,
  Star,
  X,
} from "lucide-react";
import type {
  LevelInfo,
  MissionDefinition,
  MissionProgressItem,
} from "@/types/game";
import { soundEngine } from "@/game/audioEngine";

interface MissionListDrawerProps {
  levelInfo: LevelInfo;
  missions: MissionDefinition[];
  missionsProgress: MissionProgressItem[];
  onTeleportToMission: (mission: MissionDefinition) => void;
  onStartMissionDirect: (mission: MissionDefinition) => void;
  onClose: () => void;
}

export default function MissionListDrawer({
  levelInfo,
  missions,
  missionsProgress,
  onTeleportToMission,
  onStartMissionDirect,
  onClose,
}: MissionListDrawerProps) {
  const progressMap = new Map<number, MissionProgressItem>();
  for (const mp of missionsProgress) {
    if (mp.level === levelInfo.level) {
      progressMap.set(mp.missionIndex, mp);
    }
  }

  const completedCount = missions.filter(
    (m) => progressMap.get(m.missionIndex)?.completed
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:justify-end sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-pop flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-2xl sm:h-[94dvh]">
        {/* Header */}
        <div
          className={`flex items-center justify-between gap-2 bg-gradient-to-r ${levelInfo.badgeColor} px-5 py-4 text-white`}
        >
          <div>
            <span className="text-xs font-black tracking-wide uppercase text-white/90">
              {levelInfo.emoji} Level {levelInfo.level} • {levelInfo.gradeLabel}
            </span>
            <h2 className="font-display text-xl font-bold">
              Buku 10 Misi ({completedCount}/10)
            </h2>
            <p className="text-xs font-bold text-white/90">
              {levelInfo.topicSummary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Tutup daftar misi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25 text-white hover:bg-white/40"
          >
            <X className="h-6 w-6 stroke-[2.8]" />
          </button>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Numerasi (5)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" /> Literasi (5)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Selesai
          </span>
        </div>

        {/* Scrollable 10 Missions */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5">
          {missions.map((m) => {
            const prog = progressMap.get(m.missionIndex);
            const done = Boolean(prog?.completed);
            const isNum = m.category === "numerasi";

            return (
              <div
                key={m.missionIndex}
                className={`rounded-2xl border-2 p-3 transition ${
                  done
                    ? "border-emerald-300 bg-emerald-50/70"
                    : isNum
                    ? "border-amber-200 bg-amber-50/50"
                    : "border-sky-200 bg-sky-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black text-white uppercase ${
                          done
                            ? "bg-emerald-500"
                            : isNum
                            ? "bg-amber-500"
                            : "bg-sky-500"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : isNum ? (
                          <Calculator className="h-3 w-3" />
                        ) : (
                          <BookOpen className="h-3 w-3" />
                        )}
                        #{m.missionIndex} {isNum ? "Numerasi" : "Literasi"}
                      </span>
                      <span className="text-[11px] font-extrabold text-amber-700">
                        +{m.rewardCoins} koin
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-black text-slate-900">
                      {m.title}
                    </h3>
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      {m.npcName} • {m.landmark}
                    </p>
                  </div>

                  {/* Stars earned */}
                  <div className="flex shrink-0 items-center gap-0.5 pt-1">
                    {[1, 2, 3].map((s) => (
                      <Star
                        key={s}
                        className={`h-4 w-4 ${
                          (prog?.starsEarned ?? 0) >= s
                            ? "fill-amber-400 text-amber-500"
                            : "text-slate-300"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPortal();
                      onTeleportToMission(m);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border-b-3 border-slate-300 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-800 shadow-xs transition hover:bg-slate-100 active:translate-y-0.5"
                  >
                    <Navigation className="h-3.5 w-3.5 text-sky-600" />
                    Datangi NPC 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playNpcHello();
                      onStartMissionDirect(m);
                    }}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border-b-3 px-3 py-1.5 text-xs font-black text-white shadow-xs transition active:translate-y-0.5 ${
                      done
                        ? "border-emerald-700 bg-emerald-500 hover:bg-emerald-400"
                        : isNum
                        ? "border-amber-700 bg-amber-500 hover:bg-amber-400"
                        : "border-sky-700 bg-sky-500 hover:bg-sky-400"
                    }`}
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    {done ? "Ulangi" : "Jawab"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
