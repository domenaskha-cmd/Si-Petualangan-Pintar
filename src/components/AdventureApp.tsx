"use client";
import {useEffect,useState} from 'react';
import dynamic from 'next/dynamic';
import {LoaderCircle} from 'lucide-react';
import type {PlayerProfile} from '@/types/game';
import {soundEngine} from '@/game/audioEngine';
import {isLocalPlayerId,persistLocalProfile,setCurrentLocalPlayer} from '@/lib/localPlayer';
import LoginScreen from './LoginScreen';
const GamePlayScreen=dynamic(()=>import('./GamePlayScreen'),{ssr:false,loading:()=><div className="studio-loading"><LoaderCircle className="spinning"/>Menyiapkan Kota Pintar…</div>});
const NAME='sipetualang_last_name',GRADE='sipetualang_last_grade';
export default function AdventureApp(){
 const [world,setWorld]=useState(false),[player,setPlayer]=useState<PlayerProfile|null>(null),[lastName,setLastName]=useState(''),[lastGrade,setLastGrade]=useState(1),[musicMuted,setMusic]=useState(false),[sfxMuted,setSfx]=useState(false);
 useEffect(()=>{const t=setTimeout(()=>{try{setLastName(localStorage.getItem(NAME)||'');const g=Number(localStorage.getItem(GRADE));if(g>=1&&g<=6)setLastGrade(g);setMusic(localStorage.getItem('spp_music_muted')==='1');setSfx(localStorage.getItem('spp_sound_muted')==='1');}catch{}},0);return()=>clearTimeout(t);},[]);
 useEffect(()=>{soundEngine.setMuted(sfxMuted,musicMuted);},[musicMuted,sfxMuted]);
 useEffect(()=>{const onHide=()=>{if(document.hidden)soundEngine.stopMusic();};document.addEventListener('visibilitychange',onHide);return()=>{document.removeEventListener('visibilitychange',onHide);soundEngine.stopMusic();};},[]);
 const changeAudio=(s:boolean,m:boolean)=>{setSfx(s);setMusic(m);soundEngine.setMuted(s,m);try{localStorage.setItem('spp_sound_muted',s?'1':'0');localStorage.setItem('spp_music_muted',m?'1':'0');}catch{}if(player){setPlayer(p=>{if(!p)return null;const next={...p,soundMuted:s,musicMuted:m};persistLocalProfile(next);return next;});if(!isLocalPlayerId(player.id)){void fetch(`/api/players/${player.id}/save`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({soundMuted:s,musicMuted:m})}).catch((err)=>console.error('[AdventureApp] Gagal menyimpan pengaturan suara ke server:',err));}}};
 const play=(p:PlayerProfile)=>{persistLocalProfile(p);setCurrentLocalPlayer(p);setPlayer(p);setLastName(p.name);setLastGrade(p.grade);setMusic(p.musicMuted);setSfx(p.soundMuted);try{localStorage.setItem(NAME,p.name);localStorage.setItem(GRADE,String(p.grade));}catch(err){console.error('[AdventureApp] Gagal menyimpan nama terakhir ke localStorage:',err);}setWorld(true);};
 if(world&&player)return <GamePlayScreen player={player} musicMuted={musicMuted} sfxMuted={sfxMuted} onToggleMusic={()=>changeAudio(sfxMuted,!musicMuted)} onToggleSfx={()=>changeAudio(!sfxMuted,musicMuted)} onPlayerChange={setPlayer} onOpenAvatarCustomize={()=>setWorld(false)} onLogout={()=>{setCurrentLocalPlayer(null);setWorld(false);setPlayer(null);}}/>;
 return <LoginScreen player={player} initialName={lastName} initialGrade={lastGrade} musicMuted={musicMuted} sfxMuted={sfxMuted} onToggleMusic={()=>changeAudio(sfxMuted,!musicMuted)} onToggleSfx={()=>changeAudio(!sfxMuted,musicMuted)} onPlay={play} onResume={()=>{if(player)setWorld(true);}}/>;
}
