"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  AudioLines,
  Check,
  CircleHelp,
  CloudCheck,
  Compass,
  Gamepad2,
  LoaderCircle,
  Map,
  Music2,
  Play,
  Save,
  Star,
  UserRound,
  UsersRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { getAvatarPreset } from "@/data/avatars";
import { LEVELS } from "@/data/levels";
import type { AvatarConfig, PlayerProfile, PlayerSummary } from "@/types/game";
import { soundEngine } from "@/game/audioEngine";
import { Brand, Modal, PlayGuide, WorldBrowser } from "./ExplorerUI";
import AvatarArt from "./AvatarArt";
import AvatarSelectScreen from "./AvatarSelectScreen";
import {
  cleanPlayerName,
  findLocalProfile,
  isLocalPlayerId,
  listDeviceNames,
  listLocalProfiles,
  persistLocalProfile,
  playerKey,
  setCurrentLocalPlayer,
  toPlayerSummary,
  upsertLocalProfile,
} from "@/lib/localPlayer";

interface Props {
  player: PlayerProfile | null;
  initialName: string;
  initialGrade: number;
  musicMuted: boolean;
  sfxMuted: boolean;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onPlay: (p: PlayerProfile) => void;
  onResume: () => void;
}

type Panel = "profile" | "worlds" | "guide" | "sound" | "saves" | "reset" | null;
type StartMode = "new" | "continue" | "reset" | "chosen";

interface PlayerResponseBody {
  player?: PlayerProfile;
  isReturning?: boolean;
  error?: string;
  code?: string;
  detail?: string;
}

function savedConfig(p: PlayerProfile): AvatarConfig {
  return {
    avatarId: p.avatarId,
    shirtStyle: p.shirtStyle,
    shirtColor: p.shirtColor,
    hairColor: p.hairColor,
    skinColor: p.skinColor,
    pantsColor: p.pantsColor,
  };
}

async function readJson(res: Response, scope: string): Promise<PlayerResponseBody | null> {
  try {
    return (await res.json()) as PlayerResponseBody;
  } catch (err) {
    console.error(`[${scope}] Respons server bukan JSON:`, err);
    return null;
  }
}

