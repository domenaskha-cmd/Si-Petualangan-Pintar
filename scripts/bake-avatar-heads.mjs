// Offline artwork bake. Runtime loads only small, local color atlases and masks.
// Coordinates below are artist landmarks on a 300 x 400 orthographic study.
import fs from 'node:fs/promises';
import sharp from 'sharp';
const frontInfo = [
 {name:'raka',id:'boy_1',top:20,bottom:142,mid:150,rear:[45,318], eyes:[[128,98,11,8],[159,99,13,9]],nose:[143,115],limit:[[111,90,210],[122,105,187],[132,116,170],[139,132,157],[142,141,148]], height:.88},
 {name:'alya',id:'girl_1',top:30,bottom:140,mid:150,rear:[77,312],eyes:[[126,96,11,8],[164,96,12,9]],nose:[144,111],limit:[[103,96,206],[117,103,198],[126,111,184],[133,123,172],[140,142,151]],height:.86},
 {name:'bima',id:'boy_2',top:24,bottom:130,mid:150,rear:[65,313],eyes:[[129,88,10,7],[160,88,11,8]],nose:[145,101],limit:[[106,96,203],[116,111,181],[124,125,169],[130,142,150]],height:.84},
 {name:'nadia',id:'girl_2',top:36,bottom:148,mid:149,rear:[53,311],eyes:[[134,100,10,8],[174,101,11,8]],nose:[155,117],limit:[[137,86,207],[144,104,196],[148,127,182]],height:.87},
 {name:'dito',id:'boy_3',top:32,bottom:144,mid:150,rear:[37,306],eyes:[[129,102,10,8],[161,102,10,8]],nose:[144,116],limit:[[118,102,197],[130,116,178],[138,129,166],[144,142,150]],height:.85},
 {name:'zahra',id:'girl_3',top:31,bottom:163,mid:149,rear:[49,367],eyes:[[143,89,10,8],[175,86,10,8]],nose:[162,100],limit:[[124,96,196],[138,108,189],[151,116,192],[159,134,184],[163,145,173]],height:.96},
];
const output='public/art/headmaps';await fs.mkdir(output,{recursive:true});
const W=768,H=448,ROWS=52;
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(x,hi));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const mix=(a,b,t)=>a*(1-t)+b*t;
const rear=await sharp('scripts/art/rear-studies.webp').resize(2400,1600).removeAlpha().raw().toBuffer();
const shapes={};
function reader(data,w,h,scale=1,ox=0,oy=0){return(x,y)=>{const ix=clamp((x+ox)*scale,0,w-1),iy=clamp((y+oy)*scale,0,h-1);const x0=Math.floor(ix),y0=Math.floor(iy);const dx=ix-x0,dy=iy-y0;const p=(a,b,c)=>data[3*(Math.min(b,h-1)*w+Math.min(a,w-1))+c];return [0,1,2].map(c=>mix(mix(p(x0,y0,c),p(x0+1,y0,c),dx),mix(p(x0,y0+1,c),p(x0+1,y0+1,c),dx),dy));};}
function limits(pts,y){if(!pts.length||y<pts[0][0])return[0,400];let i=1;while(i<pts.length&&pts[i][0]<y)i++;if(i===pts.length)return pts[i-1].slice(1);const t=(y-pts[i-1][0])/(pts[i][0]-pts[i-1][0]);return[mix(pts[i-1][1],pts[i][1],t),mix(pts[i-1][2],pts[i][2],t)];}
function outline(read,y,width,lim,center){const bg=read(3,y);let left=width,right=0;const step=.5;for(let x=Math.max(3,lim[0]);x<Math.min(width-3,lim[1]);x+=step){const c=read(x,y);if(Math.hypot(...c.map((v,k)=>v-bg[k]))>52){left=Math.min(x,left);right=Math.max(x,right);}}if(right<=left)return[center-.6,center+.6];return[left+.5,right-.5];}
for(const [i,s] of frontInfo.entries()){
 const data=await sharp(`public/art/${s.name}-full.webp`).resize(900,1200).removeAlpha().raw().toBuffer();
 const front=reader(data,900,1200,3),back=reader(rear,2400,1600,2,(i%3)*400,Math.floor(i/3)*400);
 const frontRows=[],backRows=[];
 for(let y=0;y<H;y++){
  const t=y/(H-1),fy=mix(s.top,s.bottom,t),by=mix(...s.rear,t);
  const bounds=outline(front,fy,300,limits(s.limit,fy),s.mid);
  let rearlim=[0,400];
  if(s.name==='alya'){rearlim=limits([[80,70,330],[152,87,314],[190,99,302],[245,105,294],[275,125,280],[313,163,242]],by);}
  frontRows.push(bounds);backRows.push(outline(back,by,400,rearlim,200));
 }
 const color=Buffer.alloc(W*H*3),mask=Buffer.alloc(W*H*3);
 const matte=(c,read,y)=>{const bg=read(3,y);return Math.hypot(...c.map((v,k)=>v-bg[k]))<48;};
 for(let y=0;y<H;y++){
  const t=y/(H-1),fy=mix(s.top,s.bottom,t),by=mix(...s.rear,t),fr=frontRows[y],br=backRows[y];
  for(let x=0;x<W;x++){
   const a=(x/(W-1)-.5)*2*Math.PI,sin=Math.sin(a),cos=Math.cos(a),fk=smooth(-.24,.24,cos);
   // Small edge inset avoids sampling the studio background on the silhouette.
   let fx=mix(fr[0],fr[1],.5+sin*.489),bx=mix(br[0],br[1],.5-sin*.489);
   let f=front(fx,fy),b=back(bx,by);
   // Fill narrow negative spaces between locks without baking background color into hair.
   for(let n=0;n<6 && Math.abs(sin)>.966 && matte(f,front,fy);n++){fx=mix(fx,(fr[0]+fr[1])/2,.035);f=front(fx,fy);}
   for(let n=0;n<8&&matte(b,back,by);n++){bx=mix(bx,(br[0]+br[1])/2,.13);b=back(bx,by);}
   const c=b.map((v,k)=>mix(v,f[k],fk));const p=3*(y*W+x);
   for(let k=0;k<3;k++)color[p+k]=clamp(Math.round(c[k]),0,255);
   // Keep eye whites, pupils, teeth, glasses and accessories untouched when tinting.
   const eyeLine=s.eyes[0][1],fgFace=fy>eyeLine-15 && fx>fr[0]+(fr[1]-fr[0])*.13 && fx<fr[1]-(fr[1]-fr[0])*.12;
   const reserved=s.eyes.some(([ex,ey,rx,ry])=>((fx-ex)/(rx*1.4))**2+((fy-ey)/(ry*1.7))**2<1);
   let hair= s.id==='girl_3' ? smooth(-8,6,c[1]-c[0]) : (1-smooth(83,148,Math.max(...c)))*((fk>.5&&fgFace)?0:1);
   if(s.id==='girl_3'&&(cos<-.15||t<.14||t>.85))hair=1;
   const skin=(1-hair)*smooth(45,95,c[0])*smooth(14,40,c[0]-c[2])*(1-smooth(235,253,Math.min(...c)));
   mask[p]=Math.round(255*hair);mask[p+1]=Math.round(255*(fk>.5&&reserved?0:skin));mask[p+2]=0;
  }
 }
 const scale=s.height/(s.bottom-s.top),shape=[];
 for(let j=0;j<=ROWS;j++){const v=j/ROWS,row=Math.round(v*(H-1));let l=0,r=0,n=0;for(let k=Math.max(row-3,0);k<=Math.min(row+3,H-1);k++){l+=frontRows[k][0];r+=frontRows[k][1];n++;}l/=n;r/=n;const cx=((l+r)/2-s.mid)*scale;const rad=Math.max(.008,(r-l)*.5*scale);shape.push([+cx.toFixed(4),+rad.toFixed(4)]);}
 const coords=(pt)=>[+((pt[0]-s.mid)*scale).toFixed(4),+((s.bottom-pt[1])*scale).toFixed(4)];
 shapes[s.id]={height:s.height,offset:s.id==='girl_3'?-.15:-.015,rows:shape,nose:coords(s.nose),eyes:s.eyes.map(e=>[...coords(e),+(e[2]*scale).toFixed(4),+(e[3]*scale).toFixed(4)])};
 await sharp(color,{raw:{width:W,height:H,channels:3}}).webp({quality:92}).toFile(`${output}/${s.id}.webp`);
 await sharp(mask,{raw:{width:W,height:H,channels:3}}).resize(384,224).png({palette:true,colors:64}).toFile(`${output}/${s.id}-tint.png`);
 console.log(`Baked ${s.name}: sculpt profile, front/back atlas and hair/skin mask`);
}
await fs.writeFile('src/data/head-shapes.json',JSON.stringify(shapes));
