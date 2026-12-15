"use client";

import { useState } from "react";
import confetti from "canvas-confetti";
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Coins,
  Lightbulb,
  MapPin,
  RefreshCw,
  Sparkles,
  Star,
  Trophy,
  X,
} from "lucide-react";
import type {
  MissionDefinition,
  MissionProgressItem,
  PlayerProfile,
} from "@/types/game";
import { soundEngine } from "@/game/audioEngine";
import { applyLocalMission } from "@/lib/localPlayer";

interface QuizModalProps {
  playerId: number;
  mission: MissionDefinition;
  existingProgress?: MissionProgressItem;
  onClose: () => void;
  onPlayerUpdated: (player: PlayerProfile, wasCorrect: boolean) => void;
  onGoToNextLevel?: (nextLevel: number) => void;
}

interface SubmitResult {
  correct: boolean;
  correctIndex: number;
  explanation: string;
  earnedCoins: number;
  earnedStars: number;
  missionStars?: number;
  alreadyCompleted: boolean;
  levelCompleted: boolean;
  levelBonusCoins: number;
  nextLevelUnlocked: number | null;
}

const OPTION_LETTERS = ["A", "B", "C", "D"];
const OPTION_COLORS = [
  "bg-sky-50 border-sky-300 hover:bg-sky-100 hover:border-sky-500 text-slate-900",
  "bg-amber-50 border-amber-300 hover:bg-amber-100 hover:border-amber-500 text-slate-900",
  "bg-violet-50 border-violet-300 hover:bg-violet-100 hover:border-violet-500 text-slate-900",
  "bg-rose-50 border-rose-300 hover:bg-rose-100 hover:border-rose-500 text-slate-900",
];
const LETTER_BADGE = [
  "bg-sky-500 text-white",
  "bg-amber-500 text-white",
  "bg-violet-500 text-white",
  "bg-rose-500 text-white",
];

