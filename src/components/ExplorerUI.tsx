"use client";
import Image from "next/image";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { ArrowRight, BookOpen, Check, Compass, Flag, Gamepad2, Heart, Leaf, Map, Mountain, Sparkles, Trees, X, Zap, Landmark, Anchor, School, FlaskConical, Footprints, Trophy, ShieldCheck } from "lucide-react";
import { AVATAR_PRESETS, type AvatarPreset } from "@/data/avatars";
import type { AvatarId } from "@/types/game";
import { LEVELS } from "@/data/levels";

export function Brand() {
  return <span className="exp-brand"><Image src="/compass.svg" width={44} height={44} alt=""/><span>Si Petualangan<strong>Pintar<span className="brand-period">.</span></strong></span></span>;
}
export function RoleIcon({ id, size = 16 }: { id: AvatarId; size?: number }) {
  const Icon = { boy_1: Compass, boy_2: BookOpen, boy_3: Zap, girl_1: Leaf, girl_2: Sparkles, girl_3: Heart }[id];
  return <Icon size={size} aria-hidden="true" strokeWidth={2}/>;
}
export function Modal({ title, kicker, children, onClose, wide = false, className = "" }: { title: string; kicker?: string; children: ReactNode; onClose: () => void; wide?: boolean; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog.showModal(); document.body.style.overflow = "hidden";
    return () => { dialog.close(); document.body.style.overflow = overflow; previous?.focus({ preventScroll: true }); };
  }, []);
  return <dialog ref={ref} aria-labelledby={id} className={`exp-dialog ${wide ? "exp-dialog-wide" : ""} ${className}`} onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) { const r = ref.current.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }}>
    <div className="dialog-heading"><div>{kicker && <p className="exp-kicker">{kicker}</p>}<h2 id={id}>{title}</h2></div><button type="button" className="round-icon" aria-label="Tutup" onClick={onClose}><X size={19}/></button></div>
    {children}
  </dialog>;
}
export function AvatarTile({ avatar, selected, onClick, compact = false }: { avatar: AvatarPreset; selected: boolean; onClick: () => void; compact?: boolean }) {
  const index = AVATAR_PRESETS.findIndex(a => a.id === avatar.id) + 1;
  return <button type="button" aria-label={`${avatar.name}, ${avatar.tagline}${selected ? ", terpilih" : ""}`} aria-pressed={selected} className={`avatar-tile ${selected ? "is-selected" : ""} ${compact ? "tile-compact" : ""}`} onClick={onClick}>
    <span className="tile-picture" style={{ backgroundColor: avatar.backdrop }}><Image src={avatar.portrait} width={480} height={418} alt={`Potret kartun 3D ${avatar.name}`} sizes="(max-width: 600px) 38vw, 190px" draggable={false}/><span className="tile-number">{String(index).padStart(2, "0")}</span>{selected && <span className="tile-check"><Check size={12} strokeWidth={3.5}/></span>}</span>
    <span className="tile-info"><strong>{avatar.name}</strong><span className="tile-role">{avatar.tagline}</span><span className="tile-sigil" style={{color:avatar.accent,backgroundColor:avatar.backdrop+'61'}}><RoleIcon id={avatar.id} size={15}/></span></span>
  </button>;
}
export function WorldBrowser({ selected, onSelect }: { selected: number; onSelect: (n:number)=>void }) {
  const icons = [Trees, School, Landmark, FlaskConical, Anchor, Mountain];
  return <><p className="dialog-intro">Pilih kotamu. Setiap dunia berisi 5 misi numerasi dan 5 misi literasi yang sesuai dengan kelasmu.</p><div className="world-browser">{LEVELS.map((l,i)=>{
    const Icon=icons[i]; return <button type="button" key={l.level} className={`world-choice ${selected===l.level?'current':''}`} onClick={()=>onSelect(l.level)}>
    <span className="world-thumb" style={{color:l.accentHex, backgroundColor:l.accentHex+'16'}}><Icon size={28}/></span><span><small>DUNIA 0{l.level} · KELAS {l.level}</small><strong>{l.worldName}</strong><span>{l.topicSummary}</span></span><ArrowRight size={17}/></button>;
  })}</div></>;
}
export function PlayGuide() {
  return <div className="play-guide"><p className="dialog-intro">Petualangan kecilmu dimulai dalam tiga langkah.</p>
    {[{icon:Gamepad2,t:"Buat profil pemain",s:"Masukkan nama lengkap dan kelas. Tidak perlu email atau kata sandi."},{icon:Compass,t:"Pilih teman petualangan",s:"Pilih satu dari enam avatar, lalu sesuaikan pakaian dan warna rambutnya."},{icon:Flag,t:"Jelajahi dan selesaikan misi",s:"Dekati karakter bertanda misi. Ketuk Bicara, lalu jawab kuis untuk mendapat koin dan bintang."}].map(({icon:I,t,s},i)=><div className="guide-step" key={t}><span className={'guide-icon tone-'+i}><I size={23}/></span><div><h3>{t}</h3><p>{s}</p></div></div>)}
    <div className="guide-controls"><h3><Footprints size={17}/> Kontrol permainan</h3><p><b>HP</b> Joystick untuk jalan, geser layar untuk melihat sekitar. Gunakan tombol Lari, Loncat, dan Bicara.</p><p><b>Komputer</b> <kbd>W A S D</kbd> bergerak · <kbd>Shift</kbd> lari · <kbd>Spasi</kbd> loncat · <kbd>E</kbd> bicara.</p></div><p className="guide-note"><ShieldCheck size={16}/> Progres tersimpan otomatis dengan nama pemainmu.</p>
  </div>;
}
export function LearningFeatures() {
  return <div className="feature-strip"><div><span className="feature-icon mint"><Map size={23}/></span><span><b>Dunia terbuka 3D</b><small>Bebas menjelajahi Kota Pintar</small></span></div><div><span className="feature-icon honey"><Trophy size={23}/></span><span><b>Belajar lewat misi</b><small>Kumpulkan koin dan bintang</small></span></div><div><span className="feature-icon lilac"><ShieldCheck size={23}/></span><span><b>Simpan otomatis</b><small>Lanjutkan kapan saja</small></span></div></div>;
}

