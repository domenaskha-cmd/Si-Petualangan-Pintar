"use client";

import { ArrowLeft, Sparkles } from "lucide-react";
import type { AvatarConfig } from "@/types/game";
import StudioWorkspace from "./StudioWorkspace";

interface AvatarSelectScreenProps {
  config: AvatarConfig;
  onChange: (next: AvatarConfig) => void;
  onPlay: () => void;
  busy: boolean;
  error?: string;
  authenticated: boolean;
  /** True when the studio is opened from the city to change the avatar. */
  inCity?: boolean;
  onResume?: () => void;
}

/**
 * "Studio Karakter" — layar pemilihan avatar.
 *
 * Sumber gambar avatar hanya `AvatarPreset.avatarUrl`, yaitu URL DiceBear:
 *   https://api.dicebear.com/9.x/adventurer-3d/svg?seed=<NamaKarakter>
 * Properti itu dirender oleh <AvatarArt> (tag <img> biasa).
 *
 * Catatan: `AvatarPreset` TIDAK memiliki properti `artwork` maupun `portrait`,
 * jadi file ini tidak pernah memakainya. Jangan menambah fallback ke file lokal.
 */
export default function AvatarSelectScreen({
  config,
  onChange,
  onPlay,
  busy,
  error,
  authenticated,
  inCity = false,
  onResume,
}: AvatarSelectScreenProps) {
  return (
    <>
      <div className="studio-heading">
        <div>
          <p className="studio-eyebrow"><span /> RUANG PERSONALISASI</p>
          <h1>
            Studio Karakter <Sparkles aria-hidden="true" />
          </h1>
          <p>Pilih avatarmu, atur gayanya, dan bersiap untuk petualangan seru!</p>
        </div>
        {inCity && onResume ? (
          <button className="back-world" onClick={onResume}>
            <ArrowLeft size={15} />Kembali ke kota
          </button>
        ) : (
          <div className="studio-steps" aria-label="Langkah 1 dari 3: Pilih karakter">
            <span className="now"><b>1</b> Karakter</span><i />
            <span><b>2</b> Profil</span><i />
            <span><b>3</b> Bermain</span>
          </div>
        )}
      </div>

      <StudioWorkspace
        config={config}
        onChange={onChange}
        onPlay={onPlay}
        busy={busy}
        error={error}
        authenticated={authenticated}
      />
    </>
  );
}
