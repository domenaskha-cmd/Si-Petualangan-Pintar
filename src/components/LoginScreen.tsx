"use client";
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,AudioLines,Check,CircleHelp,CloudCheck,Compass,Gamepad2,LoaderCircle,Map,Music2,Play,Save,Sparkles,Star,UserRound,UsersRound,Volume2,VolumeX,X} from 'lucide-react';
import {getAvatarPreset} from '@/data/avatars';
import {LEVELS} from '@/data/levels';
import type {AvatarConfig,PlayerProfile,PlayerSummary} from '@/types/game';
import {soundEngine} from '@/game/audioEngine';
import {Brand,Modal,PlayGuide,WorldBrowser} from './ExplorerUI';
import InlineAvatar from './InlineAvatar';
import StudioWorkspace from './StudioWorkspace';

interface Props { player:PlayerProfile|null; initialName:string; initialGrade:number; musicMuted:boolean; sfxMuted:boolean; onToggleMusic:()=>void; onToggleSfx:()=>void; onPlay:(p:PlayerProfile)=>void; onResume:()=>void; }
type Panel='profile'|'worlds'|'guide'|'sound'|'saves'|'reset'|null;
function savedConfig(p:PlayerProfile):AvatarConfig {return {avatarId:p.avatarId,shirtStyle:p.shirtStyle,shirtColor:p.shirtColor,hairColor:p.hairColor,skinColor:p.skinColor,pantsColor:p.pantsColor};}
const normalize=(s:string)=>s.trim().replace(/\s+/g,' ').toLowerCase();
export default function LoginScreen({player,initialName,initialGrade,musicMuted,sfxMuted,onToggleMusic,onToggleSfx,onPlay,onResume}:Props){
 const [config,setConfig]=useState<AvatarConfig>(()=>player?savedConfig(player):{...getAvatarPreset('boy_1').defaultConfig});
 const [name,setName]=useState(player?.name||initialName),[grade,setGrade]=useState(player?.grade||initialGrade),[panel,setPanel]=useState<Panel>(null);
 const [found,setFound]=useState<PlayerSummary|null>(null),[dirty,setDirty]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saves,setSaves]=useState<PlayerSummary[]>([]),[savesBusy,setSavesBusy]=useState(false),[savesError,setSavesError]=useState(false),[notice,setNotice]=useState('');
 const runLock=useRef(false),input=useRef<HTMLInputElement>(null),avatar=getAvatarPreset(config.avatarId);
 const matched=found&&normalize(found.name)===normalize(name)?found:null;
 const close=()=>{if(!runLock.current){setPanel(null);setError('');}};
 const openProfile=()=>{setError('');setPanel('profile');};
 useEffect(()=>{if(!initialName||player)return;const t=setTimeout(()=>{setName(n=>n||initialName);setGrade(initialGrade);},0);return()=>clearTimeout(t);},[initialName,initialGrade,player]);
 useEffect(()=>{if(panel!=='profile'||name.trim().length<2)return;const controller=new AbortController();const timer=setTimeout(async()=>{try{const r=await fetch(`/api/players/lookup?name=${encodeURIComponent(name.trim())}`,{cache:'no-store',signal:controller.signal});if(!r.ok)return;const d=await r.json();if(!controller.signal.aborted){setFound(d.player??null);if(d.player)setGrade(d.player.grade);}}catch{}},220);return()=>{controller.abort();clearTimeout(timer);};},[name,panel]);
 useEffect(()=>{if(!notice)return;const t=setTimeout(()=>setNotice(''),3500);return()=>clearTimeout(t);},[notice]);
 const remembered=async()=>{setPanel('saves');setSavesBusy(true);setSavesError(false);try{let list:unknown=[];try{list=JSON.parse(localStorage.getItem('spp_device_players')||'[]');}catch{}const names=Array.from(new Set([...(Array.isArray(list)?list:[]),initialName].filter((n):n is string=>typeof n==='string'&&n.trim().length>1))).slice(0,10);const rows=await Promise.all(names.map(async n=>{const r=await fetch(`/api/players/lookup?name=${encodeURIComponent(n)}`,{cache:'no-store'});if(!r.ok)throw Error();return (await r.json()).player as PlayerSummary|null;}));setSaves(rows.filter((p):p is PlayerSummary=>!!p));}catch{setSavesError(true);}finally{setSavesBusy(false);}};
 const start=async(mode:'new'|'continue'|'reset'|'chosen'='new')=>{
   if(runLock.current)return;
   const samePlayer=player&&normalize(name)===normalize(player.name)&&mode!=='reset';
   if(!samePlayer&&name.trim().length<2){setError('Tulis nama lengkapmu, minimal 2 huruf ya.');input.current?.focus();return;}
   runLock.current=true;setBusy(true);setError('');soundEngine.unlock();soundEngine.playClick();
   try{
     let p:PlayerProfile,returning=false;
     if(samePlayer){p=player;returning=true;}else{const r=await fetch('/api/players/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),grade,mode:mode==='reset'?'reset':mode==='continue'?'continue':'auto',avatarId:config.avatarId,musicMuted,soundMuted:sfxMuted})});const d=await r.json();if(!r.ok||!d.player)throw new Error(d.error||'Profil belum bisa dimuat. Silakan coba lagi.');p=d.player;returning=d.isReturning;}
     if(!returning||!p.avatarConfigured||mode==='chosen'||(samePlayer&&dirty&&mode!=='continue')){const res=await fetch(`/api/players/${p.id}/avatar`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});const d=await res.json();if(!res.ok||!d.player)throw new Error(d.error||'Avatar belum tersimpan. Coba lagi ya.');p=d.player;}
     try{let prior:unknown=JSON.parse(localStorage.getItem('spp_device_players')||'[]');if(!Array.isArray(prior))prior=[];localStorage.setItem('spp_device_players',JSON.stringify([p.name,...(prior as unknown[]).filter(v=>typeof v==='string'&&normalize(v)!==normalize(p.name))].slice(0,10)));}catch{}
     onPlay(p);
   }catch(e){setError(e instanceof Error&&!e.message.toLowerCase().includes('fetch')?e.message:'Koneksi terputus. Periksa internetmu, lalu coba lagi.');}finally{runLock.current=false;setBusy(false);}
 };
 const play=()=>{if(player){void start('chosen');}else openProfile();};
 return <div className="explorer-app studio-shell">
  <header className="exp-topbar studio-header"><div className="studio-container topbar-content"><button className="brand-button" aria-label="Buka lobi Si Petualangan Pintar" onClick={openProfile}><Brand/></button>
    <nav className="exp-nav" aria-label="Navigasi utama"><button className={panel==='profile'||panel==='saves'?'active':''} onClick={openProfile}><Gamepad2 size={17}/><span>Lobi Game</span></button><button className={panel!=='worlds'&&panel!=='profile'&&panel!=='saves'?'active':''} onClick={()=>{close();window.scrollTo({top:0,behavior:'smooth'});}}><UsersRound size={17}/><span>Studio Karakter</span></button><button className={panel==='worlds'?'active':''} onClick={()=>setPanel('worlds')}><Map size={17}/><span>Dunia Belajar</span></button></nav>
    <div className="header-actions"><button className="sound-pill" onClick={()=>setPanel('sound')} aria-label="Pengaturan suara">{sfxMuted&&musicMuted?<VolumeX size={16}/>:<Volume2 size={16}/>}<span>Suara</span><i className={sfxMuted&&musicMuted?'off':''}/></button><span className="header-separator"/><button className="help-button" onClick={()=>setPanel('guide')} aria-label="Panduan bermain"><CircleHelp size={20}/></button></div>
  </div></header>
  <main className="studio-container studio-main"><div className="studio-heading"><div><p className="studio-eyebrow"><span/> RUANG PERSONALISASI</p><h1>Studio Karakter <Sparkles aria-hidden="true"/></h1><p>Pilih avatarmu, atur gayanya, dan bersiap untuk petualangan seru!</p></div>
    {player?<button className="back-world" onClick={onResume}><ArrowLeft size={15}/>Kembali ke kota</button>:<div className="studio-steps" aria-label="Langkah 1 dari 3: Pilih karakter"><span className="now"><b>1</b> Karakter</span><i/><span><b>2</b> Profil</span><i/><span><b>3</b> Bermain</span></div>}
  </div>
  <StudioWorkspace config={config} onChange={c=>{setConfig(c);setDirty(true);setError('');}} onPlay={play} busy={busy} error={!panel?error:undefined} authenticated={!!player} playerName={player?.name}/>
  </main>
  <footer className="studio-footer"><div className="studio-container"><span><Compass size={14}/> Si Petualangan Pintar</span><p><span className="green-dot"/> Belajar sambil berpetualang</p></div></footer>
  {notice&&<div className="exp-toast" role="status"><Check size={16}/>{notice}<button onClick={()=>setNotice('')} aria-label="Tutup notifikasi"><X size={14}/></button></div>}
  {panel==='profile'&&<Modal title={matched?'Selamat datang kembali!':'Mulai petualanganmu'} kicker="PROFIL PEMAIN" onClose={close} className="player-dialog"><p className="dialog-intro">{matched?'Progresmu sudah ditemukan. Lanjutkan dari tempat terakhir.':'Cukup isi nama dan kelasmu. Tidak perlu email atau kata sandi.'}</p><div className="profile-companion"><span><InlineAvatar id={modeAvatar()} crop="face" decorative/></span><div><small>{matched?'AVATAR TERSIMPAN':'KARAKTER PILIHAN'}</small><strong>{getAvatarPreset(modeAvatar()).name}</strong></div><span className="ready-chip"><i/> Siap bermain</span></div>
   <form noValidate onSubmit={e=>{e.preventDefault();void start(matched?'continue':'new');}}><label htmlFor="player-name-input" className="field-label">Nama lengkap</label><div className={`name-field ${error?'invalid':''}`}><UserRound size={17}/><input ref={input} id="player-name-input" placeholder="Tulis namamu di sini" value={name} maxLength={60} autoComplete="off" onChange={e=>{setName(e.target.value);setFound(null);setError('');}}/></div>
   <fieldset className="grade-field"><legend className="field-label">Pilih kelas</legend><div className="grade-picks">{LEVELS.map(l=><button key={l.level} type="button" aria-label={`Kelas ${l.level}`} aria-pressed={grade===l.level} className={grade===l.level?'on':''} onClick={()=>setGrade(l.level)}>{l.level}</button>)}</div></fieldset>
   {matched&&<p className="saved-summary"><span><Star size={13}/>{matched.stars} bintang</span><span>{matched.coins} koin</span><span>{matched.completedCount}/60 misi</span></p>}
   {error&&<p className="field-error" role="alert">{error}</p>}<button className="adventure-cta login-cta" disabled={busy}>{busy?<LoaderCircle size={17} className="spinning"/>:<Play size={15} fill="currentColor"/>}<span>{busy?'Memuat permainan…':matched?'Lanjutkan Game':'Mulai Petualangan'}</span><ArrowRight size={17}/></button></form>
   {matched&&dirty&&<button disabled={busy} className="swap-save" onClick={()=>void start('chosen')}>Gunakan gaya {avatar.name} & lanjutkan <ArrowRight size={13}/></button>}
   <div className="profile-links"><button onClick={()=>void remembered()}><Save size={13}/>Permainan tersimpan</button>{matched&&<button onClick={()=>setPanel('reset')}>Mulai ulang</button>}</div>
  </Modal>}
  {panel==='worlds'&&<Modal title="Dunia belajar" kicker="ATLAS PETUALANGAN" wide onClose={close}><WorldBrowser selected={grade} onSelect={n=>{setGrade(n);setPanel('profile');setNotice(`Dunia ${n} dipilih: ${LEVELS[n-1].worldName}`);}}/></Modal>}
  {panel==='guide'&&<Modal title="Cara bermain" kicker="PANDUAN PETUALANG" onClose={close}><PlayGuide/><button className="exp-primary modal-okay" onClick={close}>Siap, mengerti <Check size={15}/></button></Modal>}
  {panel==='sound'&&<Modal title="Pengaturan suara" kicker="SUASANA PERMAINAN" onClose={close}><div className="audio-settings">{[{icon:Music2,t:'Musik petualangan',s:'Melodi ceria selama bermain',muted:musicMuted,toggle:onToggleMusic},{icon:AudioLines,t:'Efek suara',s:'Langkah, koin, dan interaksi',muted:sfxMuted,toggle:onToggleSfx}].map(({icon:I,t,s,muted,toggle})=><div className="audio-row" key={t}><I size={23}/><span><b>{t}</b><small>{s}</small></span><button role="switch" aria-checked={!muted} aria-label={t} className={'exp-switch '+(!muted?'on':'')} onClick={()=>{toggle();if(muted)soundEngine.unlock();}}><i/></button></div>)}</div></Modal>}
  {panel==='saves'&&<Modal title="Permainan tersimpan" kicker="BUKU PETUALANG" onClose={close}>{savesBusy?<p className="empty-note"><LoaderCircle size={19} className="spinning"/> Mencari profil…</p>:savesError?<div className="empty-note">Belum bisa memuat profil. <button className="text-link" onClick={()=>void remembered()}>Coba lagi</button></div>:saves.length?<div className="save-list">{saves.map(p=><button key={p.id} onClick={()=>{setFound(p);setName(p.name);setGrade(p.grade);setDirty(false);setPanel('profile');}}><span className="mini-vector"><InlineAvatar id={p.avatarId} crop="face"/></span><span><b>{p.name}</b><small>Kelas {p.grade} · {p.completedCount} misi selesai</small></span><ArrowRight size={16}/></button>)}</div>:<div className="empty-save"><CloudCheck size={33}/><h3>Belum ada profil di perangkat ini</h3><p>Sudah pernah bermain? Masukkan nama yang sama untuk memuat progresmu.</p><button className="exp-primary" onClick={openProfile}>Isi nama pemain</button></div>}</Modal>}
  {panel==='reset'&&<Modal title="Mulai dari awal?" kicker="KONFIRMASI" onClose={close}><p className="dialog-intro">Semua misi, koin, dan bintang milik <b>{name}</b> akan dihapus. Progres ini tidak dapat dikembalikan.</p><div className="confirm-actions"><button className="exp-secondary" onClick={openProfile}>Batal</button><button disabled={busy} className="exp-primary" onClick={()=>void start('reset')}>Mulai ulang</button></div>{error&&<p className="field-error" role="alert">{error}</p>}</Modal>}
 </div>;
 function modeAvatar(){return matched?.avatarId??config.avatarId;}
}
