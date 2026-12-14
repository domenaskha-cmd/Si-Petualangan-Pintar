import * as THREE from "three";
import profiles from "@/data/head-shapes.json";
import { getAvatarPreset } from "@/data/avatars";
import type { AvatarConfig, AvatarId } from "@/types/game";

// Each portrait uses a closed, sculpted shell rather than a camera-facing sprite.
// Our image studies are projected onto different front/back UV charts offline.
// Sharing locally baked atlases keeps the ten NPCs inexpensive on mobile.
type SharedAtlas = { color: THREE.Texture; mask: THREE.Texture; refs: number };
const atlases = new Map<AvatarId, SharedAtlas>();
function acquireAtlas(id: AvatarId) {
  let a = atlases.get(id);
  if (!a) {
    const loader = new THREE.TextureLoader();
    const color = loader.load(`/art/headmaps/${id}.webp`); color.colorSpace = THREE.SRGBColorSpace;
    const mask = loader.load(`/art/headmaps/${id}-tint.png`);
    color.wrapS = mask.wrapS = THREE.RepeatWrapping;
    color.anisotropy = 4; mask.anisotropy = 2;
    a = { color, mask, refs: 0 }; atlases.set(id, a);
  }
  a.refs++;
  const entry = a;
  return { ...entry, release() { if (--entry.refs === 0) { entry.color.dispose(); entry.mask.dispose(); atlases.delete(id); } } };
}
function gain(from: string, to: string) {
  const a = new THREE.Color(from), b = new THREE.Color(to);
  return new THREE.Vector3(b.r / Math.max(a.r,.007),b.g / Math.max(a.g,.007),b.b / Math.max(a.b,.007)).clampScalar(.13,15);
}

export function makePortraitHead(config: AvatarConfig, detailed: boolean) {
  const id = config.avatarId, profile = profiles[id], base = getAvatarPreset(id).defaultConfig;
  const atlas = acquireAtlas(id);
  const group = new THREE.Group();
  group.position.y = profile.offset;
  const blink = { value: 0 };
  const material = new THREE.MeshBasicMaterial({ map: atlas.color, toneMapped:false });
  // Lighting is baked into the portrait: avoid re-lighting its illustrated skin.
  // This stays a depth-tested solid and casts the correct moving ground shadow.
  material.onBeforeCompile = program => {
    program.uniforms.sppMask = {value:atlas.mask};
    program.uniforms.sppHair = {value:gain(base.hairColor,config.hairColor)};
    program.uniforms.sppSkin = {value:gain(base.skinColor,config.skinColor)};
    program.uniforms.sppBlink = blink;
    program.uniforms.sppLids = {value:new THREE.Color(config.skinColor)};
    program.uniforms.sppEyes = {value:profile.eyes.map(e=>new THREE.Vector4(e[0],e[1],e[2],e[3]))};
    program.vertexShader = program.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 sppLocal;').replace('#include <begin_vertex>', '#include <begin_vertex>\nsppLocal = position;');
    program.fragmentShader = program.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D sppMask; uniform vec3 sppHair, sppSkin, sppLids; uniform vec4 sppEyes[2]; uniform float sppBlink; varying vec3 sppLocal;').replace('#include <map_fragment>', `
      #include <map_fragment>
      vec2 pigment = texture2D(sppMask, vMapUv).rg;
      diffuseColor.rgb *= mix(vec3(1.0), sppHair, pigment.r) * mix(vec3(1.0), sppSkin, pigment.g);
      if (sppLocal.z > 0.10 && sppBlink > 0.005) {
        for (int i = 0; i < 2; ++i) {
          vec2 uvEye = (sppLocal.xy - sppEyes[i].xy) / sppEyes[i].zw;
          float interior = 1.0 - smoothstep(0.82, 1.12, length(uvEye));
          float lidLine = 1.15 - sppBlink * 2.15 + 0.16*uvEye.x*uvEye.x;
          float cover = interior * smoothstep(lidLine - 0.08, lidLine + 0.08, uvEye.y);
          float edge = 0.75 + 0.25*smoothstep(0.0, 0.18, abs(uvEye.y-lidLine));
          diffuseColor.rgb = mix(diffuseColor.rgb, sppLids * edge, cover);
        }
      }
    `);
  };
  const points:number[]=[],uv:number[]=[],indices:number[]=[];
  const N=detailed?80:48, M=profile.rows.length-1;
  for(let j=0;j<=M;j++) {
    const t=j/M;
    const [cx,rad]=profile.rows[j];
    const y=profile.height*(1-t);
    for(let k=0;k<=N;k++) {
      const u=k/N,a=(u-.5)*2*Math.PI,cos=Math.cos(a);
      const x=cx+rad*Math.sin(a);
      const depth=.365*Math.pow(Math.max(.0001, Math.sin(t*Math.PI)),.53);
      let z=depth*cos-(1-cos)*.012;
      if(cos>0) {
        // A round nose, cheeks and brow ridge give the painted face a real profile.
        const g=(px:number,py:number,rx:number,ry:number)=>Math.exp(-(((x-px)/rx)**2+((y-py)/ry)**2));
        const [nx,ny]=profile.nose;
        z+=cos*cos*(.080*g(nx,ny,.058,.058)+.030*g(nx,ny+.07,.046,.11)+.025*g(nx-.15,ny-.015,.092,.08)+.025*g(nx+.15,ny-.015,.092,.08));
      }
      points.push(x,y,z);uv.push(u,1-t);
      if(j<M&&k<N){const p=j*(N+1)+k;indices.push(p,p+N+1,p+1,p+1,p+N+1,p+N+2);}
    }
  }
  // Close both ends so the art remains a solid mesh when the camera tilts.
  for(const row of [0,M]) {
    const center=points.length/3;points.push(profile.rows[row][0],row===0?profile.height+.008:-.008,0);uv.push(.5,row===0?1:0);
    for(let k=0;k<N;k++){const p=row*(N+1)+k;if(row===0)indices.push(center,p,p+1);else indices.push(center,p+1,p);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;group.add(mesh);
  const extras:{obj:THREE.Object3D;baseRotZ:number;baseRotX:number;side:number}[]=[];
  const resources:{dispose:()=>void}[]=[geo,material];
  if(id==='girl_1'){
    // The tied ends are separate animated locks, not part of the face texture.
    const hair=new THREE.MeshStandardMaterial({color:config.hairColor,roughness:.52}), bow=new THREE.MeshStandardMaterial({color:'#bd593f',roughness:.7});
    const locks=new THREE.LatheGeometry([[.018,0],[.05,-.055],[.10,-.16],[.095,-.29],[.062,-.35],[.012,-.4]].map(p=>new THREE.Vector2(p[0],p[1])),16);
    const loop=new THREE.SphereGeometry(.046,10,8);resources.push(hair,bow,locks,loop);
    for(const s of [-1,1]){const pivot=new THREE.Group();pivot.position.set(s*.326,.135,-.035);pivot.rotation.z=s*.30;pivot.rotation.x=.08;const tail=new THREE.Mesh(locks,hair);tail.castShadow=true;pivot.add(tail);for(const offset of [-1,1]){const l=new THREE.Mesh(loop,bow);l.scale.set(1.25,.6,.65);l.position.set(offset*.037,0,.035);l.rotation.z=offset*.3;pivot.add(l);}group.add(pivot);extras.push({obj:pivot,baseRotZ:s*.30,baseRotX:.08,side:s});}
  }
  return { group, extras, setBlink(v:number){blink.value=THREE.MathUtils.clamp(v,0,1);}, dispose(){resources.forEach(r=>r.dispose());atlas.release();} };
}
