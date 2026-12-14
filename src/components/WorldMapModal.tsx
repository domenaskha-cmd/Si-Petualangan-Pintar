"use client";

import { CheckCircle2, Compass, Sparkles, Star, X } from "lucide-react";
import type { MissionProgressItem } from "@/types/game";
import { LEVELS } from "@/data/levels";
import { soundEngine } from "@/game/audioEngine";

interface WorldMapModalProps {
  currentLevel: number;
  playerGrade: number;
  missionsProgress: MissionProgressItem[];
  onSelectLevel: (level: number) => void;
  onClose: () => void;
}

export default function WorldMapModal({
  currentLevel,
  playerGrade,
  missionsProgress,
  onSelectLevel,
  onClose,
}: WorldMapModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-pop flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-violet-600 via-purple-600 to-sky-500 px-5 py-4 text-white sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
              🌍
            </span>
            <div>
              <h2 className="font-display text-xl font-bold sm:text-2xl">
                Portal 6 Dunia Petualangan
              </h2>
              <p className="text-xs font-bold text-white/90 sm:text-sm">
                Pilih dunia Kelas 1 sampai Kelas 6 • 10 misi kuis di setiap level!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Tutup portal"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/25 text-white hover:bg-white/40"
          >
            <X className="h-6 w-6 stroke-[2.8]" />
          </button>
        </div>

        {/* 6 Worlds Grid */}
        <div className="grid flex-1 grid-cols-1 gap-3.5 overflow-y-auto p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          {LEVELS.map((lvl) => {
            const levelRows = missionsProgress.filter(
              (m) => m.level === lvl.level && m.completed
            );
            const doneCount = levelRows.length;
            const starsCount = levelRows.reduce(
              (acc, r) => acc + r.starsEarned,
              0
            );
            const isCurrent = lvl.level === currentLevel;
            const isPlayerGrade = lvl.level === playerGrade;
            const isComplete = doneCount >= 10;
            const pct = Math.round((doneCount / 10) * 100);

            return (
              <div
                key={lvl.level}
                className={`flex flex-col justify-between overflow-hidden rounded-3xl border-3 transition ${
                  isCurrent
                    ? "border-amber-400 bg-amber-50/70 ring-4 ring-amber-200 shadow-lg"
                    : "border-slate-200 bg-slate-50 hover:border-sky-300 hover:shadow-md"
                }`}
              >
                <div>
                  <div
                    className={`relative bg-gradient-to-br ${lvl.badgeColor} p-4 text-white`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-black">
                        LEVEL {lvl.level} • {lvl.gradeLabel.toUpperCase()}
                      </span>
                      <span className="text-3xl leading-none drop-shadow">
                        {lvl.emoji}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-lg leading-tight font-bold">
                      {lvl.worldName}
                    </h3>

                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {isCurrent && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-black text-slate-900">
                          <Compass className="h-3 w-3" /> Sedang Di Sini
                        </span>
                      )}
                      {isPlayerGrade && !isCurrent && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-slate-800">
                          <Sparkles className="h-3 w-3 text-amber-500" /> Kelasmu
                        </span>
                      )}
                      {isComplete && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-900/40 px-2 py-0.5 text-[10px] font-black text-white">
                          <CheckCircle2 className="h-3 w-3" /> Tamat!
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5 p-4">
                    <p className="text-xs leading-snug font-extrabold text-slate-700">
                      {lvl.topicSummary}
                    </p>
                    <div className="flex flex-wrap gap-1.5 text-[11px] font-extrabold">
                      <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-amber-800">
                        🔢 {lvl.numerasiTopic}
                      </span>
                      <span className="rounded-lg bg-sky-100 px-2 py-0.5 text-sky-800">
                        📖 {lvl.literasiTopic}
                      </span>
                    </div>

                    {/* Progress bar */}
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs font-black text-slate-700">
                        <span>Misi: {doneCount}/10</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                          {starsCount}/30
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${lvl.badgeColor} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playPortal();
                      onSelectLevel(lvl.level);
                    }}
                    className={`w-full rounded-2xl border-b-4 px-4 py-2.5 text-sm font-black shadow transition active:translate-y-0.5 ${
                      isCurrent
                        ? "border-amber-600 bg-amber-400 text-slate-900 hover:bg-amber-300"
                        : "border-slate-900 bg-slate-800 text-white hover:bg-slate-700"
                    }`}
                  >
                    {isCurrent ? "Lanjut Jelajah Dunia Ini" : `Masuk Level ${lvl.level} →`}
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
