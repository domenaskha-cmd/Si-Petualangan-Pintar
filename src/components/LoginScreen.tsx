"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft, ArrowRight, AudioLines, Backpack, Check, CircleHelp, CloudCheck, Compass, Flag, Gamepad2, Globe2, House, LoaderCircle, Map, MapPin, Music2, Play, RotateCcw, Save, ShieldCheck, Sparkles, UserRound, UsersRound, Volume2, VolumeX, X,
} from "lucide-react";
import { AVATAR_PRESETS, getAvatarPreset, type AvatarPreset } from "@/data/avatars";
import { LEVELS } from "@/data/levels";
import type { AvatarId, PlayerProfile, PlayerSummary } from "@/types/game";
import { soundEngine } from "@/game/audioEngine";
import { AvatarTile, Brand, LearningFeatures, Modal, PlayGuide, RoleIcon, WorldBrowser } from "./ExplorerUI";

interface LoginScreenProps {
  initialName?: string; initialGrade?: number; musicMuted: boolean; sfxMuted: boolean;
  onToggleMusic: () => void; onToggleSfx: () => void;
  onAuthenticated: (p: PlayerProfile, options: { goDirectToPlay: boolean; suggestedAvatar?: AvatarId }) => void;
}
type Panel = "worlds" | "guide" | "audio" | "character" | "saves" | "reset" | null;
type Filter = "all" | "boy" | "girl";
const normalize = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("id");

