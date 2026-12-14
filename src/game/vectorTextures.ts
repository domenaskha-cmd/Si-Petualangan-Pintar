import * as THREE from 'three';
import faces from '@/art/faces.json';
import fabrics from '@/art/fabrics.json';
import {getAvatarPreset} from '@/data/avatars';
import {tintColor} from '@/art/paint';
import type {AvatarConfig,AvatarId} from '@/types/game';

// Draw directly into memory. No TextureLoader, Image, fetch or file dependency.
const cache=new Map<string,{map:THREE.CanvasTexture;refs:number}>();
function texture(key:string,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  let shared=cache.get(key);
  if(!shared){const cv=document.createElement('canvas');cv.width=w*2;cv.height=h*2;const c=cv.getContext('2d');if(!c)throw new Error('Canvas 2D tidak tersedia');c.scale(2,2);draw(c);const map=new THREE.CanvasTexture(cv);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=2;shared={map,refs:0};cache.set(key,shared);}shared.refs++;const asset=shared;return{map:asset.map,release(){if(--asset.refs===0){asset.map.dispose();cache.delete(key);}}};
}
export function faceTexture(c:AvatarConfig){const d=getAvatarPreset(c.avatarId).defaultConfig;return texture(`${c.avatarId}:${c.hairColor}:${c.skinColor}`,320,184,ctx=>{ctx.fillStyle=c.skinColor;ctx.fillRect(0,0,320,184);for(const [color,part,path] of faces[c.avatarId] as [string,number,string][]){ctx.fillStyle=part===1?tintColor(color,d.hairColor,c.hairColor):part===2?tintColor(color,d.skinColor,c.skinColor):color;ctx.fill(new Path2D(path));}});}
export function outfitTexture(c:AvatarConfig){const a=getAvatarPreset(c.avatarId);const source:AvatarId=a.defaultConfig.shirtStyle===c.shirtStyle?c.avatarId:c.shirtStyle==='sporty'?'boy_3':c.shirtStyle==='jacket'?'boy_2':'boy_1';const d=getAvatarPreset(source).defaultConfig;return texture(`garment:${source}:${c.shirtColor}`,192,144,ctx=>{ctx.fillStyle=c.shirtColor;ctx.fillRect(0,0,192,144);for(const [color,path] of fabrics[source]){const n=parseInt(color.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;const neutral=Math.max(r,g,b)-Math.min(r,g,b)<12;ctx.fillStyle=neutral?color:tintColor(color,d.shirtColor,c.shirtColor);ctx.fill(new Path2D(path));}});}
