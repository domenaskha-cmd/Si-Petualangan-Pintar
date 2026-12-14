import {useId} from 'react';

/** An entirely inline, layered storybook meadow. The stage has no bitmap dependencies. */
export default function MeadowScene({className=''}:{className?:string}){
 const u='m'+useId().replace(/[^\w-]/g,'');const g=(s:string)=>`url(#${u}-${s})`;
 const pines=(n:number,x:number,y:number,scale:number,tone:string,seed:number)=>Array.from({length:n},(_,i)=><use key={i} href={`#${u}-pine`} transform={`translate(${x+i*(24*scale)} ${y+Math.sin(i*1.32+seed)*11}) scale(${scale*(.76+((i*7)%5)*.09)})`} fill={tone}/>);
 const bloom=(x:number,y:number,s:number)=> <g key={`${x}:${y}`} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 0q1-7 3-12M1-5q-10-1-12-7 11-1 12 7M2-9q5-8 12-6-4 7-12 6" fill="#647f39" stroke="#678943" strokeWidth="1.3"/><g transform="translate(3 -13)">{[0,72,144,216,288].map(a=><ellipse key={a} cx="0" cy="-3.6" rx="2.4" ry="4" transform={`rotate(${a})`} fill="#fff9d8"/>)}<circle r="2.7" fill="#efc357"/></g></g>;
 return <svg viewBox="0 0 520 430" preserveAspectRatio="xMidYMid slice" className={`meadow-art ${className}`} aria-hidden="true" focusable="false">
 <defs>
  <linearGradient id={`${u}-sky`} x2=".15" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#bcded2"/><stop offset=".69" stopColor="#e6edc7"/><stop offset="1" stopColor="#e8e8b6"/></linearGradient>
  <radialGradient id={`${u}-sun`} cx=".46" cy=".38" r=".72"><stop stopColor="#fffce3" stopOpacity=".9"/><stop offset=".63" stopColor="#fffbcf" stopOpacity=".18"/><stop offset="1" stopColor="#f7ffd6" stopOpacity="0"/></radialGradient>
  <linearGradient id={`${u}-wood`} x2="1" y2=".1"><stop stopColor="#6b7c4f"/><stop offset=".53" stopColor="#8a8c58"/><stop offset="1" stopColor="#b4ad74"/></linearGradient>
  <linearGradient id={`${u}-hill`} x2=".1" y2="1"><stop stopColor="#a1be87"/><stop offset="1" stopColor="#b7cc97"/></linearGradient>
  <linearGradient id={`${u}-grass`} x2=".14" y2="1"><stop stopColor="#becf93"/><stop offset=".52" stopColor="#a2bd77"/><stop offset="1" stopColor="#83a15e"/></linearGradient>
  <radialGradient id={`${u}-foliage`} cx=".7" cy=".12" r=".96"><stop stopColor="#bad38e"/><stop offset=".35" stopColor="#8eaf72"/><stop offset=".72" stopColor="#749c69"/><stop offset="1" stopColor="#5c8662"/></radialGradient>
  <radialGradient id={`${u}-bush`} cx=".6" cy=".14" r="1"><stop stopColor="#bed28a"/><stop offset=".57" stopColor="#92af68"/><stop offset="1" stopColor="#738e58"/></radialGradient>
  <linearGradient id={`${u}-trail`} x2=".1" y2="1"><stop stopColor="#e1d9aa"/><stop offset="1" stopColor="#c4ce8c"/></linearGradient>
  <g id={`${u}-pine`}><path d="m0-52-10 19 5-1-12 18 7-1-11 17q22 7 42 0l-12-18 7 2-12-18 5 1z"/><path d="M-1-7h3v18h-3z"/></g>
  <g id={`${u}-cloud`} fill="#f6fae8"><path d="M0 12q-9-1-9-9 0-11 16-9 0-17 18-17 14 0 18 12 15-4 20 8 14-2 16 7 2 8-11 8z"/></g>
  <g id={`${u}-leaf`}><path d="M0 0q-4-8 9-12 3 8-9 12Z" fill="#b4c784"/><path d="m0 0 6-8" stroke="#8caa6e" strokeWidth=".7"/></g>
 </defs>
 <path d="M0 0h520v430H0z" fill={g('sky')}/><path d="M0 0h520v370H0z" fill={g('sun')}/>
 <g opacity=".78"><use href={`#${u}-cloud`} transform="translate(96 66) scale(.93)"/><use href={`#${u}-cloud`} transform="translate(311 48) scale(.58)"/><use href={`#${u}-cloud`} transform="translate(411 108) scale(.7)"/></g>
 <path d="M0 179Q52 153 88 170q55-26 98-66 17-15 34 4 34 35 66 54 22 10 43-10 55-48 90-23 38 26 101 13v143H0Z" fill="#bbcfc0"/>
 <path d="M0 195q30-4 68-35 22-15 52 8 30 22 70 19 54-46 87-49 23-2 47 24 31 33 76 24 43-18 75-43 20-16 45-12v128H0Z" fill="#a8c7ac"/>
 <path d="M0 226q74-50 135-27 51 17 89-10 51-30 93-5 45 26 87-2 70-39 116-15v105H0Z" fill={g('hill')}/>
 <g opacity=".7">{pines(22,-5,220,.94,'#97b58b',6)}</g>
 <path d="M0 213C74 182 108 199 160 218c73 27 117 32 176 11 68-26 107-27 184-36v127H0Z" fill="#abc494"/>
 <g>{pines(8,-1,242,1.22,'#87a97d',1)}{pines(7,365,226,1.1,'#90ad80',4)}</g>
 <g opacity=".85" transform="translate(410 205)"><path d="m0 9 14-9 17 11v16H0z" fill="#edd9ae"/><path d="m-4 9 17-14 22 14-4 3-17-11L0 12Z" fill="#be957a"/><path d="M13 16h5v11h-5z" fill="#898b73"/><path d="M22 14h5v6h-5z" fill="#a5c1b5"/></g>
 <path d="M0 244c81-22 137-6 202 12 108 30 174-39 318-27v201H0Z" fill={g('grass')}/>
 <path d="M0 259q83-21 165 4 77 22 135 7-74 31-176 4-82-22-124-2z" fill="#d2da9e" opacity=".7"/>
 <path d="M408 232c-36 18-78 21-98 38-31 28 29 34 52 46 34 16 24 33-24 42 54-5 89-17 60-39-21-16-79-23-70-43 13-19 59-27 88-44z" fill={g('trail')}/>
 <g opacity=".77" transform="translate(-10 249) rotate(-4)"><path d="M0 7q50-9 114-2v6Q48 5 0 13Z" fill="#9c9369"/><path d="M0 19q56-9 114-3v5Q45 15 0 25Z" fill="#978b62"/>{[3,27,52,77,103].map((x,i)=><path key={x} d={`M${x} ${i%2?-3:-5}l3-5 3 5v36h-6Z`} fill={g('wood')}/>)}</g>
 <g><path d="M-5 279 4 162-25 90 1 87l20 50 1-78 16 2-4 77 30-25 5 6-34 43-10 119Z" fill={g('wood')}/>
 <path d="M-20 100Q-44 52-12 39-6-5 31 5q28-28 47 6 40-6 45 22 32 10 14 43 23 26-8 45-4 27-42 20-37 27-62 0-49 11-45-41z" fill={g('foliage')}/>
 <path d="M-10 52q8-27 35-26 17-18 40-7 28-6 32 14 25-1 34 22-31-15-47 2-23-13-43 4-13-13-51-9z" fill="#acca88" opacity=".78"/>
 <path d="M-5 98q24 11 44-4 16 12 37-1 23 11 52-10-9 32-49 34-24 21-53 1-17 6-31-3z" fill="#5f8d65" opacity=".44"/>
 {Array.from({length:24},(_,i)=><ellipse key={i} cx={(i*37)%124-5} cy={23+(i*31)%85} rx={3+(i%4)} ry={1.5+(i%2)} fill={i%3?'#bed596':'#668e63'} opacity=".45" transform={`rotate(-18 ${(i*37)%124-5} ${23+(i*31)%85})`}/>)}
 </g>
 <g transform="translate(497 229) scale(.89)"><path d="m-8 44 3-85-22-35 8-4 21 23 9-57 6 2-9 112 23-34 5 9-29 49Z" fill={g('wood')}/><path d="M-38-57q-26-17-14-40-5-28 24-38 13-33 41-20 28-18 43 9 32 10 16 44 16 29-13 39-13 26-42 13-30 16-55-7Z" fill={g('foliage')}/><path d="M-43-111q2-21 24-24 21-27 42-10 22 1 26 21-33-11-47 8-26-12-45 5Z" fill="#b4cc8b"/></g>
 <g opacity=".76">{Array.from({length:36},(_,i)=>{const x=(i*89+9)%540,y=286+(i*41)%145;return <path key={i} d={`M${x} ${y}q-8-2-9-9 6 1 9 9-2-10 2-12 3 7-2 12 6-9 11-8-3 7-11 8Z`} fill={i%4?'#85a367':'#d6dc9b'}/>})}</g>
 <path d="M-10 359q8-33 34-18-9-38 16-41 31-5 32 26 29-14 36 17 30-5 37 22-59 6-155 3Z" fill={g('bush')}/>
 <path d="M401 365q0-30 21-23-2-25 22-25 5-28 27-19 11-22 28-12 28-9 35 27v56Z" fill={g('bush')}/>
 <g fill="#b7bf8e"><path d="m62 371 10-7 17 3 7 7-20 3Z"/><path d="m424 379 6-7 12-1 10 8-18 2Z"/></g>
 <g fill="#d5d8b0"><path d="m62 371 10-7 17 3-10 5Z"/><path d="m424 379 6-7 12-1-8 7Z"/></g>
 {[ [18,377,.8],[43,355,.65],[96,390,.8],[115,374,.55],[387,386,.75],[472,368,.85],[452,347,.6],[20,414,.66],[492,404,.83] ].map(([x,y,s])=>bloom(x,y,s))}
 <g fill="#fff8d4" opacity=".84">{[[125,108,4],[393,88,3],[126,208,3],[362,171,4],[73,178,2]].map(([x,y,r])=><path key={x+':'+y} d={`M${x} ${y-r}q0 ${r} ${r} ${r}q-${r} 0-${r} ${r}q0-${r}-${r}-${r}q${r} 0 ${r}-${r}Z`}/>)}</g>
 <use href={`#${u}-leaf`} transform="translate(98 144) rotate(35)"/><use href={`#${u}-leaf`} transform="translate(371 124) rotate(66) scale(.7)"/>
 </svg>;
}