export default function LoginScreen({ initialName = "", initialGrade = 1, musicMuted, sfxMuted, onToggleMusic, onToggleSfx, onAuthenticated }: LoginScreenProps) {
  const [name, setName] = useState(initialName), [grade, setGrade] = useState(initialGrade);
  const [matched, setMatched] = useState<PlayerSummary | null>(null);
  const [pending, setPending] = useState(false), [error, setError] = useState("");
  const [selected, setSelected] = useState<AvatarId>("boy_1"), [explicit, setExplicit] = useState(false);
  const [inspected, setInspected] = useState<AvatarId>("boy_1");
  const [panel, setPanel] = useState<Panel>(null), [filter, setFilter] = useState<Filter>("all");
  const [nav, setNav] = useState<"lobby" | "avatars">("lobby");
  const [notice, setNotice] = useState("");
  const [saves, setSaves] = useState<PlayerSummary[]>([]), [savesBusy, setSavesBusy] = useState(false), [savesError, setSavesError] = useState(false);
  const input = useRef<HTMLInputElement>(null), gallery = useRef<HTMLElement>(null), form = useRef<HTMLElement>(null);
  const busy = useRef(false);
  const match = matched && normalize(matched.name) === normalize(name) ? matched : null;
  const chosen = !explicit && match ? match.avatarId : selected;
  const avatar = getAvatarPreset(inspected);
  const idx = AVATAR_PRESETS.findIndex(a => a.id === inspected);
  const close = useCallback(() => setPanel(null), []);

  useEffect(() => {
    if(!initialName) return;
    const t=setTimeout(()=>{setName(n=> n || initialName); setGrade(initialGrade);},0);
    return ()=>clearTimeout(t);
  }, [initialName, initialGrade]);
  useEffect(() => {
    if(name.trim().length < 2) return;
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/players/lookup?name=${encodeURIComponent(name.trim())}`, {signal:controller.signal,cache:"no-store"});
        if(!r.ok) return;
        const data = await r.json();
        if(controller.signal.aborted) return;
        setMatched(data.player ?? null);
        if(data.player) setGrade(data.player.grade);
      } catch { /* Login is still available if the lookup has not finished. */ }
    }, 280);
    return () => { clearTimeout(t); controller.abort(); };
  }, [name]);
  useEffect(() => { if (!notice) return; const t = setTimeout(()=>setNotice(""),3400); return ()=>clearTimeout(t); }, [notice]);
  const focusForm = () => { setNav("lobby"); form.current?.scrollIntoView({block:"center",behavior:"smooth"}); input.current?.focus({preventScroll:true}); };

  const login = async (mode: "auto" | "continue" | "reset" = "auto", editAvatar = false) => {
    if(busy.current) return;
    setError("");
    if(name.trim().length < 2) { setError("Tulis namamu dulu, minimal 2 huruf ya."); input.current?.focus(); return; }
    busy.current = true; setPending(true); soundEngine.unlock(); soundEngine.playClick();
    try {
      const res = await fetch("/api/players/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({name:name.trim(),grade,mode,avatarId:chosen,musicMuted,soundMuted:sfxMuted}) });
      const d = await res.json();
      if (!res.ok || !d.player) throw new Error(d.error || "Game belum bisa dimuat. Coba lagi sebentar, ya.");
      const player = d.player as PlayerProfile;
      try {
        const n: unknown = JSON.parse(localStorage.getItem("spp_device_players") || "[]");
        const names: string[] = Array.isArray(n) ? n.filter((x): x is string => typeof x === "string") : [];
        localStorage.setItem("spp_device_players",JSON.stringify([player.name,...names.filter(x=>normalize(x)!==normalize(player.name))].slice(0,10)));
      } catch { /* Storage is optional; the server remains the source of truth. */ }
      const changing = explicit && selected !== player.avatarId;
      onAuthenticated(player, { goDirectToPlay: !!d.isReturning && player.avatarConfigured && !editAvatar && !changing, suggestedAvatar: explicit || !player.avatarConfigured ? chosen : undefined });
    } catch (e) { setError(e instanceof Error && !e.message.includes("fetch") ? e.message : "Koneksi terputus. Periksa internetmu dan coba lagi."); }
    finally { busy.current = false; setPending(false); }
  };

  const openSaves = async () => {
    setPanel("saves"); setSavesBusy(true); setSavesError(false);
    try {
      const stored: unknown = JSON.parse(localStorage.getItem("spp_device_players") || "[]");
      const names = Array.from(new Set([...(Array.isArray(stored) ? stored : []), initialName].filter((s):s is string=>typeof s === "string" && s.trim().length>=2))).slice(0,10);
      const rows = await Promise.all(names.map(async n => { const r = await fetch(`/api/players/lookup?name=${encodeURIComponent(n)}`,{cache:"no-store"}); if(!r.ok) throw Error(); return (await r.json()).player as PlayerSummary | null; }));
      setSaves(rows.filter((p):p is PlayerSummary=>p!==null));
    } catch { setSavesError(true); }
    finally { setSavesBusy(false); }
  };
  const inspect = (a: AvatarPreset) => { setInspected(a.id); setPanel("character"); };
  const moveInspection = (d:number) => setInspected(AVATAR_PRESETS[(idx+d+6)%6].id);
  const selectAvatar = () => { setSelected(inspected); setExplicit(true); close(); setNotice(`${avatar.name} siap menemani petualanganmu!`); soundEngine.playClick(); };

  return <div className="explorer-app">
    <header className="exp-topbar"><div className="exp-container topbar-content">
      <button className="brand-button" aria-label="Si Petualangan Pintar, kembali ke lobi" onClick={()=>{close();setNav("lobby");window.scrollTo({top:0,behavior:"smooth"});}}><Brand/></button>
      <nav className="exp-nav" aria-label="Navigasi utama">
        <button className={nav==='lobby' && panel!=='worlds'?'active':''} onClick={()=>{close();setNav("lobby");window.scrollTo({top:0,behavior:"smooth"});}}><House size={17}/><span>Lobi Game</span></button>
        <button className={panel==='worlds'?'active':''} onClick={()=>setPanel("worlds")}><Map size={17}/><span>Dunia Belajar</span></button>
        <button className={nav==='avatars'&& panel!=='worlds'?'active':''} onClick={()=>{close();setNav("avatars");gallery.current?.scrollIntoView({behavior:"smooth",block:"start"});}}><UsersRound size={17}/><span>Galeri Avatar</span></button>
      </nav>
      <div className="header-actions"><button className="sound-pill" onClick={()=>setPanel("audio")} aria-label="Pengaturan suara">{sfxMuted && musicMuted ? <VolumeX size={17}/> : <Volume2 size={17}/>}<span>Suara</span><i className={sfxMuted && musicMuted?'off':''}/></button><span className="header-separator"/><button className="help-button" onClick={()=>setPanel("guide")} aria-label="Cara bermain"><CircleHelp size={21}/></button></div>
    </div></header>

    <main className="exp-container lobby-main">
      <div className="hero-row">
        <section className="city-hero" aria-labelledby="hero-title">
          <Image src="/art/lobby-hero.webp" alt="Raka dengan hoodie biru dan ransel cokelat di Kota Pintar yang cerah" fill preload sizes="(max-width: 800px) 100vw, 65vw" className="hero-art"/>
          <div className="hero-shading"/>
          <div className="hero-copy"><span className="hero-badge"><Gamepad2 size={16}/> GAME EDUKASI 3D</span>
            <h1 id="hero-title">Si Petualangan<br/><span>Pintar<span className="hero-spark"><Sparkles size={32} strokeWidth={1.8}/></span></span></h1>
            <p>Jelajahi kota, selesaikan misi, dan belajar<br className="desktop-br"/> lewat petualangan yang seru!</p>
            <div className="hero-stats"><span><Globe2 size={17}/> <b>6</b> Dunia</span><i/><span><Flag size={17}/> <b>60</b> Misi</span><i/><span><UsersRound size={17}/> <b>6</b> Avatar</span></div>
          </div>
          <button type="button" className="hero-location" onClick={()=>setPanel("worlds")} title="Lihat dunia belajar"><MapPin size={13}/> Kota Pintar</button>
        </section>
        <section className="player-card" ref={form} id="pemain" aria-labelledby="player-title">
          <div className="player-meta"><p className="exp-kicker"><span className="kicker-line"/> PROFIL PEMAIN</p><button className="save-shortcut" title="Buka permainan tersimpan" aria-label="Buka permainan tersimpan" onClick={()=>void openSaves()}><Save size={16}/></button></div>
          <h2 id="player-title">{match ? "Halo lagi, Petualang!" : "Siap berpetualang?"}</h2>
          <p className="form-subtitle">{match ? "Permainanmu tersimpan. Ayo lanjutkan!" : "Isi profilmu untuk memulai permainan."}</p>
          <form noValidate onSubmit={e=>{e.preventDefault();void login(match?"continue":"auto");}}>
            <label className="field-label" htmlFor="player-name-input">Nama lengkap</label>
            <div className={`name-field ${error?'invalid':''}`}><UserRound size={17}/><input id="player-name-input" ref={input} maxLength={60} autoComplete="off" placeholder="Tulis namamu di sini" value={name} onChange={e=>{setName(e.target.value);setMatched(null);setError("");}} aria-invalid={!!error} aria-describedby={error?"profile-error":undefined}/>{match&&<Check size={16} className="save-check"/>}</div>
            <fieldset className="grade-field"><legend className="field-label">Pilih kelas</legend><div className="grade-picks">{LEVELS.map(l=><button type="button" key={l.level} className={grade===l.level?'on':''} aria-pressed={grade===l.level} aria-label={`Kelas ${l.level}`} onClick={()=>{setGrade(l.level);setError("");}}>{l.level}</button>)}</div></fieldset>
            {error && <p className="field-error" role="alert" id="profile-error">{error}</p>}
            <button type="submit" disabled={pending} className="exp-primary start-button">{pending ? <LoaderCircle size={17} className="spinning"/> : <Play size={16} fill="currentColor"/>}<span>{pending?"Menyiapkan game…": match ? (explicit && chosen!==match.avatarId ? "Ganti Avatar & Lanjutkan" : "Lanjutkan Game") : "Mulai Petualangan"}</span><ArrowRight size={18}/></button>
          </form>
          {match ? <div className="resume-actions"><button disabled={pending} onClick={()=>void login("continue",true)}>Ganti avatar</button><i/> <button disabled={pending} onClick={()=>setPanel("reset")}>Mulai ulang</button></div>:<p className="password-note"><ShieldCheck size={14}/> Tanpa email dan kata sandi</p>}
        </section>
      </div>
      <section className="gallery-section" ref={gallery} id="avatar" aria-labelledby="gallery-title">
        <div className="gallery-top"><div className="gallery-head"><p className="exp-kicker"><span className="kicker-line"/> STUDIO KARAKTER</p><div className="gallery-title-row"><h2 id="gallery-title">Pilih avatarmu</h2><span className="collection-tag">Koleksi 3D</span></div><p>Temukan teman yang paling cocok untuk petualanganmu.</p></div>
          <div className="gallery-filters" aria-label="Filter avatar">{([{v:"all",t:"Semua"},{v:"boy",t:"Laki-laki"},{v:"girl",t:"Perempuan"}] as const).map(f=><button type="button" key={f.v} className={f.v===filter?"active":""} aria-pressed={f.v===filter} onClick={()=>setFilter(f.v)}>{f.t}</button>)}</div>
        </div>
        <div className="avatar-grid">{AVATAR_PRESETS.filter(a=>filter==="all" || a.gender===filter).map(a=><AvatarTile key={a.id} avatar={a} selected={chosen===a.id} onClick={()=>inspect(a)}/>)}</div>
        <div className="gallery-foot"><span><span className="selection-dot"/> Avatar terpilih: <strong>{getAvatarPreset(chosen).name}</strong></span><span><Sparkles size={13}/> Pakaian dan warna bisa kamu ubah saat bermain</span></div>
      </section>
      <LearningFeatures/>
    </main>
    <footer className="exp-footer"><div className="exp-container"><span><Compass size={15}/> Si Petualangan Pintar</span><span>Ruang bermain dan belajar untuk anak Indonesia.</span></div></footer>
    {notice && <div className="exp-toast" role="status"><span><Check size={15}/></span>{notice}<button onClick={()=>setNotice("")} aria-label="Tutup notifikasi"><X size={14}/></button></div>}

    {panel==="character" && <Modal title="Kenali avatarmu" kicker="STUDIO KARAKTER" onClose={close} wide className="portrait-dialog"><div className="character-detail">
      <div className="character-art" style={{background:avatar.backdrop}}><Image key={avatar.id} src={avatar.artwork} width={792} height={1056} alt={`Ilustrasi seluruh badan ${avatar.name}`} className="full-render"/><span className="art-label">KARAKTER {String(idx+1).padStart(2,"0")} / 06</span></div>
      <div className="character-bio"><div className="bio-role" style={{color:avatar.accent}}><RoleIcon id={avatar.id}/>{avatar.tagline}</div><h3>{avatar.name}</h3><p>{avatar.story}</p><div className="bio-costume"><Backpack size={18}/><span><b>Gaya khas</b>{avatar.hairDesc}</span></div><div className="bio-nav"><button className="round-icon" onClick={()=>moveInspection(-1)} aria-label="Karakter sebelumnya"><ArrowLeft size={16}/></button><span>{idx+1} dari 6 karakter</span><button className="round-icon" onClick={()=>moveInspection(1)} aria-label="Karakter berikutnya"><ArrowRight size={16}/></button></div><button className="exp-primary" onClick={selectAvatar}><Check size={17}/> Pilih {avatar.name}</button></div>
    </div></Modal>}
    {panel==="worlds"&&<Modal title="Dunia belajar" kicker="ATLAS PETUALANGAN" onClose={close} wide><WorldBrowser selected={grade} onSelect={n=>{setGrade(n);close();setNotice(`Kelas ${n} dipilih: ${LEVELS[n-1].worldName}`);focusForm();}}/></Modal>}
    {panel==="guide"&&<Modal title="Cara bermain" kicker="PANDUAN PETUALANG" onClose={close}><PlayGuide/><button className="exp-primary modal-okay" onClick={close}>Sudah mengerti <Check size={16}/></button></Modal>}
    {panel==="audio"&&<Modal title="Pengaturan suara" kicker="SUASANA PERMAINAN" onClose={close}><div className="audio-settings">{[{icon:Music2,label:"Musik petualangan",sub:"Melodi ceria selama bermain",muted:musicMuted,toggle:onToggleMusic},{icon:AudioLines,label:"Efek suara",sub:"Bunyi langkah, koin, dan interaksi",muted:sfxMuted,toggle:onToggleSfx}].map(({icon:I,label,sub,muted,toggle})=><div className="audio-row" key={label}><I size={24}/><span><b>{label}</b><small>{sub}</small></span><button role="switch" type="button" aria-checked={!muted} aria-label={label} className={'exp-switch '+(!muted?'on':'')} onClick={()=>{toggle();if(muted)soundEngine.unlock();}}><i/></button></div>)}</div><p className="settings-note"><Volume2 size={15}/> Audio dimulai setelah kamu berinteraksi dengan game.</p></Modal>}
    {panel==="saves"&&<Modal title="Permainan tersimpan" kicker="BUKU PETUALANG" onClose={close}>{savesBusy?<p className="empty-note"><LoaderCircle size={22} className="spinning"/> Mencari permainanmu…</p>:savesError?<div className="empty-note"><p>Permainan belum bisa dimuat.</p><button className="text-link" onClick={()=>void openSaves()}>Coba lagi</button></div>:saves.length ? <div className="save-list">{saves.map(p=><button key={p.id} onClick={()=>{setName(p.name);setGrade(p.grade);setMatched(p);setExplicit(false);setError("");close();}}><Image src={getAvatarPreset(p.avatarId).portrait} alt="" width={48} height={48}/><span><b>{p.name}</b><small>Kelas {p.grade} · {p.completedCount} misi selesai</small></span><ArrowRight size={17}/></button>)}</div>:<div className="empty-save"><CloudCheck size={34}/><h3>Belum ada permainan di perangkat ini</h3><p>Pernah bermain di perangkat lain? Masukkan nama yang sama di lobi untuk melanjutkan petualanganmu.</p><button className="exp-primary" onClick={()=>{close();focusForm();}}>Isi nama pemain <ArrowRight size={16}/></button></div>}</Modal>}
    {panel==="reset"&&<Modal title="Mulai dari awal?" kicker="PERMAINAN BARU" onClose={close}><p className="dialog-intro">Misi, koin, dan bintang milik <b>{name}</b> akan dihapus. Tindakan ini tidak bisa dibatalkan.</p><div className="confirm-actions"><button className="exp-secondary" onClick={close}>Tetap lanjutkan</button><button className="exp-primary" onClick={()=>{close();void login("reset",true);}}><RotateCcw size={16}/> Mulai ulang</button></div></Modal>}
  </div>;
}
