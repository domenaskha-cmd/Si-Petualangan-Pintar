"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { LoaderCircle } from "lucide-react";
import type { AppScreen, AvatarId, PlayerProfile } from "@/types/game";
import { soundEngine } from "@/game/audioEngine";
import LoginScreen from "./LoginScreen";

const Waiting = () => <div className="explorer-app" style={{display:"grid",placeItems:"center"}}><div className="empty-note"><LoaderCircle className="spinning"/> Menyiapkan petualanganmu…</div></div>;
const AvatarSelectScreen = dynamic(()=>import("./AvatarSelectScreen"), {loading:Waiting});
const GamePlayScreen = dynamic(()=>import("./GamePlayScreen"), {ssr:false, loading:Waiting});
const NAME="sipetualang_last_name", GRADE="sipetualang_last_grade";

export default function AdventureApp(){
  const [screen,setScreen]=useState<AppScreen>("login"),[player,setPlayer]=useState<PlayerProfile|null>(null);
  const [rememberedName,setName]=useState(""),[rememberedGrade,setGrade]=useState(1);
  const [musicMuted,setMusic]=useState(false),[sfxMuted,setSfx]=useState(false);
  const [suggested,setSuggested]=useState<AvatarId|undefined>(),[fromGame,setFromGame]=useState(false);
  useEffect(()=>{const t=setTimeout(()=>{try{setName(localStorage.getItem(NAME)||"");const n=Number(localStorage.getItem(GRADE));if(n>=1&&n<=6)setGrade(n);setMusic(localStorage.getItem("spp_music_muted")==="1");setSfx(localStorage.getItem("spp_sound_muted")==="1");}catch{}},0);return()=>clearTimeout(t);},[]);
  useEffect(()=>{soundEngine.setMuted(sfxMuted,musicMuted);},[musicMuted,sfxMuted]);
  useEffect(()=>{const sync=()=>{if(document.hidden)soundEngine.stopMusic();};document.addEventListener("visibilitychange",sync);return()=>{document.removeEventListener("visibilitychange",sync);soundEngine.stopMusic();};},[]);
  const changeAudio=(sfx:boolean,music:boolean)=>{setMusic(music);setSfx(sfx);soundEngine.setMuted(sfx,music);try{localStorage.setItem("spp_music_muted",music?"1":"0");localStorage.setItem("spp_sound_muted",sfx?"1":"0");}catch{}if(player&&screen!=="login"){setPlayer(p=>p?{...p,soundMuted:sfx,musicMuted:music}:null);void fetch(`/api/players/${player.id}/save`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({soundMuted:sfx,musicMuted:music})}).catch(()=>{});}};
  const authenticated=useCallback((p:PlayerProfile,options:{goDirectToPlay:boolean;suggestedAvatar?:AvatarId})=>{setPlayer(p);setName(p.name);setGrade(p.grade);setMusic(p.musicMuted);setSfx(p.soundMuted);setSuggested(options.suggestedAvatar);setFromGame(false);try{localStorage.setItem(NAME,p.name);localStorage.setItem(GRADE,String(p.grade));}catch{}setScreen(options.goDirectToPlay?"play":"avatar");},[]);
  if(screen==="avatar"&&player) return <AvatarSelectScreen player={player} suggestedAvatar={suggested} fromGame={fromGame} onBack={()=>setScreen(fromGame?"play":"login")} onSaved={p=>{setPlayer(p);setSuggested(undefined);setScreen("play");}}/>;
  if(screen==="play"&&player) return <GamePlayScreen player={player} musicMuted={musicMuted} sfxMuted={sfxMuted} onToggleSfx={()=>changeAudio(!sfxMuted,musicMuted)} onToggleMusic={()=>changeAudio(sfxMuted,!musicMuted)} onPlayerChange={setPlayer} onOpenAvatarCustomize={()=>{setSuggested(undefined);setFromGame(true);setScreen("avatar");}} onLogout={()=>{setScreen("login");setPlayer(null);}}/>;
  return <LoginScreen initialName={rememberedName} initialGrade={rememberedGrade} musicMuted={musicMuted} sfxMuted={sfxMuted} onToggleMusic={()=>changeAudio(sfxMuted,!musicMuted)} onToggleSfx={()=>changeAudio(!sfxMuted,musicMuted)} onAuthenticated={authenticated}/>;
}
