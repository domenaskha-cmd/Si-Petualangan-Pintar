import * as THREE from "three";
import type {AvatarConfig} from "@/types/game";
import {outfitTexture} from "./vectorTextures";

type Row = [height:number, width:number, depth:number, x?:number, z?:number];
/** Closed oval cross sections. All joint surfaces share vertices continuously. */
export function tailoredGeometry(rows:Row[], segments=24) {
  const pos:number[]=[],uv:number[]=[],indices:number[]=[];
  const hi=rows[0][0],lo=rows[rows.length-1][0];
  for(let r=0;r<rows.length;r++){
    const [y,rx,rz,cx=0,cz=0]=rows[r];
    for(let k=0;k<=segments;k++){
      const u=k/segments,a=(u-.5)*2*Math.PI;
      pos.push(cx+rx*Math.sin(a),y,cz+rz*Math.cos(a));uv.push(u,(y-lo)/(hi-lo));
      if(r<rows.length-1&&k<segments){const q=r*(segments+1)+k;indices.push(q,q+segments+1,q+1,q+1,q+segments+1,q+segments+2);}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}
export function hingedGarment(rows:Row[], hingeY:number, material:THREE.Material|THREE.Material[], hingeWidth=.1,splitY?:number){
  const N=18,geo=tailoredGeometry(rows,N),idx:number[]=[],weights:number[]=[];
  const p=geo.getAttribute('position');
  for(let i=0;i<p.count;i++){const t=THREE.MathUtils.smoothstep(hingeY-p.getY(i),-hingeWidth,hingeWidth);idx.push(0,1,0,0);weights.push(1-t,t,0,0);}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(idx,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  if(Array.isArray(material)&&splitY!==undefined){for(let r=0;r<rows.length-1;r++)geo.addGroup(r*N*6,N*6,rows[r][0]>splitY?0:1);}
  const base=new THREE.Bone(),joint=new THREE.Bone();joint.position.y=hingeY;base.add(joint);
  const mesh=new THREE.SkinnedMesh(geo,material);mesh.castShadow=true;mesh.frustumCulled=false;mesh.add(base);
  const skeleton=new THREE.Skeleton([base,joint]);mesh.bind(skeleton);
  return {mesh,joint,dispose(){geo.dispose();skeleton.dispose();}};
}
export function illustratedFabric(config:AvatarConfig){
  const tex=outfitTexture(config);
  const mat=new THREE.MeshBasicMaterial({map:tex.map,toneMapped:false});
  return {material:mat,dispose(){tex.release();mat.dispose();}};
}
