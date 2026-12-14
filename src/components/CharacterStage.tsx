"use client";
import { useState, type CSSProperties } from 'react';
import { ChevronLeft, ChevronRight, Expand, Footprints, RotateCcw } from 'lucide-react';
import AvatarArt from './AvatarArt';
import MeadowScene from './MeadowScene';
import { getAvatarPreset } from '@/data/avatars';
import type { AvatarConfig } from '@/types/game';
import { soundEngine } from '@/game/audioEngine';

export function Podium() {
  return (
    <svg className="grass-podium" viewBox="0 0 260 43" aria-hidden="true">
      <ellipse cx="130" cy="34" rx="110" ry="8" fill="#53773d" opacity=".15" />
      <path d="M20 13C23 2 234 2 240 13l-3 13c-8 17-201 17-214-1z" fill="#a3a47b" />
      <path d="M20 12C21 0 237-1 240 12l-1 7c-13 16-197 18-218-1z" fill="#b8c58b" />
      <ellipse cx="130" cy="12.5" rx="110" ry="12.5" fill="#e0e5b5" />
      <ellipse cx="130" cy="12" rx="101" ry="9" fill="#ccdba2" />
      <ellipse cx="131" cy="13" rx="44" ry="6" fill="#798c5c" opacity=".31" />
    </svg>
  );
}

export default function CharacterStage({
  config,
  onInspect,
  onModel,
  onStep,
  expanded = false,
  tilt = false,
}: {
  config: AvatarConfig;
  onInspect?: () => void;
  onModel?: () => void;
  onStep?: (d: number) => void;
  expanded?: boolean;
  tilt?: boolean;
}) {
  const a = getAvatarPreset(config.avatarId);
  const [motion, setMotion] = useState(0);
  return (
    <div
      className={`forest-stage ${expanded ? 'expanded-stage' : ''} ${tilt ? 'tilt-stage' : ''}`}
      style={{ '--halo': a.backdrop } as CSSProperties}
      aria-label={`Pratinjau seluruh badan ${a.name}`}
    >
      <MeadowScene />
      <div
        className="stage-halo"
        aria-hidden="true"
        style={{ background: `radial-gradient(circle, ${a.backdrop} 0%, ${a.backdrop}d0 34%, transparent 72%)` }}
      />
      <Podium />
      <div key={`${a.id}-${motion}`} className={`stage-character ${motion ? 'avatar-hop' : ''}`}>
        <AvatarArt
          id={a.id}
          config={config}
          crop="full"
          label={`${a.name}, karakter seluruh badan di taman`}
          className={tilt ? 'avatar-art--tilt' : ''}
        />
      </div>
      <div className="stage-topline">
        <span className="preview-badge"><span /> Pratinjau karakter</span>
        {onInspect && (
          <button type="button" title="Perbesar karakter" aria-label="Perbesar karakter" onClick={onInspect}>
            <Expand size={16} />
          </button>
        )}
      </div>
      {onStep && (
        <>
          <button type="button" className="stage-prev" aria-label="Karakter sebelumnya" onClick={() => onStep(-1)}>
            <ChevronLeft size={18} />
          </button>
          <button type="button" className="stage-next" aria-label="Karakter berikutnya" onClick={() => onStep(1)}>
            <ChevronRight size={18} />
          </button>
        </>
      )}
      <div className="stage-tools">
        <button type="button" onClick={() => { setMotion((n) => n + 1); soundEngine.playJump(); }}>
          <Footprints size={13} /> Coba gerakan
        </button>
        {onModel && (
          <button type="button" onClick={onModel}>
            <RotateCcw size={13} /> Putar 3D
          </button>
        )}
      </div>
    </div>
  );
}