export default function QuizModal({
  playerId,
  mission,
  existingProgress,
  onClose,
  onPlayerUpdated,
  onGoToNextLevel,
}: QuizModalProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isNumerasi = mission.category === "numerasi";

  const handleChoose = async (idx: number) => {
    if (submitting || result?.correct) return;
    soundEngine.unlock();
    soundEngine.playClick();
    setSelectedIndex(idx);
    setSubmitting(true);
    setErrorMsg(null);

    let submitRes: SubmitResult | null = null;
    let updatedPlayer: PlayerProfile | null = null;

    try {
      const res = await fetch(`/api/players/${playerId}/mission`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: mission.level,
          missionIndex: mission.missionIndex,
          selectedIndex: idx,
          sessionWrongAttempts: wrongCount,
        }),
      });
      const data = (await res.json()) as {
        correct?: boolean;
        correctIndex?: number;
        explanation?: string;
        earnedCoins?: number;
        earnedStars?: number;
        missionStars?: number;
        alreadyCompleted?: boolean;
        levelCompleted?: boolean;
        levelBonusCoins?: number;
        nextLevelUnlocked?: number | null;
        player?: PlayerProfile;
        error?: string;
        detail?: string;
      };
      if (!res.ok) {
        throw new Error(
          `HTTP ${res.status} ${data?.error ?? ""} ${data?.detail ?? ""}`.trim()
        );
      }
      submitRes = {
        correct: Boolean(data.correct),
        correctIndex: data.correctIndex ?? mission.correctIndex,
        explanation: data.explanation ?? mission.explanation,
        earnedCoins: data.earnedCoins ?? 0,
        earnedStars: data.earnedStars ?? 0,
        missionStars: data.missionStars ?? data.earnedStars ?? 0,
        alreadyCompleted: Boolean(data.alreadyCompleted),
        levelCompleted: Boolean(data.levelCompleted),
        levelBonusCoins: data.levelBonusCoins ?? 0,
        nextLevelUnlocked: data.nextLevelUnlocked ?? null,
      };
      updatedPlayer = data.player ?? null;
    } catch (err) {
      // Server / database unavailable: score the answer on the device instead
      // of blocking the child, and log the real cause for the developer.
      console.error(
        `[QuizModal] Gagal menyimpan jawaban misi level ${mission.level} #${mission.missionIndex} ke server; menilai di perangkat:`,
        err
      );
      const local = applyLocalMission(
        playerId,
        mission.level,
        mission.missionIndex,
        idx,
        wrongCount
      );
      if (local) {
        submitRes = {
          correct: local.correct,
          correctIndex: local.correctIndex,
          explanation: local.explanation,
          earnedCoins: local.earnedCoins,
          earnedStars: local.earnedStars,
          missionStars: local.missionStars,
          alreadyCompleted: local.alreadyCompleted,
          levelCompleted: local.levelCompleted,
          levelBonusCoins: local.levelBonusCoins,
          nextLevelUnlocked: local.nextLevelUnlocked,
        };
        updatedPlayer = local.player;
      }
    }

    if (!submitRes) {
      setSubmitting(false);
      setErrorMsg("Jawaban belum bisa disimpan. Coba tekan jawabanmu sekali lagi ya!");
      return;
    }

    setResult(submitRes);
    if (updatedPlayer) {
      onPlayerUpdated(updatedPlayer, submitRes.correct);
    }

    if (submitRes.correct) {
      if (submitRes.levelCompleted) {
        soundEngine.playLevelUp();
        confetti({
          particleCount: 120,
          spread: 90,
          origin: { y: 0.55 },
          colors: ["#FACC15", "#22C55E", "#38BDF8", "#F43F5E", "#A855F7"],
        });
      } else {
        soundEngine.playCorrect();
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#FACC15", "#4ADE80", "#38BDF8", "#FB7185"],
        });
      }
    } else {
      setWrongCount((w) => w + 1);
      soundEngine.playWrong();
    }
    setSubmitting(false);
  };

  const handleRetry = () => {
    soundEngine.playClick();
    setSelectedIndex(null);
    setResult(null);
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="animate-pop relative flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-[0_28px_70px_rgba(15,23,42,0.45)]">
        {/* Colored Header */}
        <div
          className={`flex items-start justify-between gap-3 px-5 py-4 text-white sm:px-6 ${
            isNumerasi
              ? "bg-gradient-to-r from-amber-500 to-orange-500"
              : "bg-gradient-to-r from-sky-500 to-blue-600"
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-3 border-white text-2xl shadow-md sm:h-14 sm:w-14"
              style={{ backgroundColor: mission.npcShirtColor }}
            >
              {mission.npcGender === "girl" ? "👩‍🏫" : "👨‍🏫"}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-black tracking-wide uppercase">
                  {isNumerasi ? (
                    <Calculator className="h-3.5 w-3.5" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5" />
                  )}
                  Misi #{mission.missionIndex} •{" "}
                  {isNumerasi ? "Numerasi" : "Literasi"}
                </span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-900/25 px-2 py-0.5 text-[11px] font-extrabold">
                  <MapPin className="h-3 w-3" />
                  {mission.landmark}
                </span>
              </div>
              <h2 className="mt-1 font-display text-lg leading-tight font-bold sm:text-xl">
                {mission.title}
              </h2>
              <p className="text-xs font-bold text-white/90">
                {mission.npcName} ({mission.npcRole})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Tutup kuis"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/25 text-white transition hover:bg-white/40 active:scale-90"
          >
            <X className="h-6 w-6 stroke-[2.8]" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
          {/* Existing completed info badge */}
          {existingProgress?.completed && !result && (
            <div className="flex items-center justify-between rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Misi ini sudah selesai! Kamu boleh latihan ulang kapan saja.
              </span>
              <span className="inline-flex items-center gap-0.5 text-amber-500">
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    className={`h-4 w-4 ${
                      s <= existingProgress.starsEarned
                        ? "fill-amber-400 text-amber-500"
                        : "text-slate-300"
                    }`}
                  />
                ))}
              </span>
            </div>
          )}

          {/* NPC Speech Bubble */}
          <div className="rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 sm:text-base">
            💬 &ldquo;{mission.npcGreeting}&rdquo;
          </div>

          {/* Reading passage (for Literasi stories/paragraphs/reports) */}
          {mission.passage && (
            <div className="rounded-2xl border-3 border-sky-200 bg-sky-50/80 p-4 text-base leading-relaxed font-extrabold text-slate-800 shadow-inner sm:text-lg">
              <p className="mb-1 text-xs font-black tracking-wide text-sky-700 uppercase">
                📖 Baca dengan teliti:
              </p>
              <p>{mission.passage}</p>
            </div>
          )}

          {/* Visual Emoji Aid + Question */}
          <div className="rounded-3xl border-3 border-amber-200 bg-gradient-to-b from-amber-50/80 to-white p-4 text-center sm:p-5">
            <div className="mb-2 text-3xl leading-snug tracking-wide sm:text-4xl">
              {mission.visualEmoji}
            </div>
            <p className="font-display text-xl leading-snug font-bold text-slate-900 sm:text-2xl">
              {mission.question}
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 px-4 py-2.5 text-center text-sm font-extrabold text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* 4 Big Tactile Answer Buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {mission.options.map((opt, idx) => {
              const isSelected = selectedIndex === idx;
              let stateClass = OPTION_COLORS[idx];
              if (result) {
                if (result.correct && idx === result.correctIndex) {
                  stateClass =
                    "bg-emerald-500 border-emerald-700 text-white ring-4 ring-emerald-200 scale-[1.02]";
                } else if (!result.correct && isSelected) {
                  stateClass =
                    "bg-rose-500 border-rose-700 text-white ring-4 ring-rose-200";
                } else {
                  stateClass = "bg-slate-100 border-slate-200 text-slate-400 opacity-70";
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submitting || Boolean(result)}
                  onClick={() => handleChoose(idx)}
                  className={`flex items-center gap-3 rounded-2xl border-3 border-b-6 p-3.5 text-left text-base font-extrabold shadow-sm transition active:translate-y-0.5 active:border-b-3 disabled:cursor-default sm:p-4 sm:text-lg ${stateClass}`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-black shadow-xs ${
                      result && ((result.correct && idx === result.correctIndex) || (!result.correct && isSelected))
                        ? "bg-white/25 text-white"
                        : LETTER_BADGE[idx]
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* RESULT FEEDBACK: WRONG ANSWER WITH FULL KID-FRIENDLY EXPLANATION */}
          {result && !result.correct && (
            <div className="animate-pop space-y-3 rounded-3xl border-3 border-orange-300 bg-gradient-to-br from-orange-50 to-amber-50 p-4 shadow-md sm:p-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-xl text-white">
                  <Lightbulb className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-lg font-black text-orange-900">
                    Belum tepat, yuk pelajari pembahasannya! 💡
                  </h3>
                  <p className="text-xs font-bold text-orange-700">
                    Tidak apa-apa salah — kamu bisa langsung coba lagi!
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border-2 border-amber-200 bg-white p-3.5 text-sm leading-relaxed font-extrabold text-slate-800 sm:text-base">
                <p className="mb-1 text-xs font-black tracking-wide text-amber-600 uppercase">
                  📘 Pembahasan Pintar:
                </p>
                <p>{result.explanation}</p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleRetry}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl border-b-4 border-orange-700 bg-orange-500 px-5 py-3.5 text-base font-black text-white shadow transition hover:bg-orange-400 active:translate-y-0.5 sm:text-lg"
                >
                  <RefreshCw className="h-5 w-5" />
                  Coba Jawab Lagi!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  className="rounded-2xl border-b-4 border-slate-300 bg-white px-4 py-3.5 text-sm font-extrabold text-slate-700 hover:bg-slate-100"
                >
                  Nanti Dulu
                </button>
              </div>
            </div>
          )}

          {/* RESULT FEEDBACK: CORRECT ANSWER + COINS + STARS + EXPLANATION */}
          {result && result.correct && (
            <div className="animate-pop space-y-3 rounded-3xl border-3 border-emerald-400 bg-gradient-to-br from-emerald-50 to-yellow-50 p-4 text-center shadow-md sm:p-5">
              <div className="flex items-center justify-center gap-1.5">
                {[1, 2, 3].map((s) => {
                  const earned = (result.missionStars ?? result.earnedStars) >= s;
                  return (
                    <Star
                      key={s}
                      className={`h-11 w-11 transition-transform duration-300 ${
                        earned
                          ? "scale-110 fill-amber-400 text-amber-500 drop-shadow"
                          : "text-slate-300"
                      }`}
                    />
                  );
                })}
              </div>

              <h3 className="font-display text-2xl font-bold text-emerald-800 sm:text-3xl">
                🎉 Hebat Sekali! Jawaban Benar!
              </h3>

              {/* Reward pills */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {result.earnedCoins > 0 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-4 py-1.5 text-base font-black text-amber-900">
                    <Coins className="h-5 w-5 text-amber-600" />+
                    {result.earnedCoins} Koin
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3.5 py-1 text-sm font-extrabold text-emerald-800">
                    ✅ Latihan Ulang Berhasil!
                  </span>
                )}
                {result.earnedStars > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-yellow-400 bg-yellow-100 px-4 py-1.5 text-base font-black text-orange-800">
                    <Sparkles className="h-5 w-5 text-amber-500" />+
                    {result.earnedStars} Bintang
                  </span>
                )}
              </div>

              {/* Short explanation reinforcement */}
              <div className="rounded-2xl border-2 border-emerald-200 bg-white/90 p-3 text-left text-sm font-bold text-slate-700">
                <strong className="text-emerald-700">📘 Ingat ya: </strong>
                {result.explanation}
              </div>

              {/* Level Completed Grand Bonus! */}
              {result.levelCompleted && (
                <div className="rounded-2xl border-3 border-amber-400 bg-gradient-to-r from-amber-300 via-yellow-300 to-amber-300 p-3.5 text-slate-900 shadow">
                  <p className="inline-flex items-center gap-1.5 text-lg font-black">
                    <Trophy className="h-6 w-6 text-amber-800" />
                    LEVEL {mission.level} TAMAT (10/10 MISI)!
                  </p>
                  <p className="text-sm font-extrabold">
                    Bonus Juara: +{result.levelBonusCoins} Koin! Progress tersimpan otomatis.
                  </p>
                  {mission.level < 6 && onGoToNextLevel && (
                    <button
                      type="button"
                      onClick={() => onGoToNextLevel(mission.level + 1)}
                      className="mt-2.5 w-full rounded-xl border-b-4 border-violet-800 bg-violet-600 px-4 py-2.5 text-base font-black text-white shadow hover:bg-violet-500"
                    >
                      🚀 Lanjut ke Dunia Level {mission.level + 1} (Kelas{" "}
                      {mission.level + 1})!
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onClose();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border-b-5 border-emerald-700 bg-emerald-500 px-6 py-4 text-lg font-black text-white shadow-lg transition hover:bg-emerald-400 active:translate-y-0.5"
              >
                <CheckCircle2 className="h-6 w-6" />
                Lanjut Petualangan di Kota 3D!
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
