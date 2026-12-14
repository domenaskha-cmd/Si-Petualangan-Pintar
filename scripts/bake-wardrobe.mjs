// Capture the clothing's seams, shading, collars and knit weave from our own renders.
import sharp from 'sharp';
import fs from 'node:fs/promises';
await fs.mkdir('public/art/wardrobe',{recursive:true});
const costumes=[
 ['raka',140,257,[[0,132,176],[.17,119,181],[.42,114,181],[.66,108,178],[.88,101,178],[1,107,166]],[97,114,132]],
 ['alya',140,251,[[0,125,164],[.20,113,179],[.45,112,183],[.79,108,183],[1,115,176]],[193,92,76]],
 ['bima',129,245,[[0,132,164],[.16,120,175],[.43,118,176],[.75,115,178],[1,119,174]],[203,153,56]],
 ['nadia',144,249,[[0,131,169],[.14,120,177],[.43,118,178],[.75,115,174],[1,119,172]],[144,108,164]],
 ['dito',142,236,[[0,131,165],[.16,118,175],[.43,116,176],[.75,118,175],[1,122,170]],[69,112,81]],
 ['zahra',151,244,[[0,128,174],[.16,124,178],[.43,121,182],[.75,121,181],[1,125,181]],[65,98,96]],
];
for(const [name,top,bottom,rows,base] of costumes){
 const data=await sharp(`public/art/${name}-full.webp`).resize(900,1200).removeAlpha().raw().toBuffer();const w=512,h=384;const out=Buffer.alloc(w*h*3);
 for(let j=0;j<h;j++){const v=j/(h-1);let row=1;while(row<rows.length-1&&rows[row][0]<v)row++;let a=rows[row-1],b=rows[row],t=(v-a[0])/(b[0]-a[0]);let L=a[1]*(1-t)+b[1]*t,R=a[2]*(1-t)+b[2]*t;
  for(let i=0;i<w;i++){const u=i/(w-1),angle=(u-.5)*2*Math.PI,cos=Math.cos(angle),x=(L+R)/2+(R-L)/2*Math.sin(angle),y=top+(bottom-top)*v;const n=3*(Math.round(y*3)*900+Math.round(x*3));let src=[data[n],data[n+1],data[n+2]];
   const sample=(px,py)=>{const q=3*(Math.max(0,Math.min(1199,Math.round(py*3)))*900+Math.max(0,Math.min(899,Math.round(px*3))));return [data[q],data[q+1],data[q+2]]};
   const bg=sample(3,y);const isBackground=c=>Math.hypot(...c.map((v,k)=>v-bg[k]))<35;
   // Hands are animated independently. Reconstruct the fabric beneath them from
   // the mirrored side of the very same garment; keep buttons, strings and seams.
   const handRegions={raka:[[163,167,203,218]],alya:[[95,154,134,190]],bima:[[159,147,193,191]],nadia:[[99,156,142,202]],dito:[[172,200,201,232]],zahra:[[113,164,155,212]]};
   const inHand=handRegions[name].some(([x0,y0,x1,y1])=>x>=x0&&x<=x1&&y>=y0&&y<=y1);
   const skin=src[0]>src[1]*1.12&&src[1]>src[2]*1.05&&src[2]>src[1]*.53&&src[0]>98;
   if(isBackground(src)||(inHand && skin)){const alt=sample(L+R-x,y);src=isBackground(alt)?base:alt;}

   const mix=Math.min(1,Math.max(0,(cos+.05)*3));const weave=(Math.sin(v*2600)*.015+Math.sin(u*2100)*.012);const fold=1-.07*Math.cos(v*45+Math.sin(u*10)*3)*Math.pow(v,2);
   for(let k=0;k<3;k++)out[3*(j*w+i)+k]=Math.min(255,Math.round(src[k]*mix+base[k]*(1+weave)*fold*(1-mix)));
  }
 }
 await sharp(out,{raw:{width:w,height:h,channels:3}}).webp({quality:93}).toFile(`public/art/wardrobe/${name}.webp`);
}
console.log('Six detailed garment atlases baked.');
