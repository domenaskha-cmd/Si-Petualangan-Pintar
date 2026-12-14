"use client";
import { useState } from 'react';
import { ArrowRight, Box, Check, ChevronDown, Dices, Lightbulb, LoaderCircle, Palette, Play, RotateCcw, Shirt, ShieldCheck, UsersRound, Venus, Mars } from 'lucide-react';
import { AVATAR_PRESETS, HAIR_COLORS, PANTS_COLORS, SHIRT_COLORS, SHIRT_STYLES, SKIN_COLORS, getAvatarPreset } from '@/data/avatars';
import type { AvatarConfig, AvatarId } from '@/types/game';
import CharacterStage from './CharacterStage';
import { AvatarTile, Modal, RoleIcon } from './ExplorerUI';
import { soundEngine } from '@/game/audioEngine';

function Colors({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: { name: string; hex: string }[];
  onChange: (s: string) => void;
}) {
  const list = items.some((i) => i.hex.toLowerCase() === value.toLowerCase())
    ? items
    : [{ name: 'Warna asli', hex: value }, ...items];
  return (
    <div className="studio-swatches">
      <p><b>{label}</b><small>{list.find((i) => i.hex.toLowerCase() === value.toLowerCase())?.name}</small></p>
      <div role="group" aria-label={label}>
        {list.map((c) => (
          <button
            type="button"
            key={c.hex}
            className={value.toLowerCase() === c.hex.toLowerCase() ? 'picked' : ''}
            title={c.name}
            aria-label={`${label}: ${c.name}`}
            aria-pressed={value.toLowerCase() === c.hex.toLowerCase()}
            style={{ background: c.hex }}
            onClick={() => onChange(c.hex)}
          >
            {value.toLowerCase() === c.hex.toLowerCase() && <Check size={17} strokeWidth={3} />}
          </button>
        ))}
      </div>
    </div>
  );
}

interface Props {
  config: AvatarConfig;
  onChange: (c: AvatarConfig) => void;
  onPlay: () => void;
  busy: boolean;
  error?: string;
  authenticated: boolean;
}