export default function LoginScreen({
  player,
  initialName,
  initialGrade,
  musicMuted,
  sfxMuted,
  onToggleMusic,
  onToggleSfx,
  onPlay,
  onResume,
}: Props) {
  const [config, setConfig] = useState<AvatarConfig>(() =>
    player ? savedConfig(player) : { ...getAvatarPreset("boy_2").defaultConfig }
  );
  const [name, setName] = useState(player?.name || initialName);
  const [grade, setGrade] = useState(player?.grade || initialGrade);
  const [panel, setPanel] = useState<Panel>(null);
  const [found, setFound] = useState<PlayerSummary | null>(null);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saves, setSaves] = useState<PlayerSummary[]>([]);
  const [savesBusy, setSavesBusy] = useState(false);
  const [savesError, setSavesError] = useState(false);
  const [notice, setNotice] = useState("");
  const runLock = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const avatar = getAvatarPreset(config.avatarId);

  const matched =
    found && playerKey(found.name) === playerKey(name) ? found : null;

  const close = () => {
    if (!runLock.current) {
      setPanel(null);
      setError("");
    }
  };
  const openProfile = () => {
    setError("");
    setPanel("profile");
  };

  useEffect(() => {
    if (!initialName || player) return;
    const t = setTimeout(() => {
      setName((n) => n || initialName);
      setGrade(initialGrade);
    }, 0);
    return () => clearTimeout(t);
  }, [initialName, initialGrade, player]);

  // Look up an existing profile by name. If the server is unreachable or has no
  // record, fall back to the copy stored on this device so returning players
  // still see "Lanjutkan Game".
  useEffect(() => {
    const displayName = cleanPlayerName(name);
    if (panel !== "profile" || displayName.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/players/lookup?name=${encodeURIComponent(displayName)}`,
          { cache: "no-store", signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        if (res.ok) {
          const data = (await res.json()) as { player?: PlayerSummary | null };
          if (controller.signal.aborted) return;
          if (data.player) {
            setFound(data.player);
            setGrade(data.player.grade);
            return;
          }
        } else {
          console.warn("[Cari pemain] server menjawab HTTP", res.status, "— memeriksa simpanan lokal.");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.warn("[Cari pemain] gagal menghubungi server, memeriksa simpanan lokal:", err);
        }
      }
      if (controller.signal.aborted) return;
      const local = findLocalProfile(displayName);
      if (local) {
        setFound(toPlayerSummary(local));
        setGrade(local.grade);
      } else {
        setFound(null);
      }
    }, 220);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [name, panel]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const remembered = async () => {
    setPanel("saves");
    setSavesBusy(true);
    setSavesError(false);
    try {
      const names = listDeviceNames([initialName, name]);
      const rows: PlayerSummary[] = [];
      for (const n of names) {
        let loaded: PlayerSummary | null = null;
        try {
          const res = await fetch(`/api/players/lookup?name=${encodeURIComponent(n)}`, {
            cache: "no-store",
          });
          if (res.ok) {
            const data = (await res.json()) as { player?: PlayerSummary | null };
            loaded = data.player ?? null;
          } else {
            console.warn("[Daftar pemain] server menjawab HTTP", res.status, "untuk", n);
          }
        } catch (err) {
          console.error("[Daftar pemain] gagal menghubungi server untuk", n, err);
        }
        if (!loaded) {
          const local = findLocalProfile(n);
          if (local) loaded = toPlayerSummary(local);
        }
        if (loaded) rows.push(loaded);
      }
      const seen = new Set<string>();
      const unique: PlayerSummary[] = [];
      for (const row of rows) {
        const key = playerKey(row.name);
        if (seen.has(key)) continue;
        seen.add(key);
        unique.push(row);
      }
      if (unique.length > 0) {
        setSaves(unique);
      } else {
        const localAll = listLocalProfiles().map(toPlayerSummary);
        setSaves(localAll);
        setSavesError(localAll.length === 0 && names.length > 0);
      }
    } catch (err) {
      console.error("[Daftar pemain] gagal memuat daftar:", err);
      setSavesError(true);
    } finally {
      setSavesBusy(false);
    }
  };

  /**
   * Dipanggil saat tombol "Mulai Petualangan" / "Lanjutkan Game" ditekan.
   *
   * Alur:
   *   1. Validasi nama & kelas → pesan spesifik kalau tidak valid.
   *   2. Simpan profil (nama, kelas, karakter) ke state + localStorage DULU.
   *   3. Sinkron ke server / database bila memungkinkan (ada batas waktu).
   *   4. Kalau server/database bermasalah: error asli dicatat via console.error,
   *      lalu pemain tetap masuk game dalam "mode lokal" memakai simpanan tadi.
   */
  const start = async (mode: StartMode = "new") => {
    if (runLock.current) return;

    const displayName = cleanPlayerName(name);
    const sameSessionPlayer =
      Boolean(player) && playerKey(displayName) === playerKey(player?.name ?? "") && mode !== "reset";

    if (!sameSessionPlayer) {
      if (displayName.length < 2) {
        setError("Nama minimal 2 huruf. Yuk tulis nama lengkapmu dulu ya.");
        input.current?.focus();
        return;
      }
      if (displayName.length > 60) {
        setError("Nama terlalu panjang, maksimal 60 huruf ya.");
        input.current?.focus();
        return;
      }
    }
    if (!Number.isInteger(grade) || grade < 1 || grade > 6) {
      setError("Kelas belum dipilih. Pilih angka 1 sampai 6 dulu ya.");
      return;
    }

    runLock.current = true;
    setBusy(true);
    setError("");
    soundEngine.unlock();
    soundEngine.playClick();

    const enterGame = (profile: PlayerProfile) => {
      runLock.current = false;
      setBusy(false);
      setCurrentLocalPlayer(profile);
      onPlay(profile);
    };

    // (1) Selalu simpan ke localStorage lebih dulu: nama, kelas, karakter.
    const localProfile = upsertLocalProfile({
      name: sameSessionPlayer && player ? player.name : displayName,
      grade,
      config,
      reset: mode === "reset",
      soundMuted: sfxMuted,
      musicMuted,
    });
    persistLocalProfile(localProfile);

    // (2) Pemain yang sedang berada di Studio (datang dari kota).
    if (sameSessionPlayer && player) {
      let updated: PlayerProfile = {
        ...player,
        ...config,
        grade,
        avatarConfigured: true,
        soundMuted: sfxMuted,
        musicMuted,
        updatedAt: new Date().toISOString(),
      };
      if (!isLocalPlayerId(player.id)) {
        try {
          const res = await fetch(`/api/players/${player.id}/avatar`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(config),
          });
          const data = await readJson(res, "Studio");
          if (!res.ok || !data?.player) {
            throw new Error(`HTTP ${res.status} ${data?.error ?? ""} ${data?.detail ?? ""}`.trim());
          }
          updated = data.player;
        } catch (err) {
          console.error("[Studio] Gagal menyimpan avatar ke server; memakai simpanan lokal:", err);
        }
      }
      persistLocalProfile(updated);
      enterGame(updated);
      return;
    }

    // (3) Coba sinkron ke server.
    let serverPlayer: PlayerProfile | null = null;
    let serverReturning = false;
    let validationMessage: string | null = null;

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 10000);
      let res: Response;
      try {
        res = await fetch("/api/players/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: displayName,
            grade,
            mode: mode === "reset" ? "reset" : mode === "continue" ? "continue" : "auto",
            avatarId: config.avatarId,
            musicMuted,
            soundMuted: sfxMuted,
          }),
          signal: controller.signal,
        });
      } finally {
        window.clearTimeout(timer);
      }
      const data = await readJson(res, "Mulai Petualangan");
      if (res.ok && data?.player) {
        serverPlayer = data.player;
        serverReturning = Boolean(data.isReturning);
      } else if (res.status === 400) {
        validationMessage = data?.error ?? "Data profil belum lengkap atau tidak valid.";
        console.warn("[Mulai Petualangan] Validasi server menolak:", data);
      } else {
        console.error(
          `[Mulai Petualangan] Server gagal (HTTP ${res.status} ${data?.code ?? "TANPA_KODE"}): ${data?.error ?? "tanpa pesan"}${
            data?.detail ? ` — detail: ${data.detail}` : ""
          }`
        );
      }
    } catch (err) {
      console.error("[Mulai Petualangan] Server tidak bisa dihubungi; melanjutkan dengan simpanan lokal:", err);
    }

    if (validationMessage) {
      runLock.current = false;
      setBusy(false);
      setError(validationMessage);
      return;
    }

    if (serverPlayer) {
      let finalPlayer = serverPlayer;
      const mustSaveAvatar =
        !serverReturning ||
        !finalPlayer.avatarConfigured ||
        dirty ||
        mode === "chosen" ||
        mode === "new" ||
        mode === "reset";
      if (mustSaveAvatar) {
        try {
          const res = await fetch(`/api/players/${finalPlayer.id}/avatar`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(config),
          });
          const data = await readJson(res, "Mulai Petualangan");
          if (!res.ok || !data?.player) {
            throw new Error(`HTTP ${res.status} ${data?.error ?? ""} ${data?.detail ?? ""}`.trim());
          }
          finalPlayer = data.player;
        } catch (err) {
          console.error("[Mulai Petualangan] Gagal menyimpan avatar ke server; memakai pilihan di perangkat:", err);
          finalPlayer = { ...finalPlayer, ...config, avatarConfigured: true };
        }
      }
      persistLocalProfile(finalPlayer);
      enterGame(finalPlayer);
      return;
    }

    // (4) Server/database tidak tersedia → tetap masuk game, progres tersimpan lokal.
    console.warn(
      `[Mulai Petualangan] Masuk mode lokal untuk "${displayName}" (kelas ${grade}, karakter ${avatar.name}).`
    );
    enterGame(localProfile);
  };

  const play = () => {
    if (player) {
      void start("chosen");
    } else {
      openProfile();
    }
  };

  return (
    <div className="explorer-app studio-shell">
      <header className="exp-topbar studio-header">
        <div className="studio-container topbar-content">
          <button className="brand-button" aria-label="Buka lobi Si Petualangan Pintar" onClick={openProfile}>
            <Brand />
          </button>
          <nav className="exp-nav" aria-label="Navigasi utama">
            <button
              className={panel === "profile" || panel === "saves" ? "active" : ""}
              onClick={openProfile}
            >
              <Gamepad2 size={17} />
              <span>Lobi Game</span>
            </button>
            <button
              className={panel !== "worlds" && panel !== "profile" && panel !== "saves" ? "active" : ""}
              onClick={() => {
                close();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              <UsersRound size={17} />
              <span>Studio Karakter</span>
            </button>
            <button className={panel === "worlds" ? "active" : ""} onClick={() => setPanel("worlds")}>
              <Map size={17} />
              <span>Dunia Belajar</span>
            </button>
          </nav>
          <div className="header-actions">
            <button className="sound-pill" onClick={() => setPanel("sound")} aria-label="Pengaturan suara">
              {sfxMuted && musicMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span>Suara</span>
              <i className={sfxMuted && musicMuted ? "off" : ""} />
            </button>
            <span className="header-separator" />
            <button className="help-button" onClick={() => setPanel("guide")} aria-label="Panduan bermain">
              <CircleHelp size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="studio-container studio-main">
        <AvatarSelectScreen
          config={config}
          onChange={(c) => {
            setConfig(c);
            setDirty(true);
            setError("");
          }}
          onPlay={play}
          busy={busy}
          error={!panel ? error : undefined}
          authenticated={!!player}
          inCity={!!player}
          onResume={onResume}
        />
      </main>

      <footer className="studio-footer">
        <div className="studio-container">
          <span><Compass size={14} /> Si Petualangan Pintar</span>
          <p><span className="green-dot" /> Belajar sambil berpetualang</p>
        </div>
      </footer>

      {notice && (
        <div className="exp-toast" role="status">
          <Check size={16} />
          {notice}
          <button onClick={() => setNotice("")} aria-label="Tutup notifikasi"><X size={14} /></button>
        </div>
      )}

      {panel === "profile" && (
        <Modal
          title={matched ? "Selamat datang kembali!" : "Mulai petualanganmu"}
          kicker="PROFIL PEMAIN"
          onClose={close}
          className="player-dialog"
        >
          <p className="dialog-intro">
            {matched
              ? "Progresmu sudah ditemukan. Lanjutkan dari tempat terakhir."
              : "Cukup isi nama dan kelasmu. Tidak perlu email atau kata sandi."}
          </p>
          <div className="profile-companion">
            <span><AvatarArt id={matched?.avatarId ?? config.avatarId} crop="face" decorative className="profile-art" /></span>
            <div>
              <small>{matched ? "AVATAR TERSIMPAN" : "KARAKTER PILIHAN"}</small>
              <strong>{getAvatarPreset(matched?.avatarId ?? config.avatarId).name}</strong>
            </div>
            <span className="ready-chip"><i /> Siap bermain</span>
          </div>
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              void start(matched ? "continue" : "new");
            }}
          >
            <label htmlFor="player-name-input" className="field-label">Nama lengkap</label>
            <div className={`name-field ${error ? "invalid" : ""}`}>
              <UserRound size={17} />
              <input
                ref={input}
                id="player-name-input"
                placeholder="Tulis namamu di sini"
                value={name}
                maxLength={60}
                autoComplete="off"
                aria-invalid={error ? true : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  setFound(null);
                  setError("");
                }}
              />
            </div>
            <fieldset className="grade-field">
              <legend className="field-label">Pilih kelas</legend>
              <div className="grade-picks">
                {LEVELS.map((l) => (
                  <button
                    key={l.level}
                    type="button"
                    aria-label={`Kelas ${l.level}`}
                    aria-pressed={grade === l.level}
                    className={grade === l.level ? "on" : ""}
                    onClick={() => {
                      setGrade(l.level);
                      setError("");
                    }}
                  >
                    {l.level}
                  </button>
                ))}
              </div>
            </fieldset>
            {matched && (
              <p className="saved-summary">
                <span><Star size={13} />{matched.stars} bintang</span>
                <span>{matched.coins} koin</span>
                <span>{matched.completedCount}/60 misi</span>
              </p>
            )}
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="adventure-cta login-cta" type="submit" disabled={busy}>
              {busy ? <LoaderCircle size={17} className="spinning" /> : <Play size={15} fill="currentColor" />}
              <span>{busy ? "Memuat permainan…" : matched ? "Lanjutkan Game" : "Mulai Petualangan"}</span>
              <ArrowRight size={17} />
            </button>
          </form>
          {matched && dirty && (
            <button disabled={busy} className="swap-save" onClick={() => void start("chosen")}>
              Gunakan gaya {avatar.name} & lanjutkan <ArrowRight size={13} />
            </button>
          )}
          <div className="profile-links">
            <button type="button" onClick={() => void remembered()}>
              <Save size={13} />Permainan tersimpan
            </button>
            {matched && <button type="button" onClick={() => setPanel("reset")}>Mulai ulang</button>}
          </div>
        </Modal>
      )}

      {panel === "worlds" && (
        <Modal title="Dunia belajar" kicker="ATLAS PETUALANGAN" wide onClose={close}>
          <WorldBrowser
            selected={grade}
            onSelect={(n) => {
              setGrade(n);
              setPanel("profile");
              setNotice(`Dunia ${n} dipilih: ${LEVELS[n - 1].worldName}`);
            }}
          />
        </Modal>
      )}

      {panel === "guide" && (
        <Modal title="Cara bermain" kicker="PANDUAN PETUALANG" onClose={close}>
          <PlayGuide />
          <button className="exp-primary modal-okay" onClick={close}>Siap, mengerti <Check size={15} /></button>
        </Modal>
      )}

      {panel === "sound" && (
        <Modal title="Pengaturan suara" kicker="SUASANA PERMAINAN" onClose={close}>
          <div className="audio-settings">
            {[
              { icon: Music2, t: "Musik petualangan", s: "Melodi ceria selama bermain", muted: musicMuted, toggle: onToggleMusic },
              { icon: AudioLines, t: "Efek suara", s: "Langkah, koin, dan interaksi", muted: sfxMuted, toggle: onToggleSfx },
            ].map(({ icon: I, t, s, muted, toggle }) => (
              <div className="audio-row" key={t}>
                <I size={23} />
                <span><b>{t}</b><small>{s}</small></span>
                <button
                  role="switch"
                  aria-checked={!muted}
                  aria-label={t}
                  className={"exp-switch " + (!muted ? "on" : "")}
                  onClick={() => {
                    toggle();
                    if (muted) soundEngine.unlock();
                  }}
                >
                  <i />
                </button>
              </div>
            ))}
          </div>
        </Modal>
      )}

      {panel === "saves" && (
        <Modal title="Permainan tersimpan" kicker="BUKU PETUALANG" onClose={close}>
          {savesBusy ? (
            <p className="empty-note"><LoaderCircle size={19} className="spinning" /> Mencari profil…</p>
          ) : savesError ? (
            <div className="empty-note">
              Belum bisa memuat profil.{" "}
              <button className="text-link" onClick={() => void remembered()}>Coba lagi</button>
            </div>
          ) : saves.length > 0 ? (
            <div className="save-list">
              {saves.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setFound(p);
                    setName(p.name);
                    setGrade(p.grade);
                    setDirty(false);
                    setPanel("profile");
                  }}
                >
                  <span className="mini-vector"><AvatarArt id={p.avatarId} crop="face" decorative /></span>
                  <span><b>{p.name}</b><small>Kelas {p.grade} · {p.completedCount} misi selesai</small></span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty-save">
              <CloudCheck size={33} />
              <h3>Belum ada profil di perangkat ini</h3>
              <p>Sudah pernah bermain? Masukkan nama yang sama untuk memuat progresmu.</p>
              <button className="exp-primary" onClick={openProfile}>Isi nama pemain</button>
            </div>
          )}
        </Modal>
      )}

      {panel === "reset" && (
        <Modal title="Mulai dari awal?" kicker="KONFIRMASI" onClose={close}>
          <p className="dialog-intro">
            Semua misi, koin, dan bintang milik <b>{name}</b> akan dihapus. Progres ini tidak dapat dikembalikan.
          </p>
          <div className="confirm-actions">
            <button className="exp-secondary" onClick={openProfile}>Batal</button>
            <button disabled={busy} className="exp-primary" onClick={() => void start("reset")}>Mulai ulang</button>
          </div>
          {error && <p className="field-error" role="alert">{error}</p>}
        </Modal>
      )}
    </div>
  );
}
