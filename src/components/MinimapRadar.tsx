"use client";

import type { MissionDefinition } from "@/types/game";
import { PORTAL_POSITION } from "@/data/levels";

interface MinimapRadarProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  missions: MissionDefinition[];
  completedIndices: Set<number>;
  onOpenMissionList: () => void;
}

const WORLD_SPAN = 120; // -60 to +60 mapped to 0..100%

function toPct(val: number): number {
  return Math.max(4, Math.min(96, ((val + WORLD_SPAN / 2) / WORLD_SPAN) * 100));
}

export default function MinimapRadar({
  playerX,
  playerZ,
  playerRotY,
  missions,
  completedIndices,
  onOpenMissionList,
}: MinimapRadarProps) {
  // Player heading angle in screen coordinates (0 deg = Up / -Z)
  const headingDeg = (-playerRotY * 180) / Math.PI + 180;

  return (
    <button
      type="button"
      onClick={onOpenMissionList}
      title="Ketuk untuk buka Daftar 10 Misi"
      className="group relative h-24 w-24 overflow-hidden rounded-2xl border-3 border-white bg-emerald-400/90 shadow-xl backdrop-blur transition hover:scale-105 active:scale-95 sm:h-32 sm:w-32 sm:rounded-3xl sm:border-4"
    >
      {/* Ring road */}
      <div
        className="absolute border-4 border-slate-700/80 sm:border-[6px]"
        style={{
          left: "21%",
          top: "21%",
          width: "58%",
          height: "58%",
        }}
      />

      {/* Cross pedestrian boulevards */}
      <div className="absolute top-[14%] left-[47%] h-[72%] w-[6%] bg-amber-200/90" />
      <div className="absolute top-[47%] left-[14%] h-[6%] w-[72%] bg-amber-200/90" />

      {/* Central plaza fountain */}
      <div className="absolute top-1/2 left-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-sky-400 sm:h-5 sm:w-5" />

      {/* SD Pintar School */}
      <div
        className="absolute h-2.5 w-4 -translate-x-1/2 -translate-y-1/2 rounded-xs bg-red-600 shadow-xs sm:h-3 sm:w-5"
        style={{ left: `${toPct(0)}%`, top: `${toPct(-22)}%` }}
      />

      {/* Portal 6 Dunia marker */}
      <div
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-violet-600"
        style={{
          left: `${toPct(PORTAL_POSITION.x)}%`,
          top: `${toPct(PORTAL_POSITION.z)}%`,
        }}
      />

      {/* 10 Mission dots */}
      {missions.map((m) => {
        const done = completedIndices.has(m.missionIndex);
        const color = done
          ? "bg-emerald-600 border-white"
          : m.category === "numerasi"
          ? "bg-amber-400 border-amber-900 animate-pulse"
          : "bg-sky-400 border-sky-900 animate-pulse";
        return (
          <span
            key={m.missionIndex}
            className={`absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border shadow-xs sm:h-3 sm:w-3 ${color}`}
            style={{
              left: `${toPct(m.position.x)}%`,
              top: `${toPct(m.position.z)}%`,
            }}
          />
        );
      })}

      {/* Player directional arrow */}
      <div
        className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
        style={{
          left: `${toPct(playerX)}%`,
          top: `${toPct(playerZ)}%`,
          transform: `translate(-50%, -50%) rotate(${headingDeg}deg)`,
        }}
      >
        <div className="h-0 w-0 border-r-[5px] border-b-[11px] border-l-[5px] border-r-transparent border-b-rose-600 border-l-transparent drop-shadow-[0_0_2px_#fff] sm:border-r-[6px] border-b-[13px] sm:border-l-[6px]" />
      </div>

      {/* Compass N badge */}
      <span className="absolute top-1 left-1/2 -translate-x-1/2 rounded bg-slate-900/60 px-1 text-[8px] font-black text-white">
        U
      </span>
      <span className="absolute right-1 bottom-1 left-1 rounded-md bg-slate-900/60 py-0.5 text-center text-[8px] font-black text-white sm:text-[9px]">
        PETA MISI
      </span>
    </button>
  );
}