export default function StudioWorkspace({ config, onChange, onPlay, busy, error, authenticated }: Props) {
  const [tab, setTab] = useState<'avatar' | 'outfit' | 'color'>('avatar');
  const [filter, setFilter] = useState<'all' | 'boy' | 'girl'>('all');
  const [view, setView] = useState<'large' | 'model' | null>(null);
  const avatar = getAvatarPreset(config.avatarId);
  const index = AVATAR_PRESETS.findIndex((a) => a.id === avatar.id);
  const Gender = avatar.gender === 'boy' ? Mars : Venus;
  const choose = (id: AvatarId) => {
    soundEngine.playClick();
    onChange({ ...getAvatarPreset(id).defaultConfig });
  };
  const patch = (diff: Partial<AvatarConfig>) => {
    onChange({ ...config, ...diff });
    soundEngine.playClick();
  };
  const step = (i: number) => {
    const next = AVATAR_PRESETS[(index + i + 6) % 6].id;
    setFilter('all');
    choose(next);
  };
  const randomize = () => {
    const list = AVATAR_PRESETS.filter((x) => x.id !== avatar.id && (filter === 'all' || x.gender === filter));
    choose(list[Math.floor(Math.random() * list.length)].id);
  };
  const choices = AVATAR_PRESETS.filter((x) => filter === 'all' || x.gender === filter);

  return (
    <>
      <div className="studio-columns">
        <section className="character-showcase" aria-labelledby="chosen-name">
          <CharacterStage
            config={config}
            onStep={step}
            onInspect={() => setView('large')}
            onModel={() => setView('model')}
          />
          <div className="character-sheet">
            <div className="sheet-eyebrow">
              <span><i /> KARAKTER TERPILIH</span>
              <span className="sheet-index">NO. {String(index + 1).padStart(2, '0')} <em>/ 06</em></span>
            </div>
            <div className="sheet-name">
              <h2 id="chosen-name">{avatar.name}</h2>
              <span className="role-badge"><RoleIcon id={avatar.id} size={13} />{avatar.tagline}</span>
            </div>
            <p>{avatar.story}</p>
            <div className="sheet-tags">
              <span><Gender size={13} />{avatar.genderLabel}</span><i />
              <span><Shirt size={13} />{SHIRT_STYLES.find((s) => s.id === config.shirtStyle)?.label}</span><i />
              <span><Box size={13} />Avatar 3D</span>
            </div>
          </div>
        </section>

        <section className="character-deck" aria-label="Pengaturan dan pilihan karakter">
          <div className="studio-tabs" aria-label="Bagian kustomisasi">
            {([
              { id: 'avatar', name: 'Karakter', icon: UsersRound },
              { id: 'outfit', name: 'Pakaian', icon: Shirt },
              { id: 'color', name: 'Warna', icon: Palette },
            ] as const).map(({ id, name, icon: I }) => (
              <button
                type="button"
                key={id}
                className={tab === id ? 'current' : ''}
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
              >
                <I size={16} />{name}
              </button>
            ))}
          </div>
          <div className="deck-content">
            <div className="deck-heading">
              <div>
                <h2>{tab === 'avatar' ? 'Koleksi avatar' : tab === 'outfit' ? 'Gaya pakaian' : 'Palet karakter'}</h2>
                {tab === 'avatar' && <span className="count-pill">6 karakter</span>}
              </div>
              {tab === 'avatar' ? (
                <button className="shuffle-button" onClick={randomize} aria-label="Pilih avatar acak">
                  <Dices size={15} />Acak
                </button>
              ) : (
                <button className="shuffle-button" onClick={() => onChange({ ...avatar.defaultConfig })}>
                  <RotateCcw size={14} />Gaya asli
                </button>
              )}
            </div>

            {tab === 'avatar' ? (
              <>
                <div className="deck-subline">
                  <p>Pilih teman untuk petualanganmu.</p>
                  <label className="compact-filter">
                    <select
                      aria-label="Filter jenis karakter"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value as typeof filter)}
                    >
                      <option value="all">Semua</option>
                      <option value="boy">Laki-laki</option>
                      <option value="girl">Perempuan</option>
                    </select>
                    <ChevronDown size={11} />
                  </label>
                </div>
                <div className="studio-tiles">
                  {choices.map((a) => (
                    <AvatarTile key={a.id} avatar={a} selected={a.id === avatar.id} onClick={() => choose(a.id)} />
                  ))}
                </div>
              </>
            ) : tab === 'outfit' ? (
              <div className="outfit-controls">
                <p className="section-hint">Kenakan pakaian yang cocok dengan gayamu.</p>
                <div className="clothes-grid">
                  {SHIRT_STYLES.map((s) => (
                    <button
                      key={s.id}
                      className={s.id === config.shirtStyle ? 'current' : ''}
                      aria-pressed={s.id === config.shirtStyle}
                      onClick={() => patch({ shirtStyle: s.id })}
                    >
                      <span><Shirt size={22} /></span>
                      <div><strong>{s.label}</strong><small>{s.desc}</small></div>
                      {s.id === config.shirtStyle && <Check size={14} />}
                    </button>
                  ))}
                </div>
                <Colors label="Warna pakaian" value={config.shirtColor} items={SHIRT_COLORS} onChange={(shirtColor) => patch({ shirtColor })} />
                <Colors label="Warna bawahan" value={config.pantsColor} items={PANTS_COLORS} onChange={(pantsColor) => patch({ pantsColor })} />
              </div>
            ) : (
              <div className="color-controls">
                <p className="section-hint">Sentuh warna untuk melihat perubahan langsung.</p>
                <Colors label="Warna rambut" value={config.hairColor} items={HAIR_COLORS} onChange={(hairColor) => patch({ hairColor })} />
                <Colors label="Warna kulit" value={config.skinColor} items={SKIN_COLORS} onChange={(skinColor) => patch({ skinColor })} />
                <div className="palette-note">
                  <Palette size={18} />
                  <span>Ini gayamu! Warna pilihanmu juga ikut dipakai saat menjelajahi kota.</span>
                </div>
              </div>
            )}
          </div>

          <div className="deck-footer">
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="adventure-cta" type="button" onClick={onPlay} disabled={busy}>
              <span className="cta-play">{busy ? <LoaderCircle size={18} className="spinning" /> : <Play size={16} fill="currentColor" />}</span>
              <span>{busy ? 'Menyiapkan petualangan…' : authenticated ? 'Simpan & Mulai Petualangan' : 'Gunakan Karakter Ini'}</span>
              <ArrowRight size={19} />
            </button>
            <p><ShieldCheck size={13} /> Karakter bisa kamu ganti kapan saja.</p>
          </div>
        </section>
      </div>

      <div className="studio-tip">
        <span className="tip-lamp"><Lightbulb size={22} /></span>
        <div>
          <b>Tips petualang</b>
          <p>
            {tab === 'avatar'
              ? 'Setiap karakter bisa menjelajahi semua dunia. Pilih yang paling kamu suka!'
              : tab === 'outfit'
                ? 'Coba padukan hoodie dengan warna celana favoritmu. Semua gaya bebas dipilih.'
                : 'Gunakan tombol Gaya asli untuk mengembalikan warna awal karaktermu.'}
          </p>
        </div>
        <svg className="tip-trail" viewBox="0 0 200 55" aria-hidden="true">
          <path d="M0 45c42 0 27-40 62-32s-20 43-7 23 69-27 119-10" fill="none" stroke="#babfa6" strokeWidth="1.7" strokeDasharray="4 5" />
          <circle cx="176" cy="26" r="4" fill="#9aa78b" />
          <path d="m178 25 1-20 13 5-15 5" fill="#e4a46d" stroke="#bd9569" strokeWidth="1.5" />
        </svg>
      </div>

      {view && (
        <Modal
          wide
          title={view === 'large' ? `${avatar.name}, ${avatar.tagline}` : `Mode 3D ${avatar.name}`}
          kicker="PRATINJAU KARAKTER"
          onClose={() => setView(null)}
          className="stage-dialog"
        >
          {view === 'large' ? (
            <CharacterStage config={config} expanded onStep={step} onModel={() => setView('model')} />
          ) : (
            <div className="studio-model-view">
              <CharacterStage config={config} expanded tilt onStep={step} />
              <span className="model-3d-note">Avatar 3D • DiceBear</span>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
