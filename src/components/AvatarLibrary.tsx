import drawings from '@/art/characters.json';
import finishing from '@/art/expressions.json';
import type {VectorDrawing} from '@/art/types';
import {Fragment} from 'react';

// All artwork is document-local, including shadows and glossy eyes. No URLs to
// files, <image> elements, data-uri bitmaps, font emoji, or hydration dependency.
export default function AvatarLibrary(){
 return <svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style={{position:'absolute',overflow:'hidden',pointerEvents:'none'}}><defs>
   <filter id="char-skin-soft" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="1.65"/></filter>
   <filter id="char-velvet" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation=".29"/></filter>
   <radialGradient id="char-hazel" cx=".52" cy=".73" r=".75"><stop stopColor="#b89b64"/><stop offset=".68" stopColor="#7c613f"/><stop offset="1" stopColor="#39291c"/></radialGradient>
   <linearGradient id="char-sclera" x2=".12" y2="1"><stop stopColor="#d0c5bb"/><stop offset=".4" stopColor="#f4efe7"/><stop offset=".82" stopColor="#fffef6"/><stop offset="1" stopColor="#e4dbcf"/></linearGradient>
   {Object.entries(drawings).map(([id,raw])=>{
     const d=raw as unknown as VectorDrawing,face=finishing[id as keyof typeof finishing];
     const markup=d.layers.map(([idx,path])=>{const [color,part]=d.colors[idx];return `<path fill="${part?`var(--v${idx},${color})`:color}" d="${path}"/>`;}).join('');
     return <Fragment key={id}>
       <g id={`explorer-base-${id}`} dangerouslySetInnerHTML={{__html:markup}}/>
       <clipPath id={`explorer-cheek-${id}`}><path d={face.clip} transform="scale(.6)"/></clipPath>
       <g id={`explorer-art-${id}`}>
         <use href={`#explorer-base-${id}`} filter="url(#char-velvet)"/>
         <g clipPath={`url(#explorer-cheek-${id})`}><use href={`#explorer-base-${id}`} filter="url(#char-skin-soft)"/></g>
         <g transform="scale(.6)">{face.eyes.map(([x,y,ir,iy,px,py],i)=>{const w=ir*1.33,h=iy*1.02;return <g key={i} transform={`translate(${x+(i?0:-1)} ${y+1}) rotate(${i?4:-4})`}>
           <path d={`M${-w} 3C${-w-1} ${-h*.7} ${-w*.5} ${-h*1.16} 0 ${-h}C${w*.65} ${-h*1.02} ${w*1.12} ${-h*.35} ${w} 3C${w*.83} ${h*.8} ${-w*.83} ${h*1.04} ${-w} 3Z`} fill="url(#char-sclera)"/>
           <ellipse cy="-1" rx={ir*.8} ry={iy*.79} fill="url(#char-hazel)"/><ellipse cy="-1.5" rx={px*.78} ry={py*.77} fill="#201915"/>
           <circle cx={px*.28} cy={-py*.54-1} r={px*.24} fill="#fffdf6"/><circle cx={-px*.36} cy={py*.25} r={px*.09} fill="#e2d7bd"/>
           <path d={`M${-w} 3C${-w-1} ${-h*.7} ${-w*.5} ${-h*1.16} 0 ${-h}C${w*.65} ${-h*1.02} ${w*1.12} ${-h*.35} ${w} 3C${w*.91} ${-h*.3} ${w*.64} ${-h*.85} 0 ${-h*.89}C${-w*.57} ${-h*.9} ${-w*.89} ${-h*.55} ${-w} 3Z`} fill="#513626"/>
         </g>})}</g>
       </g></Fragment>;
   })}
 </defs></svg>;
}
