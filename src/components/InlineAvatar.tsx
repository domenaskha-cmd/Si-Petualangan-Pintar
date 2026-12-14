import { useId, type CSSProperties } from 'react';
import meta from '@/art/swatches.json';
import {getAvatarPreset} from '@/data/avatars';
import {tintColor} from '@/art/paint';
import type {AvatarConfig,AvatarId} from '@/types/game';

const neck:Record<AvatarId,[number,number]>={boy_1:[174,169],girl_1:[177,165],boy_2:[179,154],girl_2:[180,174],boy_3:[175,168],girl_3:[186,192]};
const eyes:Record<AvatarId,number>={boy_1:117,girl_1:114,boy_2:105,girl_2:119,boy_3:120,girl_3:105};
function palette(id:AvatarId,c?:AvatarConfig){
  if(!c)return undefined;const base=getAvatarPreset(id).defaultConfig;
  if(c.hairColor===base.hairColor&&c.skinColor===base.skinColor&&c.shirtColor===base.shirtColor&&c.pantsColor===base.pantsColor)return undefined;
  const fields=['','hairColor','skinColor','shirtColor','pantsColor'] as const;const style:Record<string,string>={};
  for(const [index,row] of meta[id].colors.entries()){const type=Number(row[1]);if(!type)continue;const field=fields[type] as 'hairColor'|'skinColor'|'shirtColor'|'pantsColor';if(c[field]!==base[field])style[`--v${index}`]=tintColor(String(row[0]),base[field],c[field]);}
  return style as CSSProperties;
}
export interface InlineAvatarProps {id:AvatarId; config?:AvatarConfig; crop?:'full'|'portrait'|'face'; className?:string; label?:string; decorative?:boolean;}
/** A synchronous, accessible local vector. It needs no network, fonts, emoji glyphs or WebGL. */
export default function InlineAvatar({id:requestedId,config,crop='full',className='',label,decorative=false}:InlineAvatarProps){
  const preset=getAvatarPreset(requestedId);const id=preset.id;
  const token=useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const b=meta[id].bounds, mid=b[0]+b[2]/2;
  const isDefault=!config || config.shirtStyle===preset.defaultConfig.shirtStyle;
  const bodyId:AvatarId=isDefault?id:config.shirtStyle==='hoodie'?(preset.gender==='girl'?'girl_1':'boy_1'):config.shirtStyle==='sporty'?'boy_3':(preset.gender==='girl'?'girl_2':'boy_2');
  const bodyColors=palette(bodyId,config);
  const headColors=bodyId===id?bodyColors:palette(id,config);
  const top=Math.max(0,b[1]-10),bodyBounds=meta[bodyId].bounds;
  const bottom=isDefault?b[1]+b[3]:bodyBounds[1]+bodyBounds[3]+neck[id][1]-neck[bodyId][1];
  const full=`${mid-130} ${top} 260 ${bottom-top+12}`;
  const portrait=`${mid-110} ${b[1]-8} 220 ${eyes[id]-b[1]+94}`;
  const face=`${mid-75} ${b[1]-5} 150 ${eyes[id]-b[1]+64}`;
  return <svg className={`inline-avatar ${className}`} data-avatar={id} data-crop={crop} viewBox={crop==='full'?full:crop==='face'?face:portrait} preserveAspectRatio={crop==='full'?'xMidYMid meet':'xMidYMin meet'} role={decorative?undefined:'img'} aria-hidden={decorative||undefined} aria-label={decorative?undefined:label||`${preset.name}, ${preset.genderLabel.toLowerCase()}, ${crop==='full'?'seluruh badan':'potret karakter'}`} focusable="false" xmlns="http://www.w3.org/2000/svg">
    {!decorative&&<title>{label||`${preset.name} — ${preset.tagline}`}</title>}
    {isDefault || crop!=='full' ? <use href={`#explorer-art-${id}`} style={headColors}/> : <>
      <defs><clipPath id={`head-${token}`}><rect x="0" y="0" width="360" height={neck[id][1]+1}/></clipPath><clipPath id={`body-${token}`}><rect x="0" y={neck[bodyId][1]} width="360" height="400"/></clipPath></defs>
      <g transform={`translate(${neck[id][0]-neck[bodyId][0]} ${neck[id][1]-neck[bodyId][1]})`}><use href={`#explorer-art-${bodyId}`} clipPath={`url(#body-${token})`} style={bodyColors}/>
      {config?.shirtStyle==='uniform'&&<g transform={`translate(${neck[bodyId][0]} ${neck[bodyId][1]+8})`}><path d="M-25 6-6 0 0 11-11 24Z M0 11 8 0 24 7 12 24Z" fill="#f6f1e3"/><path d="M-4 12 4 12 6 19 2 24 8 61 0 68-6 61-2 24-6 19Z" fill={config.shirtColor}/></g>}</g>
      <use href={`#explorer-art-${id}`} clipPath={`url(#head-${token})`} style={headColors}/>
    </>}
  </svg>;
}
