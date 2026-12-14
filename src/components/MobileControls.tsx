"use client";

import { useRef, useState } from "react";
import { ArrowUp, MessageCircle, Sparkles, Zap } from "lucide-react";
import type { MissionDefinition } from "@/types/game";
import { soundEngine } from "@/game/audioEngine";

interface MobileControlsProps {
  nearbyMission: MissionDefinition | null;
  nearbyPortal: boolean;
  sprintActive: boolean;
  onJoystickChange: (x: number, y: number) => void;
  onJump: () => void;
  onToggleSprint: () => void;
  onInteract: () => void;
}

const MAX_RADIUS = 44;

export default function MobileControls({
  nearbyMission,
  nearbyPortal,
  sprintActive,
  onJoystickChange,
  onJump,
  onToggleSprint,
  onInteract,
}: MobileControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const ptrIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // +y is forward (up on screen = negative dy)
    onJoystickChange(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const handleJoyDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (ptrIdRef.current !== null) return;
    soundEngine.unlock();
    ptrIdRef.current = e.pointerId;
    setActive(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent) => {
    if (ptrIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent) => {
    if (ptrIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    ptrIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onJoystickChange(0, 0);
  };

  const canInteract = Boolean(nearbyMission) || nearbyPortal;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between px-4 pb-5 sm:px-7 sm:pb-7">
      {/* Left: Virtual Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={baseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Joystick Jalan"
          className={`relative flex h-32 w-32 touch-none select-none items-center justify-center rounded-full border-4 shadow-2xl backdrop-blur-md transition-colors sm:h-36 sm:w-36 ${
            active
              ? "border-amber-300 bg-slate-900/45"
              : "border-white/75 bg-slate-900/30"
          }`}
        >
          {/* Subtle directional guide dots */}
          <span className="pointer-events-none absolute top-2.5 text-xs font-black text-white/70">
            ▲
          </span>
          <span className="pointer-events-none absolute bottom-2.5 text-xs font-black text-white/70">
            ▼
          </span>
          <span className="pointer-events-none absolute left-3 text-xs font-black text-white/70">
            ◀
          </span>
          <span className="pointer-events-none absolute right-3 text-xs font-black text-white/70">
            ▶
          </span>

          {/* Movable thumbstick knob */}
          <div
            className="pointer-events-none flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-gradient-to-br from-amber-300 to-amber-500 shadow-[0_6px_16px_rgba(0,0,0,0.35)] sm:h-16 sm:w-16"
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          >
            <div className="h-5 w-5 rounded-full bg-white/50" />
          </div>
        </div>
        <span className="rounded-full bg-slate-900/55 px-2.5 py-0.5 text-[11px] font-extrabold text-white backdrop-blur">
          JALAN • WASD
        </span>
      </div>

      {/* Right: Action Buttons (INTERAKSI, LARI, LONCAT) */}
      <div className="pointer-events-auto flex flex-col items-end gap-3">
        {/* Big Golden Interact Button (pulses when close to NPC or Portal!) */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            soundEngine.unlock();
            if (canInteract) {
              onInteract();
            } else {
              soundEngine.playClick();
              onInteract();
            }
          }}
          className={`flex items-center justify-center gap-2 rounded-full border-4 border-white px-5 py-3.5 text-sm font-black shadow-2xl transition active:scale-90 sm:px-6 sm:py-4 sm:text-base ${
            canInteract
              ? "animate-bounce bg-gradient-to-b from-yellow-300 to-amber-500 text-slate-900 ring-4 ring-yellow-300/70"
              : "bg-slate-900/45 text-white/80 backdrop-blur-md hover:bg-slate-900/60"
          }`}
        >
          {nearbyPortal ? (
            <>
              <Sparkles className="h-5 w-5" />
              <span>BUKA PORTAL</span>
            </>
          ) : nearbyMission ? (
            <>
              <MessageCircle className="h-5 w-5 fill-slate-900/20" />
              <span>BICARA • MISI #{nearbyMission.missionIndex}</span>
            </>
          ) : (
            <>
              <MessageCircle className="h-5 w-5" />
              <span>INTERAKSI</span>
            </>
          )}
        </button>

        {/* Bottom row: LARI & LONCAT */}
        <div className="flex items-end gap-3">
          {/* LARI (Sprint Toggle) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              soundEngine.unlock();
              soundEngine.playClick();
              onToggleSprint();
            }}
            aria-label="Tombol Lari"
            className={`flex h-16 w-16 touch-none select-none flex-col items-center justify-center rounded-full border-4 border-white font-black shadow-2xl transition active:scale-90 sm:h-20 sm:w-20 ${
              sprintActive
                ? "bg-gradient-to-b from-orange-400 to-red-500 text-white ring-4 ring-orange-300"
                : "bg-orange-500/85 text-white backdrop-blur hover:bg-orange-500"
            }`}
          >
            <Zap
              className={`h-6 w-6 sm:h-7 sm:w-7 ${
                sprintActive ? "fill-yellow-200 text-yellow-200" : ""
              }`}
            />
            <span className="text-[10px] leading-none font-black sm:text-xs">
              {sprintActive ? "CEPAT!" : "LARI"}
            </span>
          </button>

          {/* LONCAT (Jump) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onJump();
            }}
            aria-label="Tombol Loncat"
            className="flex h-20 w-20 touch-none select-none flex-col items-center justify-center rounded-full border-4 border-white bg-gradient-to-b from-emerald-400 to-green-600 font-black text-white shadow-2xl transition hover:from-emerald-300 hover:to-green-500 active:scale-90 sm:h-24 sm:w-24"
          >
            <ArrowUp className="h-8 w-8 stroke-[3] sm:h-9 sm:w-9" />
            <span className="text-[11px] leading-none font-black sm:text-xs">
              LONCAT
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
