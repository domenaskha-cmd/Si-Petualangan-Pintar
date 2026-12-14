import * as THREE from "three";
import type { LevelInfo } from "@/types/game";
import { PORTAL_POSITION } from "@/data/levels";
import {
  createAsphaltTexture,
  createFacadeTexture,
  createGrassTexture,
  createPlazaMosaicTexture,
  createRoofTileTexture,
  createSandTexture,
  createSidewalkTileTexture,
  createSkyDomeTexture,
  createWaterTexture,
  createWoodTexture,
} from "./textures";

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface MovingVehicle {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  progress: number; // 0..1 along rounded square path
  speed: number;
}

interface TrafficLightRef {
  redMat: THREE.MeshStandardMaterial;
  yellowMat: THREE.MeshStandardMaterial;
  greenMat: THREE.MeshStandardMaterial;
  phaseOffset: number;
}

interface BirdEntity {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  angle: number;
  radius: number;
  height: number;
  speed: number;
  flapSpeed: number;
}

interface ButterflyEntity {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  phase: number;
}

export interface BuiltCity {
  group: THREE.Group;
  colliders: ColliderBox[];
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

function makeSignTexture(
  text: string,
  bgHex: string,
  textHex = "#FFFFFF",
  borderHex = "#FACC15",
  fontSize = 56
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 140);
    grad.addColorStop(0, bgHex);
    grad.addColorStop(1, "rgba(15,23,42,0.22)");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;

    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14);

    // Subtle glossy shine on top
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(16, 16, canvas.width - 32, 42);

    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, canvas.width / 2 + 3, canvas.height / 2 + 5);

    ctx.fillStyle = textHex;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClockDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, "#FFFFFF");
    grad.addColorStop(0.85, "#FEF3C7");
    grad.addColorStop(1, "#FDE68A");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 14;
    ctx.strokeStyle = "#1E293B";
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.strokeStyle = "#D97706";
    ctx.beginPath();
    ctx.arc(128, 128, 108, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const major = i % 3 === 0;
      ctx.strokeStyle = "#0F172A";
      ctx.lineWidth = major ? 9 : 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(
        128 + Math.cos(a) * (major ? 78 : 88),
        128 + Math.sin(a) * (major ? 78 : 88)
      );
      ctx.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAwningTexture(c1: string, c2: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const stripes = 10;
    const sw = 256 / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      ctx.fillRect(i * sw, 0, sw, 128);
    }
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0, 108, 256, 20);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePitchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#22C55E" : "#16A34A";
      ctx.fillRect(0, i * 102.4, 512, 102.4);
    }
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 10;
    ctx.strokeRect(28, 28, 456, 968);
    ctx.beginPath();
    ctx.moveTo(28, 512);
    ctx.lineTo(484, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 512, 82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(256, 512, 10, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes
    ctx.strokeRect(126, 28, 260, 140);
    ctx.strokeRect(184, 28, 144, 54);
    ctx.strokeRect(126, 856, 260, 140);
    ctx.strokeRect(184, 942, 144, 54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makePortalVortexTexture(accentHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const cx = 128;
    const cy = 128;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 126);
    grad.addColorStop(0, "rgba(255,255,255,0.95)");
    grad.addColorStop(0.32, "rgba(254,240,138,0.8)");
    grad.addColorStop(0.68, accentHex);
    grad.addColorStop(1, "rgba(124,58,237,0.15)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    // Soft spiral swirl arcs
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 6;
    for (let s = 0; s < 6; s++) {
      const start = (s / 6) * Math.PI * 2;
      ctx.beginPath();
      for (let t = 0; t < 24; t++) {
        const r = t * 4.8;
        const a = start + t * 0.14;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarPrismGeo(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.25,
    bevelSize: outerR * 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

// Smoothly samples a rounded square loop so cars glide naturally around corners!
function sampleRoundedSquare(
  pRaw: number,
  halfSize: number,
  cornerR: number
): { x: number; z: number; rotY: number } {
  const p = ((pRaw % 1) + 1) % 1;
  const straight = 2 * (halfSize - cornerR);
  const arcLen = 0.5 * Math.PI * cornerR;
  const total = 4 * (straight + arcLen);
  let d = p * total;

  const seg = straight + arcLen;
  const side = Math.floor(d / seg);
  d -= side * seg;

  const r = halfSize - cornerR;
  let x = 0;
  let z = 0;
  let dx = 0;
  let dz = 0;

  if (side === 0) {
    // North edge heading East (+X) -> NE corner
    if (d < straight) {
      x = -r + d;
      z = -halfSize;
      dx = 1;
      dz = 0;
    } else {
      const a = -Math.PI / 2 + ((d - straight) / arcLen) * (Math.PI / 2);
      x = r + Math.cos(a) * cornerR;
      z = -r + Math.sin(a) * cornerR;
      dx = -Math.sin(a);
      dz = Math.cos(a);
    }
  } else if (side === 1) {
    // East edge heading South (+Z) -> SE corner
    if (d < straight) {
      x = halfSize;
      z = -r + d;
      dx = 0;
      dz = 1;
    } else {
      const a = ((d - straight) / arcLen) * (Math.PI / 2);
      x = r + Math.cos(a) * cornerR;
      z = r + Math.sin(a) * cornerR;
      dx = -Math.sin(a);
      dz = Math.cos(a);
    }
  } else if (side === 2) {
    // South edge heading West (-X) -> SW corner
    if (d < straight) {
      x = r - d;
      z = halfSize;
      dx = -1;
      dz = 0;
    } else {
      const a = Math.PI / 2 + ((d - straight) / arcLen) * (Math.PI / 2);
      x = -r + Math.cos(a) * cornerR;
      z = r + Math.sin(a) * cornerR;
      dx = -Math.sin(a);
      dz = Math.cos(a);
    }
  } else {
    // West edge heading North (-Z) -> NW corner
    if (d < straight) {
      x = -halfSize;
      z = r - d;
      dx = 0;
      dz = -1;
    } else {
      const a = Math.PI + ((d - straight) / arcLen) * (Math.PI / 2);
      x = -r + Math.cos(a) * cornerR;
      z = -r + Math.sin(a) * cornerR;
      dx = -Math.sin(a);
      dz = Math.cos(a);
    }
  }

  return { x, z, rotY: Math.atan2(dx, dz) };
}

export function buildCityWorld(levelInfo: LevelInfo): BuiltCity {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const mat = (
    hex: string,
    roughness = 0.72,
    metalness = 0.05,
    map?: THREE.Texture
  ) =>
    track(
      new THREE.MeshStandardMaterial({
        color: map ? new THREE.Color("#FFFFFF") : new THREE.Color(hex),
        map,
        roughness,
        metalness,
      })
    );

  const addCollider = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    pad = 0.42
  ) => {
    colliders.push({
      minX: cx - w / 2 - pad,
      maxX: cx + w / 2 + pad,
      minZ: cz - d / 2 - pad,
      maxZ: cz + d / 2 + pad,
    });
  };

  // Shared rich animated handles
  const clouds: { mesh: THREE.Group; speed: number; range: number }[] = [];
  const fountainDrops: {
    mesh: THREE.Mesh;
    phase: number;
    angle: number;
    radius: number;
  }[] = [];
  const floaters: {
    obj: THREE.Object3D;
    baseY: number;
    phase: number;
    amp: number;
  }[] = [];
  const spinners: {
    obj: THREE.Object3D;
    speed: number;
    axis: "x" | "y" | "z";
  }[] = [];
  const swayTrees: { obj: THREE.Object3D; phase: number; amp: number }[] = [];
  const vehicles: MovingVehicle[] = [];
  const trafficLights: TrafficLightRef[] = [];
  const clockMinuteHands: THREE.Object3D[] = [];
  const clockHourHands: THREE.Object3D[] = [];
  const birds: BirdEntity[] = [];
  const butterflies: ButterflyEntity[] = [];
  let flagMesh: THREE.Mesh | null = null;
  let portalRing: THREE.Mesh | null = null;
  let portalVortex: THREE.Mesh | null = null;
  let portalOuterOrbit: THREE.Mesh | null = null;
  let swingSeatA: THREE.Group | null = null;
  let swingSeatB: THREE.Group | null = null;
  let seesawBeam: THREE.Group | null = null;
  let soccerBall: THREE.Mesh | null = null;
  let sailboat: THREE.Group | null = null;
  let lighthouseBeam: THREE.Mesh | null = null;

  // Shared reusable procedural textures
  const grassTex = track(
    createGrassTexture(levelInfo.grassHex, levelInfo.grassAltHex, 26, 26)
  );
  const waterTex = track(createWaterTexture("#0284C7", "#38BDF8", 22, 22));
  const poolWaterTex = track(createWaterTexture("#0EA5E9", "#7DD3FC", 2, 2));
  const sandTex = track(createSandTexture(20, 20));
  const sidewalkTex = track(createSidewalkTileTexture("#E2E8F0", "#CBD5E1", 22, 2));
  const pathTex = track(createSidewalkTileTexture(levelInfo.plazaHex, "#D6C5A1", 2, 24));
  const pathTexEW = track(createSidewalkTileTexture(levelInfo.plazaHex, "#D6C5A1", 24, 2));
  const woodTex = track(createWoodTexture("#B45309", "#78350F", 2, 1));
  const barkTex = track(createWoodTexture("#78350F", "#451A03", 1, 2));
  const redRoofTex = track(createRoofTileTexture("#DC2626", "#991B1B", 8, 4));
  const asphaltTexH = track(createAsphaltTexture(1, 14));
  asphaltTexH.rotation = Math.PI / 2;
  const asphaltTexV = track(createAsphaltTexture(1, 14));

  const whiteStoneMat = mat("#F8FAFC", 0.62, 0.04);
  const creamStoneMat = mat("#FEF3C7", 0.68, 0.03);
  const curbMat = mat("#CBD5E1", 0.72, 0.04);
  const darkMetalMat = mat("#1E293B", 0.38, 0.65);
  const silverMetalMat = mat("#CBD5E1", 0.25, 0.75);
  const goldMat = mat("#FACC15", 0.22, 0.68);
  const woodMat = mat("#B45309", 0.76, 0.02, woodTex);
  const barkMat = mat("#78350F", 0.88, 0.01, barkTex);
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#BAE6FD",
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    })
  );

  // =========================================================================
  // 1. 3D SKY DOME, RADIANT SUN, DISTANT BAY MOUNTAINS & OCEAN
  // =========================================================================
  const skyDomeTex = track(
    createSkyDomeTexture(levelInfo.skyTopHex, levelInfo.skyHorizonHex)
  );
  const skyDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(205, 32, 20)),
    track(
      new THREE.MeshBasicMaterial({
        map: skyDomeTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    )
  );
  group.add(skyDome);

  // Glowing radiant sun + soft halo in sky
  const sunCore = new THREE.Mesh(
    track(new THREE.SphereGeometry(7, 20, 20)),
    track(new THREE.MeshBasicMaterial({ color: "#FEF9C3", fog: false }))
  );
  sunCore.position.set(78, 72, -110);
  group.add(sunCore);

  const sunHalo = new THREE.Mesh(
    track(new THREE.SphereGeometry(12.5, 18, 18)),
    track(
      new THREE.MeshBasicMaterial({
        color: "#FDE68A",
        transparent: true,
        opacity: 0.28,
        fog: false,
        depthWrite: false,
      })
    )
  );
  sunHalo.position.copy(sunCore.position);
  group.add(sunHalo);

  // Animated glistening ocean
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      map: waterTex,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
    })
  );
  const water = new THREE.Mesh(track(new THREE.PlaneGeometry(420, 420)), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.82;
  group.add(water);

  // Soft white coastal wave foam ring hugging the beach
  const foamRing = new THREE.Mesh(
    track(new THREE.BoxGeometry(164, 0.08, 164)),
    track(
      new THREE.MeshBasicMaterial({
        color: "#E0F2FE",
        transparent: true,
        opacity: 0.55,
      })
    )
  );
  foamRing.position.y = -0.76;
  group.add(foamRing);

  // Warm sandy beach & concrete harbor sea wall
  const sand = new THREE.Mesh(
    track(new THREE.BoxGeometry(156, 0.58, 156)),
    mat("#FDE68A", 0.9, 0.0, sandTex)
  );
  sand.position.y = -0.52;
  sand.receiveShadow = true;
  group.add(sand);

  const seaWall = new THREE.Mesh(
    track(new THREE.BoxGeometry(142, 0.55, 142)),
    curbMat
  );
  seaWall.position.y = -0.32;
  seaWall.receiveShadow = true;
  group.add(seaWall);

  // Main lush striped park grass island
  const grass = new THREE.Mesh(
    track(new THREE.BoxGeometry(138, 0.36, 138)),
    mat(levelInfo.grassHex, 0.92, 0.0, grassTex)
  );
  grass.position.y = -0.18;
  grass.receiveShadow = true;
  group.add(grass);

  // Scenic distant layered mountain range encircling the ocean bay!
  const mtnNearMat = mat(levelInfo.grassAltHex, 0.9);
  const mtnFarMat = mat("#6495B8", 0.95);
  const mtnSnowMat = mat("#F8FAFC", 0.8);
  const mtnGeo = track(new THREE.ConeGeometry(24, 28, 7));

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.15;
    const dist = 128 + (i % 3) * 16;
    const scaleH = 0.8 + (i % 4) * 0.42;
    const scaleW = 1.0 + (i % 3) * 0.38;
    const m = new THREE.Mesh(mtnGeo, i % 2 === 0 ? mtnFarMat : mtnNearMat);
    m.position.set(Math.cos(a) * dist, 10 * scaleH - 2, Math.sin(a) * dist);
    m.scale.set(scaleW, scaleH, scaleW);
    m.rotation.y = i * 0.7;
    group.add(m);

    if (scaleH > 1.45) {
      const cap = new THREE.Mesh(
        track(new THREE.ConeGeometry(7.2, 8.2, 7)),
        mtnSnowMat
      );
      cap.position.set(
        Math.cos(a) * dist,
        10 * scaleH + 10.5 * scaleH - 2,
        Math.sin(a) * dist
      );
      cap.scale.set(scaleW * 0.96, scaleH * 0.95, scaleW * 0.96);
      cap.rotation.y = i * 0.7;
      group.add(cap);
    }
  }

  // Rolling soft corner hills framing the city perimeter
  const cornerHillGeo = track(new THREE.SphereGeometry(14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
  const cornerHillSpots: [number, number, number][] = [
    [-66, -66, 1.0],
    [66, -66, 1.1],
    [-66, 66, 1.05],
    [66, 66, 1.0],
  ];
  for (const [hx, hz, hs] of cornerHillSpots) {
    const h = new THREE.Mesh(cornerHillGeo, mtnNearMat);
    h.position.set(hx, -0.2, hz);
    h.scale.set(hs * 1.1, hs * 0.58, hs * 1.1);
    group.add(h);
  }

  // Cute distant coastal Red-and-White Lighthouse on a rocky islet!
  const lhGroup = new THREE.Group();
  lhGroup.position.set(88, -0.4, -76);
  const lhRock = new THREE.Mesh(
    track(new THREE.DodecahedronGeometry(9, 1)),
    mat("#64748B", 0.92)
  );
  lhRock.scale.set(1.2, 0.45, 1.1);
  lhGroup.add(lhRock);
  for (let s = 0; s < 5; s++) {
    const seg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.4 - s * 0.26, 2.66 - s * 0.26, 3.6, 14)),
      mat(s % 2 === 0 ? "#FFFFFF" : "#EF4444", 0.55)
    );
    seg.position.y = 3.2 + s * 3.6;
    lhGroup.add(seg);
  }
  const lhLantern = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 12)),
    track(
      new THREE.MeshBasicMaterial({ color: "#FEF08A" })
    )
  );
  lhLantern.position.y = 20.6;
  lhGroup.add(lhLantern);
  const lhCap = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.9, 2.4, 12)),
    mat("#DC2626", 0.5)
  );
  lhCap.position.y = 22.9;
  lhGroup.add(lhCap);
  lighthouseBeam = new THREE.Mesh(
    track(new THREE.ConeGeometry(4.5, 22, 12, 1, true)),
    track(
      new THREE.MeshBasicMaterial({
        color: "#FEF08A",
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  lighthouseBeam.rotation.z = Math.PI / 2;
  lighthouseBeam.position.set(0, 20.6, 0);
  lighthouseBeam.geometry.translate(0, -11, 0);
  lhGroup.add(lighthouseBeam);
  group.add(lhGroup);

  // Cute animated Sailboat cruising peacefully around the bay!
  sailboat = new THREE.Group();
  const hull = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 1.2, 6.2)),
    mat("#EF4444", 0.45)
  );
  hull.position.y = 0.2;
  const hullTrim = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.0, 0.35, 6.5)),
    whiteStoneMat
  );
  hullTrim.position.y = 0.85;
  const mast = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.1, 0.12, 6.8, 8)),
    woodMat
  );
  mast.position.y = 4.2;
  const sail = new THREE.Mesh(
    track(new THREE.ConeGeometry(2.6, 5.2, 3)),
    whiteStoneMat
  );
  sail.scale.set(0.12, 1, 1.15);
  sail.position.set(0, 4.4, -0.4);
  const boatFlag = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.08, 0.45, 1.1)),
    mat("#FACC15", 0.4)
  );
  boatFlag.position.set(0, 7.5, -0.5);
  sailboat.add(hull, hullTrim, mast, sail, boatFlag);
  group.add(sailboat);

  // Handsome white stone-post park railing around playable island (±58.5)
  const addFenceLine = (isHoriz: boolean, fixedCoord: number) => {
    const rail = new THREE.Mesh(
      track(
        new THREE.BoxGeometry(
          isHoriz ? 117 : 0.26,
          0.18,
          isHoriz ? 0.26 : 117
        )
      ),
      whiteStoneMat
    );
    rail.position.set(isHoriz ? 0 : fixedCoord, 0.82, isHoriz ? fixedCoord : 0);
    const railLow = rail.clone();
    railLow.position.y = 0.42;
    group.add(rail, railLow);

    const postGeo = track(new THREE.BoxGeometry(0.42, 1.05, 0.42));
    for (let t = -58; t <= 58; t += 8.28) {
      const p = new THREE.Mesh(postGeo, curbMat);
      p.position.set(isHoriz ? t : fixedCoord, 0.52, isHoriz ? fixedCoord : t);
      group.add(p);
    }
  };
  addFenceLine(true, -58.8);
  addFenceLine(true, 58.8);
  addFenceLine(false, -58.8);
  addFenceLine(false, 58.8);

  // =========================================================================
  // 2. REALISTIC ASPHALT RING ROAD, TILED SIDEWALKS, CURBS & TRAFFIC LIGHTS
  // =========================================================================
  const R = 33;
  const RW = 7.6;
  const SW = 11.2;

  const roadMatH = mat("#334155", 0.88, 0.03, asphaltTexH);
  const roadMatV = mat("#334155", 0.88, 0.03, asphaltTexV);
  const swMat = mat("#E2E8F0", 0.82, 0.02, sidewalkTex);
  const dashMat = mat("#FACC15", 0.55); // Warm realistic yellow dashed road divider!
  const whitePaintMat = mat("#F8FAFC", 0.65);

  const addRoadSeg = (
    x: number,
    z: number,
    w: number,
    d: number,
    isHoriz: boolean
  ) => {
    // Raised tiled sidewalk deck
    const sw = new THREE.Mesh(
      track(
        new THREE.BoxGeometry(
          w + (isHoriz ? 3.8 : SW - RW),
          0.11,
          d + (isHoriz ? SW - RW : 3.8)
        )
      ),
      swMat
    );
    sw.position.set(x, 0.02, z);
    sw.receiveShadow = true;
    group.add(sw);

    // Asphalt road bed slightly inset below curb
    const rd = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, 0.1, d)),
      isHoriz ? roadMatH : roadMatV
    );
    rd.position.set(x, 0.035, z);
    rd.receiveShadow = true;
    group.add(rd);

    // Crisp yellow dashed lane divider
    const len = isHoriz ? w - 6 : d - 6;
    const count = Math.floor(len / 4.8);
    const dashGeo = track(
      new THREE.BoxGeometry(isHoriz ? 2.3 : 0.24, 0.02, isHoriz ? 0.24 : 2.3)
    );
    for (let i = 0; i < count; i++) {
      const offset = -len / 2 + 2.4 + i * 4.8;
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.position.set(
        isHoriz ? x + offset : x,
        0.09,
        isHoriz ? z : z + offset
      );
      group.add(dash);
    }
  };

  addRoadSeg(0, -R, R * 2 + RW, RW, true);
  addRoadSeg(0, R, R * 2 + RW, RW, true);
  addRoadSeg(-R, 0, RW, R * 2 - RW, false);
  addRoadSeg(R, 0, RW, R * 2 - RW, false);

  // Corner intersection asphalt patches (clean dark matte without stretched stripes)
  const cornerMat = mat("#334155", 0.9);
  const cornerGeo = track(new THREE.BoxGeometry(RW + 0.1, 0.105, RW + 0.1));
  for (const [cx, cz] of [
    [-R, -R],
    [R, -R],
    [-R, R],
    [R, R],
  ]) {
    const c = new THREE.Mesh(cornerGeo, cornerMat);
    c.position.set(cx, 0.036, cz);
    c.receiveShadow = true;
    group.add(c);
  }

  // Warm stone-tiled pedestrian boulevards connecting all landmarks
  const pathNS = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 0.09, 85)),
    mat(levelInfo.plazaHex, 0.8, 0.02, pathTex)
  );
  pathNS.position.set(0, 0.02, 2);
  pathNS.receiveShadow = true;

  const pathEW = new THREE.Mesh(
    track(new THREE.BoxGeometry(85, 0.09, 5.4)),
    mat(levelInfo.plazaHex, 0.8, 0.02, pathTexEW)
  );
  pathEW.position.set(0, 0.02, 0);
  pathEW.receiveShadow = true;
  group.add(pathNS, pathEW);

  // Crisp Zebra crosswalks + stop bars
  const zebraGeo = track(new THREE.BoxGeometry(0.68, 0.028, 6.0));
  const addZebra = (x: number, z: number, rotate90: boolean) => {
    const zg = new THREE.Group();
    zg.position.set(x, 0.092, z);
    if (rotate90) zg.rotation.y = Math.PI / 2;
    for (let i = -2; i <= 2; i++) {
      const s = new THREE.Mesh(zebraGeo, whitePaintMat);
      s.position.x = i * 1.18;
      zg.add(s);
    }
    group.add(zg);
  };
  addZebra(0, -R, false);
  addZebra(0, R, false);
  addZebra(-R, 0, true);
  addZebra(R, 0, true);

  // Realistic animated 3D Traffic Lights at the 4 main crosswalks!
  const addTrafficLight = (
    x: number,
    z: number,
    rotY: number,
    phaseOffset: number
  ) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0, z);
    tg.rotation.y = rotY;

    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.14, 4.9, 10)),
      darkMetalMat
    );
    pole.position.y = 2.45;
    pole.castShadow = true;
    tg.add(pole);

    const arm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.09, 1.4, 8)),
      darkMetalMat
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.set(0.65, 4.6, 0);
    tg.add(arm);

    const housing = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 1.45, 0.42)),
      darkMetalMat
    );
    housing.position.set(1.1, 4.5, 0);
    housing.castShadow = true;
    tg.add(housing);

    const rMat = track(
      new THREE.MeshStandardMaterial({
        color: "#450A0A",
        emissive: "#EF4444",
        emissiveIntensity: 0.1,
      })
    );
    const yMat = track(
      new THREE.MeshStandardMaterial({
        color: "#451A03",
        emissive: "#FACC15",
        emissiveIntensity: 0.1,
      })
    );
    const gMat = track(
      new THREE.MeshStandardMaterial({
        color: "#052E16",
        emissive: "#22C55E",
        emissiveIntensity: 1.4,
      })
    );

    const bulbGeo = track(new THREE.SphereGeometry(0.14, 10, 10));
    const bR = new THREE.Mesh(bulbGeo, rMat);
    bR.position.set(1.1, 4.92, 0.18);
    const bY = new THREE.Mesh(bulbGeo, yMat);
    bY.position.set(1.1, 4.5, 0.18);
    const bG = new THREE.Mesh(bulbGeo, gMat);
    bG.position.set(1.1, 4.08, 0.18);
    tg.add(bR, bY, bG);

    group.add(tg);
    trafficLights.push({ redMat: rMat, yellowMat: yMat, greenMat: gMat, phaseOffset });
  };
  addTrafficLight(-4.6, -28.2, 0, 0);
  addTrafficLight(4.6, 28.2, Math.PI, 0);
  addTrafficLight(-28.2, 4.6, Math.PI / 2, 0.5);
  addTrafficLight(28.2, -4.6, -Math.PI / 2, 0.5);

  // Cute Glass Bus Stop Shelters (Halte Bus Sekolah)
  const addBusStop = (x: number, z: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0.07, z);
    bg.rotation.y = rotY;

    const roof = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.2, 0.18, 1.75)),
      mat("#0284C7", 0.35, 0.2)
    );
    roof.position.y = 2.75;
    roof.castShadow = true;
    bg.add(roof);

    const backGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.8, 2.35, 0.08)),
      glassMat
    );
    backGlass.position.set(0, 1.45, -0.7);
    bg.add(backGlass);

    for (const px of [-1.85, 0, 1.85]) {
      const post = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8)),
        silverMetalMat
      );
      post.position.set(px, 1.35, -0.7);
      bg.add(post);
    }

    const seat = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.0, 0.14, 0.52)),
      woodMat
    );
    seat.position.set(0, 0.55, -0.28);
    bg.add(seat);

    const signPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 8)),
      darkMetalMat
    );
    signPole.position.set(2.35, 1.45, 0.2);
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.65, 0.65, 0.08)),
      mat("#FACC15", 0.3)
    );
    signBoard.position.set(2.35, 2.65, 0.2);
    bg.add(signPole, signBoard);

    group.add(bg);
  };
  addBusStop(-16, 27.6, 0);
  addBusStop(16, -27.6, Math.PI);

  // Urban street details: Fire hydrants & 3-color Recycling Bins
  const addTrashSet = (x: number, z: number, rotY: number) => {
    const tg = new THREE.Group();
    tg.position.set(x, 0.06, z);
    tg.rotation.y = rotY;
    const cols = ["#22C55E", "#FACC15", "#0EA5E9"];
    cols.forEach((c, idx) => {
      const bin = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.2, 0.72, 10)),
        mat(c, 0.45)
      );
      bin.position.set((idx - 1) * 0.56, 0.36, 0);
      bin.castShadow = true;
      const lid = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.24, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        mat(c, 0.38)
      );
      lid.position.set((idx - 1) * 0.56, 0.72, 0);
      tg.add(bin, lid);
    });
    group.add(tg);
  };
  addTrashSet(-9.5, -10.2, 0);
  addTrashSet(9.5, 10.2, Math.PI);
  addTrashSet(-16.5, 8.5, Math.PI / 2);

  const addHydrant = (x: number, z: number) => {
    const hg = new THREE.Group();
    hg.position.set(x, 0.08, z);
    const redM = mat("#DC2626", 0.35, 0.25);
    const body = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 10)),
      redM
    );
    body.position.y = 0.36;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 10, 8)), redM);
    dome.position.y = 0.72;
    const nozzle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.08, 0.5, 8)),
      silverMetalMat
    );
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.52;
    hg.add(body, dome, nozzle);
    group.add(hg);
  };
  addHydrant(-27.8, -16);
  addHydrant(27.8, 18);
  addHydrant(-18, -27.8);
  addHydrant(18, 27.8);

  // =========================================================================
  // 3. GRAND CENTRAL PLAZA MOSAIC, SCULPTED FOUNTAIN & BLOOMING FLOWER BEDS
  // =========================================================================
  const mosaicTex = track(createPlazaMosaicTexture(levelInfo.plazaHex));
  const plazaDisc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(11.4, 11.8, 0.16, 40)),
    [
      curbMat,
      mat("#FFFFFF", 0.72, 0.04, mosaicTex),
      curbMat,
    ]
  );
  plazaDisc.position.set(0, 0.03, 0);
  plazaDisc.receiveShadow = true;
  group.add(plazaDisc);

  // Sculpted LatheGeometry multi-tier stone fountain!
  const basinProfile = [
    new THREE.Vector2(3.45, 0.0),
    new THREE.Vector2(3.6, 0.2),
    new THREE.Vector2(3.35, 0.45),
    new THREE.Vector2(3.55, 0.78),
    new THREE.Vector2(3.45, 0.88),
    new THREE.Vector2(3.05, 0.88),
    new THREE.Vector2(2.95, 0.2),
  ];
  const fountainBasin = new THREE.Mesh(
    track(new THREE.LatheGeometry(basinProfile, 32)),
    whiteStoneMat
  );
  fountainBasin.position.y = 0.08;
  fountainBasin.castShadow = true;
  fountainBasin.receiveShadow = true;
  group.add(fountainBasin);

  const poolWater = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.05, 3.05, 0.14, 28)),
    track(
      new THREE.MeshPhysicalMaterial({
        map: poolWaterTex,
        roughness: 0.1,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.9,
      })
    )
  );
  poolWater.position.y = 0.68;
  group.add(poolWater);

  const tierProfile = [
    new THREE.Vector2(0.85, 0.2),
    new THREE.Vector2(0.55, 0.8),
    new THREE.Vector2(0.45, 1.55),
    new THREE.Vector2(1.65, 1.95),
    new THREE.Vector2(1.75, 2.2),
    new THREE.Vector2(1.48, 2.2),
    new THREE.Vector2(0.4, 2.02),
    new THREE.Vector2(0.32, 2.85),
    new THREE.Vector2(0.95, 3.12),
    new THREE.Vector2(1.02, 3.28),
    new THREE.Vector2(0.24, 3.18),
    new THREE.Vector2(0.18, 3.65),
  ];
  const fountainPedestal = new THREE.Mesh(
    track(new THREE.LatheGeometry(tierProfile, 24)),
    whiteStoneMat
  );
  fountainPedestal.castShadow = true;
  group.add(fountainPedestal);

  const fountainStar = new THREE.Mesh(
    track(createStarPrismGeo(0.62, 0.28, 0.18)),
    goldMat
  );
  fountainStar.position.y = 4.25;
  fountainStar.castShadow = true;
  group.add(fountainStar);
  spinners.push({ obj: fountainStar, speed: 1.5, axis: "y" });

  // 18 sparkling translucent water arc droplets
  const dropGeo = track(new THREE.SphereGeometry(0.12, 8, 8));
  const dropMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#E0F2FE",
      roughness: 0.05,
      transparent: true,
      opacity: 0.85,
      clearcoat: 1,
    })
  );
  for (let i = 0; i < 18; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    group.add(drop);
    fountainDrops.push({
      mesh: drop,
      phase: (i / 18) * 1.0,
      angle: (i / 18) * Math.PI * 2,
      radius: i % 2 === 0 ? 2.15 : 1.35,
    });
  }
  addCollider(0, 0, 6.9, 6.9, 0.25);

  // Lush blooming flower beds around plaza perimeter + animated butterflies!
  const addFlowerBed = (x: number, z: number, r = 1.65) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0.08, z);

    const rim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(r, r + 0.14, 0.34, 14)),
      curbMat
    );
    rim.position.y = 0.17;
    rim.castShadow = true;
    fg.add(rim);

    const soil = new THREE.Mesh(
      track(new THREE.CylinderGeometry(r - 0.12, r - 0.12, 0.36, 14)),
      mat("#5C3A21", 0.95)
    );
    soil.position.y = 0.18;
    fg.add(soil);

    const bushMat = mat("#16A34A", 0.78);
    const petalCols = ["#F43F5E", "#FACC15", "#EC4899", "#A855F7", "#FB923C", "#FFFFFF"];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const dist = i === 0 ? 0 : r * 0.52;
      const fx = Math.cos(a) * dist;
      const fz = Math.sin(a) * dist;
      const bush = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.36, 8, 8)),
        bushMat
      );
      bush.scale.set(1.1, 0.65, 1.1);
      bush.position.set(fx, 0.44, fz);
      fg.add(bush);

      const bloom = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.16, 7, 7)),
        mat(petalCols[i % petalCols.length], 0.45)
      );
      bloom.position.set(fx, 0.68, fz);
      fg.add(bloom);
    }

    group.add(fg);

    // Add a cute fluttering butterfly circling above!
    const bf = new THREE.Group();
    const wCol = petalCols[Math.abs(Math.round(x + z)) % petalCols.length];
    const wGeo = track(new THREE.CircleGeometry(0.14, 6));
    wGeo.translate(0.11, 0, 0);
    const wMat = track(
      new THREE.MeshBasicMaterial({ color: wCol, side: THREE.DoubleSide })
    );
    const wingL = new THREE.Mesh(wGeo, wMat);
    const wingR = new THREE.Mesh(wGeo, wMat);
    wingR.scale.x = -1;
    bf.add(wingL, wingR);
    bf.position.set(x, 1.4, z);
    group.add(bf);
    butterflies.push({
      group: bf,
      wingL,
      wingR,
      centerX: x,
      centerZ: z,
      radius: 1.5,
      phase: x * 0.4 + z * 0.3,
    });
  };
  addFlowerBed(-8.8, -8.8, 1.5);
  addFlowerBed(8.8, -8.8, 1.5);
  addFlowerBed(-8.8, 8.8, 1.5);
  addFlowerBed(8.8, 8.8, 1.5);

  // Classic wrought-iron & wood park benches
  const addBench = (x: number, z: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.position.set(x, 0.08, z);
    bg.rotation.y = rotY;
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.3, 0.08, 0.19)),
        woodMat
      );
      slat.position.set(0, 0.46, -0.2 + s * 0.21);
      slat.castShadow = true;
      bg.add(slat);
    }
    for (let b = 0; b < 2; b++) {
      const back = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.3, 0.18, 0.08)),
        woodMat
      );
      back.position.set(0, 0.72 + b * 0.22, -0.32);
      back.rotation.x = -0.14;
      back.castShadow = true;
      bg.add(back);
    }
    for (const lx of [-0.92, 0.92]) {
      const leg = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.12, 0.5, 0.62)),
        darkMetalMat
      );
      leg.position.set(lx, 0.25, 0);
      const arm = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.1, 0.24, 0.62)),
        darkMetalMat
      );
      arm.position.set(lx, 0.56, -0.02);
      bg.add(leg, arm);
    }
    group.add(bg);
  };
  addBench(-6.4, -6.4, Math.PI * 0.25);
  addBench(6.4, -6.4, -Math.PI * 0.25);
  addBench(-6.4, 6.4, Math.PI * 0.75);
  addBench(6.4, 6.4, -Math.PI * 0.75);

  // =========================================================================
  // 4. GRAND TWO-WING SEKOLAH SD PINTAR (Terracotta Tiled Roof + Pillars!)
  // =========================================================================
  const schoolGroup = new THREE.Group();
  schoolGroup.position.set(0, 0, -22.2);
  group.add(schoolGroup);

  const schoolWallTex = track(
    createFacadeTexture({
      wallHex: "#FFFBEB",
      trimHex: "#FFFFFF",
      windowHex: "#7DD3FC",
      accentHex: "#F59E0B",
      cols: 4,
      rows: 2,
      withPlinth: true,
      withCurtains: true,
      withFlowerBoxes: true,
    })
  );
  const schoolWallMat = mat("#FFFBEB", 0.68, 0.03, schoolWallTex);
  const schoolRoofMat = mat("#DC2626", 0.62, 0.05, redRoofTex);

  // Main central 2-story hall
  const schoolMain = new THREE.Mesh(
    track(new THREE.BoxGeometry(16.6, 6.6, 7.6)),
    schoolWallMat
  );
  schoolMain.position.y = 3.3;
  schoolMain.castShadow = true;
  schoolMain.receiveShadow = true;
  schoolGroup.add(schoolMain);

  // Decorative white cornice molding under roof
  const cornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(17.4, 0.42, 8.3)),
    whiteStoneMat
  );
  cornice.position.y = 6.65;
  schoolGroup.add(cornice);

  // Realistic Indonesian pitched terracotta tiled roof (genteng limasan!)
  const roofMain = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.15, 11.4, 3.6, 4)),
    schoolRoofMat
  );
  roofMain.rotation.y = Math.PI / 4;
  roofMain.scale.set(1.22, 1, 0.64);
  roofMain.position.y = 8.6;
  roofMain.castShadow = true;
  schoolGroup.add(roofMain);

  // Terracotta ridge beam + golden rooftop school bell cupola!
  const ridge = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.5, 0.35, 0.45)),
    mat("#991B1B", 0.55)
  );
  ridge.position.y = 10.25;
  schoolGroup.add(ridge);

  const cupolaBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.1, 1.2, 1.5, 8)),
    whiteStoneMat
  );
  cupolaBase.position.y = 10.6;
  const cupolaRoof = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.45, 1.4, 8)),
    mat("#1D4ED8", 0.4, 0.2)
  );
  cupolaRoof.position.y = 12.0;
  const cupolaStar = new THREE.Mesh(
    track(createStarPrismGeo(0.55, 0.25, 0.14)),
    goldMat
  );
  cupolaStar.position.y = 13.05;
  schoolGroup.add(cupolaBase, cupolaRoof, cupolaStar);
  spinners.push({ obj: cupolaStar, speed: 1.2, axis: "y" });

  // Grand stepped front portico with 4 white colonnade columns!
  const porchSteps = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.2, 0.36, 3.2)),
    curbMat
  );
  porchSteps.position.set(0, 0.18, 4.9);
  porchSteps.receiveShadow = true;
  schoolGroup.add(porchSteps);

  const porchFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.6, 0.55, 2.5)),
    whiteStoneMat
  );
  porchFloor.position.set(0, 0.28, 4.6);
  schoolGroup.add(porchFloor);

  for (const px of [-2.8, -1.35, 1.35, 2.8]) {
    const col = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.26, 3.4, 12)),
      whiteStoneMat
    );
    col.position.set(px, 2.25, 5.45);
    col.castShadow = true;
    const cap = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.24, 0.62)),
      whiteStoneMat
    );
    cap.position.set(px, 3.9, 5.45);
    schoolGroup.add(col, cap);
  }

  const porchCanopy = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.0, 0.45, 2.8)),
    whiteStoneMat
  );
  porchCanopy.position.set(0, 4.2, 4.8);
  porchCanopy.castShadow = true;
  schoolGroup.add(porchCanopy);

  // Double wooden-and-glass main school doors
  const doorFrame = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.0, 2.65, 0.24)),
    whiteStoneMat
  );
  doorFrame.position.set(0, 1.82, 3.84);
  const doorWood = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.6, 2.4, 0.26)),
    woodMat
  );
  doorWood.position.set(0, 1.75, 3.86);
  for (const dx of [-0.62, 0.62]) {
    const pane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.82, 1.15)),
      glassMat
    );
    pane.position.set(dx, 2.15, 4.02);
    schoolGroup.add(pane);
  }
  schoolGroup.add(doorFrame, doorWood);

  // Crisp illuminated SD PINTAR & Level theme marquees
  const schoolSignTex = track(
    makeSignTexture("SD PINTAR", "#1D4ED8", "#FFFFFF", "#FACC15", 66)
  );
  const schoolSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 1.48, 0.28)),
    mat("#FFFFFF", 0.35, 0.1, schoolSignTex)
  );
  schoolSign.position.set(0, 5.05, 5.25);
  schoolGroup.add(schoolSign);

  const levelBannerTex = track(
    makeSignTexture(levelInfo.bannerText, levelInfo.accentHex, "#FFFFFF", "#FFFFFF", 42)
  );
  const levelBanner = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.4, 1.0, 0.24)),
    mat("#FFFFFF", 0.35, 0.08, levelBannerTex)
  );
  levelBanner.position.set(0, 6.28, 4.25);
  schoolGroup.add(levelBanner);

  // Manicured green entrance hedges along school front
  const hedgeMat = mat("#15803D", 0.85);
  for (const hx of [-6.2, 6.2]) {
    const hedge = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.55, 2.8, 6, 10)),
      hedgeMat
    );
    hedge.rotation.z = Math.PI / 2;
    hedge.position.set(hx, 0.55, 4.4);
    hedge.castShadow = true;
    schoolGroup.add(hedge);
  }

  // Paved tiled school ceremonial courtyard
  const yardTex = track(createSidewalkTileTexture("#F1F5F9", "#CBD5E1", 8, 4));
  const yard = new THREE.Mesh(
    track(new THREE.BoxGeometry(20.5, 0.09, 10.2)),
    mat("#F1F5F9", 0.82, 0.02, yardTex)
  );
  yard.position.set(0, 0.025, 8.5);
  yard.receiveShadow = true;
  schoolGroup.add(yard);

  // Tapered chrome flagpole + stepped pedestal + waving Merah-Putih flag
  const flagPedestal = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.65, 1.05, 0.55, 8)),
    whiteStoneMat
  );
  flagPedestal.position.set(4.5, 0.28, 7.6);
  const pole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.08, 0.14, 10.2, 12)),
    silverMetalMat
  );
  pole.position.set(4.5, 5.1, 7.6);
  pole.castShadow = true;
  const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 10, 10)), goldMat);
  finial.position.set(4.5, 10.3, 7.6);
  schoolGroup.add(flagPedestal, pole, finial);

  const flagCanvas = document.createElement("canvas");
  flagCanvas.width = 256;
  flagCanvas.height = 160;
  const fctx = flagCanvas.getContext("2d");
  if (fctx) {
    fctx.fillStyle = "#DC2626";
    fctx.fillRect(0, 0, 256, 80);
    fctx.fillStyle = "#FFFFFF";
    fctx.fillRect(0, 80, 256, 80);
  }
  const flagTex = track(new THREE.CanvasTexture(flagCanvas));
  flagTex.colorSpace = THREE.SRGBColorSpace;
  const flagGeo = track(new THREE.PlaneGeometry(2.8, 1.75, 12, 3));
  flagGeo.translate(1.4, 0, 0);
  flagMesh = new THREE.Mesh(
    flagGeo,
    track(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        side: THREE.DoubleSide,
        roughness: 0.52,
      })
    )
  );
  flagMesh.position.set(4.55, 9.0, 7.6);
  schoolGroup.add(flagMesh);

  addCollider(0, -22.2, 16.8, 8.2, 0.4);
  addCollider(0, -17.6, 6.8, 2.8, 0.3);

  // =========================================================================
  // 5. MAGNIFICENT PORTAL 6 DUNIA MONUMENT (0, -40)
  // =========================================================================
  const portalGroup = new THREE.Group();
  portalGroup.position.set(PORTAL_POSITION.x, 0, PORTAL_POSITION.z);
  group.add(portalGroup);

  const pStep1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.2, 5.6, 0.25, 28)),
    whiteStoneMat
  );
  pStep1.position.y = 0.12;
  const pStep2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(4.1, 4.4, 0.26, 28)),
    mat(levelInfo.accentHex, 0.35, 0.25)
  );
  pStep2.position.y = 0.32;
  portalGroup.add(pStep1, pStep2);

  // Twin crystal lantern pillars flanking the portal
  for (const sx of [-3.9, 3.9]) {
    const pillar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.45, 0.58, 3.8, 8)),
      whiteStoneMat
    );
    pillar.position.set(sx, 1.9, 0);
    pillar.castShadow = true;
    const crystal = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.55, 0)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#FEF08A",
          emissive: levelInfo.accentHex,
          emissiveIntensity: 0.8,
          roughness: 0.15,
        })
      )
    );
    crystal.position.set(sx, 4.45, 0);
    portalGroup.add(pillar, crystal);
    floaters.push({ obj: crystal, baseY: 4.45, phase: sx, amp: 0.22 });
    spinners.push({ obj: crystal, speed: 1.8, axis: "y" });
  }

  portalRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.25, 0.4, 16, 40)),
    track(
      new THREE.MeshStandardMaterial({
        color: "#FACC15",
        emissive: levelInfo.accentHex,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.65,
      })
    )
  );
  portalRing.position.y = 3.65;
  portalRing.castShadow = true;
  portalGroup.add(portalRing);

  portalOuterOrbit = new THREE.Mesh(
    track(new THREE.TorusGeometry(3.85, 0.09, 8, 36)),
    track(
      new THREE.MeshBasicMaterial({
        color: "#FEF08A",
        transparent: true,
        opacity: 0.72,
      })
    )
  );
  portalOuterOrbit.position.y = 3.65;
  portalGroup.add(portalOuterOrbit);

  const vortexTex = track(makePortalVortexTexture(levelInfo.accentHex));
  portalVortex = new THREE.Mesh(
    track(new THREE.CircleGeometry(2.85, 32)),
    track(
      new THREE.MeshBasicMaterial({
        map: vortexTex,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    )
  );
  portalVortex.position.y = 3.65;
  portalGroup.add(portalVortex);

  const portalSignTex = track(
    makeSignTexture("PORTAL 6 DUNIA", "#6D28D9", "#FEF08A", "#FACC15", 46)
  );
  const portalSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.8, 1.25, 0.28)),
    mat("#FFFFFF", 0.35, 0.1, portalSignTex)
  );
  portalSign.position.set(0, 7.65, 0);
  portalGroup.add(portalSign);

  // =========================================================================
  // 6. PERPUSTAKAAN CERIA (Architectural Dome Library + Giant 3D Open Book!)
  // =========================================================================
  const libGroup = new THREE.Group();
  libGroup.position.set(-25.6, 0, -7);
  group.add(libGroup);

  const libTex = track(
    createFacadeTexture({
      wallHex: "#E0F2FE",
      trimHex: "#FFFFFF",
      windowHex: "#38BDF8",
      accentHex: "#0284C7",
      cols: 3,
      rows: 2,
      withPlinth: true,
      withCurtains: false,
    })
  );
  const libBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.4, 5.6, 9.8)),
    mat("#E0F2FE", 0.64, 0.04, libTex)
  );
  libBody.position.y = 2.8;
  libBody.castShadow = true;
  libBody.receiveShadow = true;
  libGroup.add(libBody);

  const libCornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.0, 0.45, 10.4)),
    whiteStoneMat
  );
  libCornice.position.y = 5.75;
  libGroup.add(libCornice);

  // Glass-and-blue ribbed skylight dome
  const libDrum = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.45, 3.6, 0.9, 24)),
    whiteStoneMat
  );
  libDrum.position.y = 6.35;
  const libDome = new THREE.Mesh(
    track(new THREE.SphereGeometry(3.35, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: "#0284C7",
        roughness: 0.22,
        metalness: 0.25,
        clearcoat: 0.85,
      })
    )
  );
  libDome.position.y = 6.7;
  libDome.castShadow = true;
  libGroup.add(libDrum, libDome);

  // Ribbed golden meridian arches on dome
  for (let r = 0; r < 4; r++) {
    const rib = new THREE.Mesh(
      track(new THREE.TorusGeometry(3.38, 0.08, 6, 24, Math.PI)),
      goldMat
    );
    rib.position.y = 6.7;
    rib.rotation.y = (r / 4) * Math.PI;
    libGroup.add(rib);
  }

  // Front entrance pillars facing east (+X)
  for (const lz of [-2.2, 2.2]) {
    const p = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.22, 0.25, 3.2, 10)),
      whiteStoneMat
    );
    p.position.set(4.1, 1.6, lz);
    p.castShadow = true;
    libGroup.add(p);
  }
  const libCanopy = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.5, 0.35, 5.6)),
    mat("#0369A1", 0.45)
  );
  libCanopy.position.set(4.0, 3.35, 0);
  libGroup.add(libCanopy);

  // Cute giant sculpted 3D Open Book above canopy!
  const bookGroup = new THREE.Group();
  bookGroup.position.set(4.0, 4.1, 0);
  bookGroup.rotation.z = -0.25;
  const pageL = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.14, 1.15, 1.45)),
    whiteStoneMat
  );
  pageL.position.set(0, 0, -0.68);
  pageL.rotation.x = 0.28;
  const pageR = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.14, 1.15, 1.45)),
    whiteStoneMat
  );
  pageR.position.set(0, 0, 0.68);
  pageR.rotation.x = -0.28;
  const spine = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.16, 1.25, 8)),
    mat("#F59E0B", 0.4)
  );
  bookGroup.add(pageL, pageR, spine);
  libGroup.add(bookGroup);

  const libSignTex = track(
    makeSignTexture("PERPUSTAKAAN", "#0369A1", "#FFFFFF", "#38BDF8", 46)
  );
  const libSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.26, 1.2, 6.2)),
    mat("#FFFFFF", 0.35, 0.1, libSignTex)
  );
  libSign.position.set(3.82, 5.1, 0);
  libGroup.add(libSign);
  addCollider(-25.6, -7, 7.6, 9.8, 0.4);

  // =========================================================================
  // 7. TOKO KUE & ROTI (Patisserie Cafe + Umbrella Tables + Sprinkle Cupcake!)
  // =========================================================================
  const bakeryGroup = new THREE.Group();
  bakeryGroup.position.set(25.6, 0, -7);
  group.add(bakeryGroup);

  const bakTex = track(
    createFacadeTexture({
      wallHex: "#FFF1E6",
      trimHex: "#FFFFFF",
      windowHex: "#FDE68A",
      accentHex: "#F43F5E",
      cols: 2,
      rows: 2,
      withPlinth: true,
      withCurtains: true,
      withFlowerBoxes: true,
    })
  );
  const bakBody = new THREE.Mesh(
    track(new THREE.BoxGeometry(6.8, 4.9, 8.6)),
    mat("#FFF1E6", 0.66, 0.03, bakTex)
  );
  bakBody.position.y = 2.45;
  bakBody.castShadow = true;
  bakBody.receiveShadow = true;
  bakeryGroup.add(bakBody);

  const bakParapet = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.3, 0.65, 9.1)),
    mat("#FB7185", 0.55)
  );
  bakParapet.position.y = 5.1;
  bakeryGroup.add(bakParapet);

  const awningTex = track(makeAwningTexture("#F43F5E", "#FFFFFF"));
  const awning = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.3, 0.24, 8.8)),
    mat("#FFFFFF", 0.55, 0.02, awningTex)
  );
  awning.position.set(-4.15, 2.95, 0);
  awning.rotation.z = 0.32;
  awning.castShadow = true;
  bakeryGroup.add(awning);

  // Brick bakery chimney
  const chimney = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.1, 2.6, 1.1)),
    mat("#C2410C", 0.85)
  );
  chimney.position.set(2.0, 6.2, -2.5);
  bakeryGroup.add(chimney);

  // Cute giant detailed layered frosted cupcake with sprinkles & glossy cherry!
  const cupGroup = new THREE.Group();
  cupGroup.position.set(0, 5.4, 0.3);
  const cupWrap = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.75, 1.22, 1.5, 18)),
    mat("#F59E0B", 0.55)
  );
  cupWrap.position.y = 0.75;
  cupWrap.castShadow = true;
  const swirl1 = new THREE.Mesh(
    track(new THREE.TorusGeometry(1.35, 0.55, 12, 22)),
    mat("#F472B6", 0.35)
  );
  swirl1.rotation.x = Math.PI / 2;
  swirl1.position.y = 1.65;
  const swirl2 = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.85, 0.46, 12, 20)),
    mat("#F9A8D4", 0.32)
  );
  swirl2.rotation.x = Math.PI / 2;
  swirl2.position.y = 2.25;
  const cherry = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.46, 14, 12)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: "#DC2626",
        roughness: 0.12,
        clearcoat: 1.0,
      })
    )
  );
  cherry.position.y = 2.85;
  cupGroup.add(cupWrap, swirl1, swirl2, cherry);

  // Colorful rainbow sprinkles on frosting!
  const sprCols = ["#FACC15", "#38BDF8", "#4ADE80", "#FFFFFF", "#A855F7"];
  const sprGeo = track(new THREE.CapsuleGeometry(0.08, 0.22, 4, 6));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const sp = new THREE.Mesh(sprGeo, mat(sprCols[i % sprCols.length], 0.3));
    sp.position.set(Math.cos(a) * 1.65, 1.9 + (i % 2) * 0.32, Math.sin(a) * 1.65);
    sp.rotation.set(a, i, 0.8);
    cupGroup.add(sp);
  }
  bakeryGroup.add(cupGroup);
  spinners.push({ obj: cupGroup, speed: 0.35, axis: "y" });

  // Outdoor cozy cafe umbrella tables (keep z = -5 clear for NPC 5 at (20, -5)!)
  const addCafeTable = (tx: number, tz: number, col: string) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const leg = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.32, 0.82, 10)),
      whiteStoneMat
    );
    leg.position.y = 0.41;
    const top = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 16)),
      whiteStoneMat
    );
    top.position.y = 0.84;
    const uPole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 8)),
      woodMat
    );
    uPole.position.y = 1.4;
    const umb = new THREE.Mesh(
      track(new THREE.ConeGeometry(1.55, 0.65, 8)),
      mat(col, 0.5)
    );
    umb.position.y = 2.55;
    umb.castShadow = true;
    tg.add(leg, top, uPole, umb);
    bakeryGroup.add(tg);
  };
  addCafeTable(-4.9, -3.4, "#F43F5E");
  addCafeTable(-4.9, 5.2, "#FB923C");

  const bakSignTex = track(
    makeSignTexture("TOKO KUE", "#EA580C", "#FFFFFF", "#FEF08A", 62)
  );
  const bakSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.26, 1.15, 5.2)),
    mat("#FFFFFF", 0.35, 0.1, bakSignTex)
  );
  bakSign.position.set(-3.55, 4.1, 0);
  bakeryGroup.add(bakSign);
  addCollider(25.6, -7, 6.8, 8.6, 0.4);

  // =========================================================================
  // 8. PASAR BUAH NUSANTARA (Wooden Stalls + Fruit Crates + String Bulbs!)
  // =========================================================================
  const marketColors = ["#16A34A", "#F59E0B", "#EF4444"];
  const fruitPalette = ["#22C55E", "#F97316", "#EF4444", "#FACC15"];
  const bulbGlowMat = track(
    new THREE.MeshBasicMaterial({ color: "#FEF08A" })
  );

  marketColors.forEach((c, idx) => {
    const sg = new THREE.Group();
    const mz = 9.5 + idx * 4.8;
    sg.position.set(25.5, 0, mz);

    const counter = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 1.05, 3.8)),
      woodMat
    );
    counter.position.y = 0.52;
    counter.castShadow = true;
    sg.add(counter);

    const stallRoofTex = track(makeAwningTexture(c, "#FFFBEB"));
    const roof = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.6, 0.24, 4.2)),
      mat("#FFFFFF", 0.58, 0.02, stallRoofTex)
    );
    roof.position.y = 3.0;
    roof.rotation.z = 0.22;
    roof.castShadow = true;
    sg.add(roof);

    const pGeo = track(new THREE.CylinderGeometry(0.08, 0.09, 3.0, 8));
    for (const [px, pz] of [
      [-1.1, -1.6],
      [-1.1, 1.6],
      [1.1, -1.6],
      [1.1, 1.6],
    ]) {
      const post = new THREE.Mesh(pGeo, barkMat);
      post.position.set(px, 1.5, pz);
      sg.add(post);
    }

    // Slanted wooden fruit crates brimming with 3D fruit pyramids!
    const fGeo = track(new THREE.SphereGeometry(0.18, 8, 8));
    for (let cr = -1; cr <= 1; cr++) {
      const crate = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.1, 0.26, 0.95)),
        mat("#D97706", 0.85)
      );
      crate.position.set(-0.35, 1.15, cr * 1.12);
      crate.rotation.z = 0.16;
      sg.add(crate);

      const fm = mat(fruitPalette[(idx + cr + 4) % fruitPalette.length], 0.35);
      for (let fx = -1; fx <= 1; fx++) {
        for (let fz = -1; fz <= 1; fz++) {
          const fruit = new THREE.Mesh(fGeo, fm);
          fruit.position.set(
            -0.35 + fx * 0.26,
            1.35 + (fx === 0 && fz === 0 ? 0.16 : 0),
            cr * 1.12 + fz * 0.25
          );
          sg.add(fruit);
        }
      }
    }

    // Warm festive hanging bulb lights under front awning edge
    for (let b = -1.4; b <= 1.41; b += 0.7) {
      const bulb = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.09, 6, 6)),
        bulbGlowMat
      );
      bulb.position.set(-1.55, 2.52, b);
      sg.add(bulb);
    }

    group.add(sg);
    addCollider(25.5, mz, 2.8, 3.9, 0.3);
  });

  // =========================================================================
  // 9. TAMAN BERMAIN PELANGI (Animated Swings, See-Saw, Slide Tower & Gazebo!)
  // =========================================================================
  const playFloor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(8.5, 8.8, 0.1, 32)),
    mat("#FDE047", 0.85)
  );
  playFloor.position.set(-22, 0.025, 16);
  playFloor.receiveShadow = true;
  group.add(playFloor);

  const playInner = new THREE.Mesh(
    track(new THREE.CylinderGeometry(6.6, 6.6, 0.11, 28)),
    mat("#7DD3FC", 0.82)
  );
  playInner.position.set(-22, 0.03, 16);
  playInner.receiveShadow = true;
  group.add(playInner);

  // Multi-platform Slide Tower with cute pitched roof
  const slideGroup = new THREE.Group();
  slideGroup.position.set(-25.2, 0.06, 13.5);
  const sBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.1, 2.8, 2.1)),
    woodMat
  );
  sBase.position.y = 1.4;
  sBase.castShadow = true;
  const sRoof = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.9, 1.5, 4)),
    mat("#EF4444", 0.5)
  );
  sRoof.rotation.y = Math.PI / 4;
  sRoof.position.y = 4.25;
  sRoof.castShadow = true;
  for (const [cx, cz] of [
    [-0.9, -0.9],
    [0.9, -0.9],
    [-0.9, 0.9],
    [0.9, 0.9],
  ]) {
    const sp = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.16, 1.2, 0.16)),
      mat("#2563EB", 0.5)
    );
    sp.position.set(cx, 3.2, cz);
    slideGroup.add(sp);
  }
  const chute = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.15, 0.18, 4.1)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: "#F43F5E",
        roughness: 0.2,
        clearcoat: 0.8,
      })
    )
  );
  chute.position.set(0, 1.45, 2.35);
  chute.rotation.x = 0.62;
  chute.castShadow = true;
  slideGroup.add(sBase, sRoof, chute);
  group.add(slideGroup);
  addCollider(-25.2, 13.5, 2.4, 2.6, 0.3);

  // Working animated Swing Set (Ayunan)!
  const swingFrame = new THREE.Group();
  swingFrame.position.set(-19.5, 0.06, 10.6);
  swingFrame.rotation.y = 0.4;
  const barMat = mat("#2563EB", 0.4, 0.3);
  const topBar = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.09, 0.09, 4.0, 8)),
    barMat
  );
  topBar.rotation.z = Math.PI / 2;
  topBar.position.y = 3.2;
  swingFrame.add(topBar);
  for (const sx of [-1.85, 1.85]) {
    for (const tilt of [-0.3, 0.3]) {
      const leg = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.075, 0.075, 3.4, 8)),
        barMat
      );
      leg.position.set(sx, 1.6, tilt * 2.2);
      leg.rotation.x = -tilt;
      leg.castShadow = true;
      swingFrame.add(leg);
    }
  }
  const buildSwing = (sx: number, col: string) => {
    const piv = new THREE.Group();
    piv.position.set(sx, 3.2, 0);
    const ropeGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 2.35, 6));
    for (const rx of [-0.32, 0.32]) {
      const rope = new THREE.Mesh(ropeGeo, silverMetalMat);
      rope.position.set(rx, -1.18, 0);
      piv.add(rope);
    }
    const seat = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.82, 0.1, 0.42)),
      mat(col, 0.45)
    );
    seat.position.y = -2.35;
    seat.castShadow = true;
    piv.add(seat);
    swingFrame.add(piv);
    return piv;
  };
  swingSeatA = buildSwing(-0.75, "#F97316");
  swingSeatB = buildSwing(0.75, "#22C55E");
  group.add(swingFrame);

  // Working animated See-Saw (Jungkat-Jungkit)!
  const seesawGroup = new THREE.Group();
  seesawGroup.position.set(-16.8, 0.06, 20.2);
  seesawGroup.rotation.y = -0.45;
  const fulcrum = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.45, 0.72, 4)),
    mat("#F59E0B", 0.5)
  );
  fulcrum.position.y = 0.36;
  seesawGroup.add(fulcrum);
  seesawBeam = new THREE.Group();
  seesawBeam.position.y = 0.72;
  const plank = new THREE.Mesh(
    track(new THREE.BoxGeometry(3.8, 0.14, 0.45)),
    mat("#EC4899", 0.45)
  );
  plank.castShadow = true;
  seesawBeam.add(plank);
  for (const sx of [-1.55, 1.55]) {
    const seat = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.48, 0.12, 0.48)),
      mat("#FACC15", 0.4)
    );
    seat.position.set(sx, 0.12, 0);
    seesawBeam.add(seat);
  }
  seesawGroup.add(seesawBeam);
  group.add(seesawGroup);

  // Ornate Hexagonal Gazebo
  const gaz = new THREE.Group();
  gaz.position.set(-24.2, 0.06, 21.2);
  const gBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.9, 3.2, 0.36, 6)),
    whiteStoneMat
  );
  gBase.position.y = 0.18;
  const gRoof = new THREE.Mesh(
    track(new THREE.ConeGeometry(3.55, 2.35, 6)),
    mat("#8B5CF6", 0.5)
  );
  gRoof.position.y = 4.3;
  gRoof.castShadow = true;
  const gFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 10, 10)), goldMat);
  gFinial.position.y = 5.5;
  gaz.add(gBase, gRoof, gFinial);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const gp = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 8)),
      whiteStoneMat
    );
    gp.position.set(Math.cos(a) * 2.45, 1.75, Math.sin(a) * 2.45);
    gaz.add(gp);
  }
  group.add(gaz);

  // =========================================================================
  // 10. LAPANGAN OLAHRAGA MINI (Stadium + Bleachers + Floodlights + Ball!)
  // =========================================================================
  const pitchTex = track(makePitchTexture());
  const pitch = new THREE.Mesh(
    track(new THREE.PlaneGeometry(13.4, 24.4)),
    mat("#22C55E", 0.88, 0.0, pitchTex)
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(-49, 0.05, 4);
  pitch.receiveShadow = true;
  group.add(pitch);

  // Netted 3D soccer goals
  const netMat = track(
    new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    })
  );
  const addGoal = (gz: number, dir: 1 | -1) => {
    const gg = new THREE.Group();
    gg.position.set(-49, 0, gz);
    const p1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8)), whiteStoneMat);
    p1.position.set(-2.3, 1.1, 0);
    const p2 = p1.clone();
    p2.position.x = 2.3;
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.09, 4.78, 8)), whiteStoneMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 2.2;
    const net = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 2.15, 1.25)), netMat);
    net.position.set(0, 1.08, dir * 0.65);
    gg.add(p1, p2, bar, net);
    group.add(gg);
  };
  addGoal(-7.2, -1);
  addGoal(15.2, 1);

  // 3-tier colorful spectator bleacher grandstand along west sideline
  const seatCols = ["#EF4444", "#FACC15", "#2563EB"];
  for (let tier = 0; tier < 3; tier++) {
    const bench = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.1, 0.45, 16)),
      mat(seatCols[tier], 0.55)
    );
    bench.position.set(-56.8 - tier * 0.85, 0.45 + tier * 0.62, 4);
    bench.castShadow = true;
    group.add(bench);
  }

  // Stadium corner floodlights
  for (const [fx, fz] of [
    [-55.8, -8.2],
    [-42.2, -8.2],
    [-55.8, 16.2],
    [-42.2, 16.2],
  ]) {
    const fp = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.16, 8.2, 8)),
      silverMetalMat
    );
    fp.position.set(fx, 4.1, fz);
    const head = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 0.65, 0.3)),
      bulbGlowMat
    );
    head.position.set(fx, 8.3, fz);
    head.lookAt(-49, 0, 4);
    group.add(fp, head);
  }

  // Animated bouncing classic soccer ball on the pitch!
  soccerBall = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.42, 1)),
    whiteStoneMat
  );
  soccerBall.position.set(-49, 0.42, 4);
  soccerBall.castShadow = true;
  group.add(soccerBall);

  // =========================================================================
  // 11. STATELY MENARA JAM & OBSERVATORIUM (Rotating 4-Side Clock Hands!)
  // =========================================================================
  const towerGroup = new THREE.Group();
  towerGroup.position.set(49, 0, 2);
  group.add(towerGroup);

  const tPedestal = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.6, 1.4, 8.6)),
    curbMat
  );
  tPedestal.position.y = 0.7;
  tPedestal.castShadow = true;
  towerGroup.add(tPedestal);

  const tBase = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.2, 11.6, 7.2)),
    creamStoneMat
  );
  tBase.position.y = 7.0;
  tBase.castShadow = true;
  tBase.receiveShadow = true;
  towerGroup.add(tBase);

  // Decorative stone quoins at all 4 vertical tower corners
  const qGeo = track(new THREE.BoxGeometry(0.85, 11.4, 0.85));
  for (const [qx, qz] of [
    [-3.4, -3.4],
    [3.4, -3.4],
    [-3.4, 3.4],
    [3.4, 3.4],
  ]) {
    const q = new THREE.Mesh(qGeo, whiteStoneMat);
    q.position.set(qx, 7.0, qz);
    towerGroup.add(q);
  }

  // Observation balcony deck & railing
  const balc = new THREE.Mesh(
    track(new THREE.BoxGeometry(8.8, 0.65, 8.8)),
    mat("#1D4ED8", 0.42, 0.25)
  );
  balc.position.y = 13.0;
  towerGroup.add(balc);

  const belfry = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.6, 2.8, 2.4, 8)),
    whiteStoneMat
  );
  belfry.position.y = 14.5;
  towerGroup.add(belfry);

  const spireRoof = new THREE.Mesh(
    track(new THREE.ConeGeometry(4.6, 6.2, 8)),
    track(
      new THREE.MeshPhysicalMaterial({
        color: "#0284C7",
        roughness: 0.28,
        metalness: 0.35,
        clearcoat: 0.5,
      })
    )
  );
  spireRoof.position.y = 18.7;
  spireRoof.castShadow = true;
  towerGroup.add(spireRoof);

  const tStar = new THREE.Mesh(
    track(createStarPrismGeo(1.05, 0.45, 0.24)),
    goldMat
  );
  tStar.position.y = 22.6;
  towerGroup.add(tStar);
  spinners.push({ obj: tStar, speed: 1.4, axis: "y" });

  // 4-sided illuminated clock faces with rotating real hour & minute hands!
  const clockDialTex = track(makeClockDialTexture());
  const clockDialMat = track(new THREE.MeshBasicMaterial({ map: clockDialTex }));
  const handMatM = mat("#0F172A", 0.3);
  const handMatH = mat("#DC2626", 0.3);

  const faces: [number, number, number][] = [
    [-3.66, 0, -Math.PI / 2],
    [3.66, 0, Math.PI / 2],
    [0, 3.66, 0],
    [0, -3.66, Math.PI],
  ];
  for (const [fx, fz, ry] of faces) {
    const fg = new THREE.Group();
    fg.position.set(fx, 10.0, fz);
    fg.rotation.y = ry;

    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.22, 0.16, 10, 28)),
      goldMat
    );
    const dial = new THREE.Mesh(track(new THREE.CircleGeometry(2.15, 28)), clockDialMat);
    fg.add(rim, dial);

    const minPiv = new THREE.Group();
    minPiv.position.z = 0.05;
    const mHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.45, 0.06)), handMatM);
    mHand.position.y = 0.65;
    minPiv.add(mHand);

    const hrPiv = new THREE.Group();
    hrPiv.position.z = 0.08;
    const hHand = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 1.0, 0.06)), handMatH);
    hHand.position.y = 0.42;
    hrPiv.add(hHand);

    const pin = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 8)), goldMat);
    pin.position.z = 0.11;
    fg.add(minPiv, hrPiv, pin);

    towerGroup.add(fg);
    clockMinuteHands.push(minPiv);
    clockHourHands.push(hrPiv);
  }
  addCollider(49, 2, 8.6, 8.6, 0.4);

  // =========================================================================
  // 12. PLAZA JUARA SELATAN (Marble Terrace + Dual-Handle Golden Trophy!)
  // =========================================================================
  const southPlaza = new THREE.Mesh(
    track(new THREE.CylinderGeometry(8.8, 9.2, 0.18, 32)),
    [curbMat, mat("#FEF08A", 0.72, 0.04, mosaicTex), curbMat]
  );
  southPlaza.position.set(0, 0.04, 47.5);
  southPlaza.receiveShadow = true;
  group.add(southPlaza);

  // Red velvet ceremonial runner leading to podium
  const carpet = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 0.04, 5.5)),
    mat("#DC2626", 0.78)
  );
  carpet.position.set(0, 0.15, 45.2);
  group.add(carpet);

  // Stepped marble pedestal
  const pod1 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.1, 3.4, 0.6, 16)),
    whiteStoneMat
  );
  pod1.position.set(0, 0.4, 50.2);
  const pod2 = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.1, 2.4, 1.1, 16)),
    whiteStoneMat
  );
  pod2.position.set(0, 1.2, 50.2);
  pod2.castShadow = true;
  group.add(pod1, pod2);

  // Gleaming 3D Championship Trophy with curved handles!
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(0, 1.75, 50.2);
  const cupPts = [
    new THREE.Vector2(0.85, 0),
    new THREE.Vector2(0.32, 0.45),
    new THREE.Vector2(0.28, 1.05),
    new THREE.Vector2(1.05, 1.55),
    new THREE.Vector2(1.42, 2.85),
    new THREE.Vector2(1.52, 3.05),
    new THREE.Vector2(1.26, 3.05),
    new THREE.Vector2(0.95, 1.8),
  ];
  const cupBody = new THREE.Mesh(track(new THREE.LatheGeometry(cupPts, 24)), goldMat);
  cupBody.castShadow = true;
  trophyGroup.add(cupBody);
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.68, 0.13, 10, 18, Math.PI * 1.1)),
      goldMat
    );
    handle.position.set(side * 1.25, 2.2, 0);
    handle.rotation.z = side === 1 ? -Math.PI * 0.55 : Math.PI * 0.45;
    trophyGroup.add(handle);
  }
  const cupStar = new THREE.Mesh(
    track(createStarPrismGeo(0.62, 0.28, 0.16)),
    goldMat
  );
  cupStar.position.y = 3.8;
  trophyGroup.add(cupStar);
  group.add(trophyGroup);
  spinners.push({ obj: trophyGroup, speed: 0.75, axis: "y" });
  addCollider(0, 50.2, 6.2, 6.2, 0.35);

  // =========================================================================
  // 13. DIVERSE MULTI-TIER CITY SKYLINE BUILDINGS (Roofs, Balconies & Shops!)
  // =========================================================================
  const cityBuildings: {
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    wall: string;
    roof: string;
    roofDark: string;
    pitched: boolean;
    shopLabel?: string;
    faceDir: number; // angle facing road
  }[] = [
    { x: -46, z: -45, w: 9.5, h: 9.4, d: 8.4, wall: "#FCE7F3", roof: "#DB2777", roofDark: "#9D174D", pitched: false, shopLabel: "TOKO BUNGA", faceDir: 0 },
    { x: -27, z: -48, w: 10.2, h: 6.8, d: 7.8, wall: "#DCFCE7", roof: "#16A34A", roofDark: "#166534", pitched: true, shopLabel: "KLINIK SEHAT", faceDir: 0 },
    { x: 27, z: -48, w: 10.0, h: 7.6, d: 7.8, wall: "#E0F2FE", roof: "#0284C7", roofDark: "#075985", pitched: true, shopLabel: "TOKO BUKU", faceDir: 0 },
    { x: 46, z: -45, w: 9.6, h: 10.6, d: 8.4, wall: "#FEF3C7", roof: "#D97706", roofDark: "#92400E", pitched: false, shopLabel: "KANTOR POS", faceDir: 0 },
    { x: -48, z: -24, w: 8.6, h: 7.2, d: 9.2, wall: "#EDE9FE", roof: "#7C3AED", roofDark: "#5B21B6", pitched: true, shopLabel: "STUDIO MUSIK", faceDir: Math.PI / 2 },
    { x: 48, z: -24, w: 8.8, h: 8.8, d: 8.8, wall: "#FFE4E6", roof: "#E11D48", roofDark: "#9F1239", pitched: false, shopLabel: "ES KRIM", faceDir: -Math.PI / 2 },
    { x: -48, z: 28, w: 9.2, h: 7.6, d: 8.6, wall: "#CCFBF1", roof: "#0D9488", roofDark: "#115E59", pitched: true, faceDir: Math.PI / 2 },
    { x: 48, z: 28, w: 9.2, h: 9.8, d: 8.6, wall: "#DBEAFE", roof: "#2563EB", roofDark: "#1E40AF", pitched: false, shopLabel: "MINIMARKET", faceDir: -Math.PI / 2 },
    { x: -45, z: 48, w: 10.0, h: 6.8, d: 8.2, wall: "#FFEDD5", roof: "#EA580C", roofDark: "#9A3412", pitched: true, faceDir: Math.PI },
    { x: -24, z: 49, w: 9.6, h: 8.4, d: 7.8, wall: "#F3E8FF", roof: "#9333EA", roofDark: "#6B21A8", pitched: false, faceDir: Math.PI },
    { x: 24, z: 49, w: 9.6, h: 7.2, d: 7.8, wall: "#FEF9C3", roof: "#CA8A04", roofDark: "#854D0E", pitched: true, faceDir: Math.PI },
    { x: 45, z: 48, w: 10.2, h: 9.2, d: 8.2, wall: "#D1FAE5", roof: "#059669", roofDark: "#065F46", pitched: false, faceDir: Math.PI },
  ];

  for (const spec of cityBuildings) {
    const bg = new THREE.Group();
    bg.position.set(spec.x, 0, spec.z);

    const rows = spec.h > 8.6 ? 3 : 2;
    const fTex = track(
      createFacadeTexture({
        wallHex: spec.wall,
        trimHex: "#FFFFFF",
        windowHex: "#BAE6FD",
        accentHex: spec.roof,
        cols: 3,
        rows,
        withPlinth: true,
        withCurtains: true,
        withFlowerBoxes: spec.pitched,
      })
    );

    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w, spec.h, spec.d)),
      mat("#FFFFFF", 0.68, 0.03, fTex)
    );
    body.position.y = spec.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);

    // Cornice ledge
    const ledge = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.w + 0.55, 0.36, spec.d + 0.55)),
      whiteStoneMat
    );
    ledge.position.y = spec.h + 0.14;
    bg.add(ledge);

    if (spec.pitched) {
      const rTex = track(createRoofTileTexture(spec.roof, spec.roofDark, 5, 3));
      const roof = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.18, Math.max(spec.w, spec.d) * 0.78, 3.1, 4)),
        mat("#FFFFFF", 0.62, 0.04, rTex)
      );
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(
        spec.w / Math.max(spec.w, spec.d) * 1.06,
        1,
        spec.d / Math.max(spec.w, spec.d) * 1.06
      );
      roof.position.y = spec.h + 1.85;
      roof.castShadow = true;
      bg.add(roof);

      // Cute chimney
      const ch = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.95, 1.8, 0.95)),
        mat(spec.roofDark, 0.8)
      );
      ch.position.set(spec.w * 0.25, spec.h + 2.4, -spec.d * 0.18);
      bg.add(ch);
    } else {
      // Modern parapet flat roof with rooftop penthouse & mini green terrace!
      const parapet = new THREE.Mesh(
        track(new THREE.BoxGeometry(spec.w + 0.4, 0.85, spec.d + 0.4)),
        mat(spec.roof, 0.55)
      );
      parapet.position.y = spec.h + 0.55;
      parapet.castShadow = true;
      bg.add(parapet);

      const pent = new THREE.Mesh(
        track(new THREE.BoxGeometry(spec.w * 0.48, 1.85, spec.d * 0.45)),
        whiteStoneMat
      );
      pent.position.set(-spec.w * 0.15, spec.h + 1.6, -spec.d * 0.12);
      pent.castShadow = true;
      bg.add(pent);

      const bush = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.9, 8, 8)),
        mat("#22C55E", 0.78)
      );
      bush.scale.set(1.2, 0.75, 1.2);
      bush.position.set(spec.w * 0.25, spec.h + 1.2, spec.d * 0.2);
      bg.add(bush);
    }

    // Protruding cute balcony + shop awning facing the ring road!
    const front = new THREE.Group();
    front.rotation.y = spec.faceDir;
    const halfFace = spec.faceDir === 0 || spec.faceDir === Math.PI ? spec.d / 2 : spec.w / 2;
    const spanFace = spec.faceDir === 0 || spec.faceDir === Math.PI ? spec.w : spec.d;

    const balcSlab = new THREE.Mesh(
      track(new THREE.BoxGeometry(spanFace * 0.55, 0.22, 1.15)),
      whiteStoneMat
    );
    balcSlab.position.set(0, spec.h * 0.54, halfFace + 0.55);
    const balcRail = new THREE.Mesh(
      track(new THREE.BoxGeometry(spanFace * 0.55, 0.58, 0.1)),
      darkMetalMat
    );
    balcRail.position.set(0, spec.h * 0.54 + 0.38, halfFace + 1.06);
    front.add(balcSlab, balcRail);

    if (spec.shopLabel) {
      const awTex = track(makeAwningTexture(spec.roof, "#FFFFFF"));
      const aw = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanFace * 0.76, 0.18, 1.45)),
        mat("#FFFFFF", 0.58, 0.02, awTex)
      );
      aw.position.set(0, 2.75, halfFace + 0.68);
      aw.rotation.x = 0.28;
      front.add(aw);

      const sTex = track(makeSignTexture(spec.shopLabel, spec.roof, "#FFFFFF", "#FEF08A", 48));
      const sign = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanFace * 0.62, 0.88, 0.2)),
        mat("#FFFFFF", 0.35, 0.1, sTex)
      );
      sign.position.set(0, 3.65, halfFace + 0.12);
      front.add(sign);
    }
    bg.add(front);

    group.add(bg);
    addCollider(spec.x, spec.z, spec.w, spec.d, 0.45);
  }

  // =========================================================================
  // 14. LUSH MULTI-SPECIES TREES (Tabebuya Pink/Gold + Park Oak + Coastal Palms!)
  // =========================================================================
  const foliagePalette = [
    ["#22C55E", "#4ADE80", "#16A34A"], // lush sunlit green
    ["#10B981", "#34D399", "#059669"], // fresh emerald
    ["#F472B6", "#FBCFE8", "#EC4899"], // Tabebuya Pink cherry blossom!
    ["#FACC15", "#FEF08A", "#EAB308"], // Tabebuya Golden yellow!
  ];
  const foliageMats = foliagePalette.map((triple) =>
    triple.map((c) => mat(c, 0.76, 0.02))
  );

  const addParkTree = (
    tx: number,
    tz: number,
    s = 1,
    speciesIdx = 0,
    phase = 0
  ) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    tg.scale.setScalar(s);

    // Tapered organic trunk with root flare + subtle forked branch
    const trunk = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24, 0.46, 2.55, 9)),
      barkMat
    );
    trunk.position.y = 1.25;
    trunk.castShadow = true;
    tg.add(trunk);

    const branchL = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.18, 1.35, 7)),
      barkMat
    );
    branchL.position.set(-0.48, 2.25, 0.15);
    branchL.rotation.z = 0.62;
    const branchR = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.1, 0.16, 1.25, 7)),
      barkMat
    );
    branchR.position.set(0.45, 2.35, -0.18);
    branchR.rotation.z = -0.58;
    tg.add(branchL, branchR);

    // Multi-layered lush rounded foliage crown (6 sculpted clusters!)
    const set = foliageMats[speciesIdx % foliageMats.length];
    const crown = new THREE.Group();
    crown.position.y = 3.25;
    const clusters: [number, number, number, number, number][] = [
      [0, 0.15, 0, 1.5, 0],
      [-0.95, -0.15, 0.45, 1.12, 2],
      [0.98, -0.1, -0.35, 1.15, 2],
      [0.35, 0.1, 0.95, 1.02, 0],
      [-0.4, 0.2, -0.92, 1.05, 2],
      [0.05, 1.15, 0.08, 1.05, 1], // sunlit crown highlight!
    ];
    for (const [cx, cy, cz, cr, mIdx] of clusters) {
      const puff = new THREE.Mesh(
        track(new THREE.IcosahedronGeometry(cr, 1)),
        set[mIdx]
      );
      puff.position.set(cx, cy, cz);
      puff.scale.y = 0.88;
      puff.castShadow = true;
      crown.add(puff);
    }
    tg.add(crown);
    group.add(tg);
    swayTrees.push({ obj: crown, phase, amp: 0.036 });
  };

  const treeSpots: [number, number, number, number][] = [
    [-14.5, -22, 1.18, 0], [14.5, -22, 1.18, 2],
    [-15, -10.5, 0.98, 1], [15, -10.5, 0.98, 3],
    [-14.2, 11.8, 1.02, 2], [14.2, 11.8, 1.02, 0],
    [-14.8, 23.8, 1.12, 0], [14.8, 23.8, 1.12, 1],
    [-25, -21, 1.15, 3], [25, -21, 1.15, 0],
    [-12.5, 43, 1.08, 2], [12.5, 43, 1.08, 3],
    [-13.5, -44, 1.14, 1], [13.5, -44, 1.14, 2],
    [-40.5, -14, 1.0, 0], [40.5, -14, 1.0, 3],
    [-40.5, 20, 1.05, 2], [40.5, 20, 1.05, 0],
    [-55.5, -12, 1.22, 1], [55.5, -12, 1.22, 2],
    [-55.5, 18, 1.15, 0], [55.5, 18, 1.15, 3],
    [-36, -42, 1.05, 0], [36, -42, 1.05, 1],
  ];
  treeSpots.forEach(([x, z, s, sp], i) => addParkTree(x, z, s, sp, i * 1.15));

  // Tropical Coastal Palm Trees along the outer sandy beach!
  const palmFrondMat = mat("#16A34A", 0.65);
  const addPalmTree = (px: number, pz: number, rotY: number) => {
    const pg = new THREE.Group();
    pg.position.set(px, -0.25, pz);
    pg.rotation.y = rotY;
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.28 - s * 0.03, 0.34 - s * 0.03, 1.35, 7)),
        barkMat
      );
      seg.position.set(s * 0.18, 0.65 + s * 1.22, 0);
      seg.rotation.z = -0.14;
      pg.add(seg);
    }
    const top = new THREE.Group();
    top.position.set(0.85, 6.45, 0);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.62, 3.2, 4)),
        palmFrondMat
      );
      frond.scale.set(1, 1, 0.16);
      frond.position.set(Math.cos(a) * 1.4, -0.15, Math.sin(a) * 1.4);
      frond.rotation.set(0, -a, -Math.PI * 0.62);
      top.add(frond);
    }
    pg.add(top);
    group.add(pg);
    swayTrees.push({ obj: top, phase: px * 0.2, amp: 0.05 });
  };
  const palmSpots: [number, number][] = [
    [-72, -40], [-72, 0], [-72, 42],
    [72, -40], [72, 0], [72, 42],
    [-42, -72], [0, -72], [42, -72],
    [-42, 72], [0, 72], [42, 72],
  ];
  palmSpots.forEach(([x, z], i) => addPalmTree(x, z, i * 1.3));

  // Ornate Dual-Globe Classic Park Streetlamps
  const lampBulbMat = track(
    new THREE.MeshStandardMaterial({
      color: "#FFFBEB",
      emissive: "#FDE047",
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const lampSpots: [number, number][] = [
    [-27.2, -27.2], [27.2, -27.2], [-27.2, 27.2], [27.2, 27.2],
    [-10.5, -27.2], [10.5, -27.2], [-10.5, 27.2], [10.5, 27.2],
    [-27.2, 8], [27.2, 5.5], [-11, -3.5], [11, 3.5],
  ];
  for (const [lx, lz] of lampSpots) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0.06, lz);
    const base = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.2, 0.3, 0.75, 8)),
      darkMetalMat
    );
    base.position.y = 0.37;
    const post = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.08, 0.13, 4.6, 8)),
      darkMetalMat
    );
    post.position.y = 2.6;
    const cross = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6)),
      darkMetalMat
    );
    cross.rotation.z = Math.PI / 2;
    cross.position.y = 4.75;
    for (const bx of [-0.62, 0.62]) {
      const globe = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.28, 10, 10)),
        lampBulbMat
      );
      globe.position.set(bx, 5.02, 0);
      lg.add(globe);
    }
    lg.add(base, post, cross);
    group.add(lg);
  }

  // =========================================================================
  // 15. LEVEL-SPECIFIC FESTIVE 3D DECORATIONS
  // =========================================================================
  const decoPalette = ["#EF4444", "#F59E0B", "#22C55E", "#38BDF8", "#A855F7", "#EC4899"];
  const decoSpots: [number, number][] = [
    [-9.5, -11.5], [9.5, -11.5], [-11.5, 9.5], [11.5, 9.5],
    [-21, 2.2], [21, 2.2], [-18, 25], [18, 25],
    [-10, -37], [10, -37],
  ];

  decoSpots.forEach(([dx, dz], idx) => {
    const color = decoPalette[idx % decoPalette.length];
    if (levelInfo.decorType === "balloons") {
      const bg = new THREE.Group();
      const b = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.68, 16, 14)),
        track(
          new THREE.MeshPhysicalMaterial({
            color,
            roughness: 0.18,
            clearcoat: 0.9,
          })
        )
      );
      b.scale.set(1, 1.18, 1);
      const str = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.02, 0.02, 3.2, 6)),
        whiteStoneMat
      );
      str.position.y = -2.1;
      bg.add(b, str);
      bg.position.set(dx, 4.4, dz);
      group.add(bg);
      floaters.push({ obj: bg, baseY: 4.4, phase: idx * 0.9, amp: 0.42 });
    } else if (levelInfo.decorType === "lanterns") {
      const lg = new THREE.Group();
      const lantern = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.62, 14, 12)),
        track(
          new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: 0.6,
            roughness: 0.35,
          })
        )
      );
      lantern.scale.set(1.15, 0.9, 1.15);
      const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 10)), goldMat);
      cap.position.y = 0.56;
      lg.add(lantern, cap);
      lg.position.set(dx, 4.8, dz);
      group.add(lg);
      floaters.push({ obj: lg, baseY: 4.8, phase: idx * 0.7, amp: 0.28 });
    } else if (levelInfo.decorType === "pinwheels") {
      const pPost = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8)),
        whiteStoneMat
      );
      pPost.position.set(dx, 2.1, dz);
      group.add(pPost);
      const wheel = new THREE.Group();
      wheel.position.set(dx, 4.2, dz + 0.16);
      for (let k = 0; k < 4; k++) {
        const blade = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.35, 1.1, 0.07)),
          mat(decoPalette[(idx + k) % decoPalette.length], 0.35)
        );
        const a = (k / 4) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0);
        blade.rotation.z = a + Math.PI / 2;
        wheel.add(blade);
      }
      group.add(wheel);
      spinners.push({ obj: wheel, speed: 3.0, axis: "z" });
    } else if (levelInfo.decorType === "stars") {
      const st = new THREE.Mesh(
        track(createStarPrismGeo(0.65, 0.3, 0.16)),
        goldMat
      );
      st.position.set(dx, 5.1, dz);
      group.add(st);
      floaters.push({ obj: st, baseY: 5.1, phase: idx, amp: 0.45 });
      spinners.push({ obj: st, speed: 2.0, axis: "y" });
    } else if (levelInfo.decorType === "lighthouse") {
      const buoy = new THREE.Group();
      buoy.position.set(dx, 0, dz);
      const b1 = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.32, 0.52, 2.2, 12)),
        mat(idx % 2 === 0 ? "#8B5CF6" : "#0EA5E9", 0.4)
      );
      b1.position.y = 1.1;
      const stripe = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.41, 0.45, 0.45, 12)),
        whiteStoneMat
      );
      stripe.position.y = 1.1;
      const top = new THREE.Mesh(track(new THREE.SphereGeometry(0.35, 10, 10)), lampBulbMat);
      top.position.y = 2.45;
      buoy.add(b1, stripe, top);
      group.add(buoy);
    } else {
      const fp = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.06, 0.08, 4.4, 8)),
        silverMetalMat
      );
      fp.position.set(dx, 2.2, dz);
      const tri = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.55, 1.35, 3)),
        mat(color, 0.45)
      );
      tri.rotation.z = -Math.PI / 2;
      tri.position.set(dx + 0.65, 3.9, dz);
      group.add(fp, tri);
    }
  });

  // =========================================================================
  // 16. SOFT VOLUMETRIC-LOOK DRIFTING CLOUDS & SOARING BIRDS
  // =========================================================================
  const cloudMat = track(
    new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const cGeo = track(new THREE.SphereGeometry(2.8, 12, 10));
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const puffs: [number, number, number, number][] = [
      [0, 0.3, 0, 1.05],
      [2.5, -0.25, 0.35, 0.82],
      [-2.4, -0.2, -0.25, 0.86],
      [1.1, 0.5, -0.9, 0.72],
      [-1.2, 0.1, 1.0, 0.68],
    ];
    for (const [cx, cy, cz, cs] of puffs) {
      const p = new THREE.Mesh(cGeo, cloudMat);
      p.position.set(cx, cy, cz);
      p.scale.setScalar(cs);
      cg.add(p);
    }
    const s = 1.0 + (i % 4) * 0.42;
    cg.scale.set(s * 1.25, s * 0.56, s * 0.95);
    cg.position.set(
      -105 + i * 16,
      30 + (i % 3) * 6,
      -78 + ((i * 33) % 156)
    );
    group.add(cg);
    clouds.push({ mesh: cg, speed: 0.6 + (i % 3) * 0.32, range: 120 });
  }

  // Soaring graceful white birds circling high overhead
  const birdWingGeo = track(new THREE.BoxGeometry(0.9, 0.06, 0.32));
  birdWingGeo.translate(0.45, 0, 0);
  for (let i = 0; i < 6; i++) {
    const bg = new THREE.Group();
    const wL = new THREE.Mesh(birdWingGeo, whiteStoneMat);
    const wR = new THREE.Mesh(birdWingGeo, whiteStoneMat);
    wR.scale.x = -1;
    bg.add(wL, wR);
    group.add(bg);
    birds.push({
      group: bg,
      wingL: wL,
      wingR: wR,
      angle: (i / 6) * Math.PI * 2,
      radius: 26 + (i % 3) * 14,
      height: 20 + (i % 3) * 4.5,
      speed: 0.22 + (i % 2) * 0.08,
      flapSpeed: 6.2 + (i % 3) * 0.8,
    });
  }

  // =========================================================================
  // 17. DETAILED GLOSSY 3D VEHICLES (School Bus, Ice Cream Van, Sedan, SUV!)
  // =========================================================================
  const tireMat = mat("#0F172A", 0.88);
  const carGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: "#0EA5E9",
      roughness: 0.08,
      metalness: 0.25,
      clearcoat: 1.0,
    })
  );
  const tailLightMat = track(
    new THREE.MeshStandardMaterial({
      color: "#EF4444",
      emissive: "#DC2626",
      emissiveIntensity: 0.7,
    })
  );

  const createVehicle = (
    kind: "bus" | "icecream" | "sedan" | "suv",
    bodyColor: string,
    startProgress: number,
    speed: number
  ) => {
    const vg = new THREE.Group();
    const paintMat = track(
      new THREE.MeshPhysicalMaterial({
        color: bodyColor,
        roughness: 0.26,
        metalness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
      })
    );

    const len = kind === "bus" ? 6.0 : kind === "icecream" ? 4.4 : kind === "suv" ? 4.1 : 3.9;
    const w = kind === "bus" ? 2.25 : 1.98;
    const h = kind === "bus" ? 2.05 : kind === "icecream" ? 1.85 : kind === "suv" ? 1.0 : 0.84;

    // Lower painted chassis body
    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, h, len)),
      paintMat
    );
    body.position.y = 0.45 + h / 2;
    body.castShadow = true;
    vg.add(body);

    // Metallic front & rear bumpers
    const bumpGeo = track(new THREE.BoxGeometry(w + 0.1, 0.28, 0.28));
    const bumpF = new THREE.Mesh(bumpGeo, silverMetalMat);
    bumpF.position.set(0, 0.56, len / 2 + 0.06);
    const bumpR = new THREE.Mesh(bumpGeo, silverMetalMat);
    bumpR.position.set(0, 0.56, -len / 2 - 0.06);
    vg.add(bumpF, bumpR);

    if (kind === "bus") {
      // School bus roof cap + wrap-around windows + black stripe + flashing top lights!
      const roof = new THREE.Mesh(
        track(new THREE.BoxGeometry(w - 0.12, 0.22, len - 0.2)),
        whiteStoneMat
      );
      roof.position.y = 2.58;
      const stripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.05, 0.2, len + 0.02)),
        darkMetalMat
      );
      stripe.position.y = 1.25;
      const winSide = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.06, 0.72, len * 0.82)),
        carGlassMat
      );
      winSide.position.y = 1.92;
      const windshield = new THREE.Mesh(
        track(new THREE.BoxGeometry(w * 0.86, 0.82, 0.08)),
        carGlassMat
      );
      windshield.position.set(0, 1.92, len / 2 + 0.02);
      const busSignTex = track(makeSignTexture("BUS SEKOLAH", "#0F172A", "#FACC15", "#FACC15", 52));
      const busSign = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.4, 0.28, 0.08)),
        mat("#FFFFFF", 0.3, 0, busSignTex)
      );
      busSign.position.set(0, 2.48, len / 2 + 0.04);
      vg.add(roof, stripe, winSide, windshield, busSign);
    } else if (kind === "icecream") {
      // Pastel white-and-pink ice cream truck with a giant 3D cone on top!
      const band = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.05, 0.65, len + 0.02)),
        mat("#F472B6", 0.35)
      );
      band.position.y = 0.88;
      const win = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.05, 0.68, len * 0.68)),
        carGlassMat
      );
      win.position.set(0, 1.78, 0.25);
      const cone = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.42, 1.05, 10)),
        mat("#D97706", 0.65)
      );
      cone.rotation.x = Math.PI;
      cone.position.set(0, 2.75, -0.2);
      const scoop = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.46, 12, 10)),
        mat("#FBCFE8", 0.35)
      );
      scoop.position.set(0, 3.32, -0.2);
      const scoop2 = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.34, 10, 10)),
        mat("#7DD3FC", 0.35)
      );
      scoop2.position.set(0, 3.74, -0.2);
      vg.add(band, win, cone, scoop, scoop2);
    } else {
      // Sleek sculpted sedan / SUV cabin + windshield + roof rack for SUV
      const cabLen = kind === "suv" ? len * 0.68 : len * 0.54;
      const cabH = kind === "suv" ? 0.88 : 0.72;
      const cabin = new THREE.Mesh(
        track(new THREE.BoxGeometry(w * 0.88, cabH, cabLen)),
        paintMat
      );
      cabin.position.set(0, 0.45 + h + cabH / 2 - 0.04, -0.18);
      cabin.castShadow = true;
      const glassBand = new THREE.Mesh(
        track(new THREE.BoxGeometry(w * 0.91, cabH * 0.68, cabLen * 0.86)),
        carGlassMat
      );
      glassBand.position.copy(cabin.position);
      const windF = new THREE.Mesh(
        track(new THREE.BoxGeometry(w * 0.82, cabH * 0.72, cabLen + 0.04)),
        carGlassMat
      );
      windF.position.copy(cabin.position);
      vg.add(cabin, glassBand, windF);

      if (kind === "suv") {
        for (const rx of [-0.65, 0.65]) {
          const rail = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.08, 0.12, cabLen * 0.8)),
            silverMetalMat
          );
          rail.position.set(rx, 0.45 + h + cabH + 0.02, -0.18);
          vg.add(rail);
        }
      }
    }

    // Side mirrors
    for (const mx of [-w / 2 - 0.14, w / 2 + 0.14]) {
      const mir = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.24, 0.16, 0.14)),
        paintMat
      );
      mir.position.set(mx, kind === "bus" ? 1.55 : 1.38, len * 0.26);
      vg.add(mir);
    }

    // Glowing headlights & red taillights
    const hlGeo = track(new THREE.BoxGeometry(0.38, 0.22, 0.08));
    for (const lx of [-w * 0.32, w * 0.32]) {
      const hl = new THREE.Mesh(hlGeo, lampBulbMat);
      hl.position.set(lx, 0.9, len / 2 + 0.02);
      const tl = new THREE.Mesh(hlGeo, tailLightMat);
      tl.position.set(lx, 0.9, -len / 2 - 0.02);
      vg.add(hl, tl);
    }

    // Realistic tires with gleaming silver alloy hubcaps!
    const wheelGeo = track(new THREE.CylinderGeometry(0.44, 0.44, 0.32, 16));
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12));
    rimGeo.rotateZ(Math.PI / 2);
    const wheels: THREE.Mesh[] = [];
    for (const [wx, wz] of [
      [-w / 2 - 0.02, len * 0.31],
      [w / 2 + 0.02, len * 0.31],
      [-w / 2 - 0.02, -len * 0.31],
      [w / 2 + 0.02, -len * 0.31],
    ]) {
      const wh = new THREE.Mesh(wheelGeo, tireMat);
      const hub = new THREE.Mesh(rimGeo, silverMetalMat);
      wh.add(hub);
      wh.position.set(wx, 0.44, wz);
      vg.add(wh);
      wheels.push(wh);
    }

    group.add(vg);
    vehicles.push({ group: vg, wheels, progress: startProgress, speed });
  };

  createVehicle("bus", "#FACC15", 0.06, 0.024);
  createVehicle("sedan", "#EF4444", 0.26, 0.03);
  createVehicle("icecream", "#FFFBEB", 0.46, 0.025);
  createVehicle("suv", "#16A34A", 0.68, 0.029);
  createVehicle("sedan", "#38BDF8", 0.86, 0.031);

  // =========================================================================
  // 18. CONTINUOUS LIVING-WORLD ANIMATION LOOP
  // =========================================================================
  const update = (time: number, dt: number) => {
    // Gently rippling ocean & fountain water textures
    waterTex.offset.x = (time * 0.015) % 1;
    waterTex.offset.y = (time * 0.01) % 1;
    poolWaterTex.offset.x = (-time * 0.04) % 1;

    // Coastal wave foam breathing
    const foamScale = 1 + Math.sin(time * 1.4) * 0.008;
    foamRing.scale.set(foamScale, 1, foamScale);

    // Distant lighthouse beam sweep
    if (lighthouseBeam) {
      lighthouseBeam.rotation.y = time * 0.65;
    }

    // Peaceful sailboat gliding around bay
    if (sailboat) {
      const ba = time * 0.045 + 0.9;
      const br = 98;
      sailboat.position.set(
        Math.cos(ba) * br,
        -0.55 + Math.sin(time * 2.1) * 0.14,
        Math.sin(ba) * br
      );
      sailboat.rotation.y = -ba;
      sailboat.rotation.z = Math.sin(time * 1.8) * 0.06;
    }

    // Drifting clouds
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > c.range) c.mesh.position.x = -c.range;
    }

    // Soaring flapping birds
    for (const b of birds) {
      b.angle += b.speed * dt;
      b.group.position.set(
        Math.cos(b.angle) * b.radius,
        b.height + Math.sin(time * 1.3 + b.angle) * 0.9,
        Math.sin(b.angle) * b.radius
      );
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(time * b.flapSpeed + b.radius) * 0.55;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    }

    // Fluttering colorful butterflies over plaza flower beds
    for (const bf of butterflies) {
      const a = time * 1.4 + bf.phase;
      bf.group.position.set(
        bf.centerX + Math.cos(a) * bf.radius * Math.cos(a * 0.5),
        1.25 + Math.sin(time * 3.8 + bf.phase) * 0.32,
        bf.centerZ + Math.sin(a) * bf.radius
      );
      bf.group.rotation.y = -a;
      const fl = Math.sin(time * 18 + bf.phase) * 0.85;
      bf.wingL.rotation.y = fl;
      bf.wingR.rotation.y = -fl;
    }

    // Gentle tree canopy breeze sway
    for (const t of swayTrees) {
      t.obj.rotation.z = Math.sin(time * 1.35 + t.phase) * t.amp;
    }

    // Floating festive props & portal crystals
    for (const f of floaters) {
      f.obj.position.y = f.baseY + Math.sin(time * 2.1 + f.phase) * f.amp;
    }

    // Spinning stars, cupcake, pinwheels & championship trophy
    for (const s of spinners) {
      s.obj.rotation[s.axis] += s.speed * dt;
    }

    // Graceful arcing fountain water droplets
    for (const d of fountainDrops) {
      const cycle = (((time * 1.25 + d.phase) % 1) + 1) % 1;
      const dist = cycle * d.radius;
      const startY = d.radius > 1.8 ? 2.25 : 3.28;
      const y = startY + Math.sin(cycle * Math.PI) * 1.25 - cycle * (startY - 0.72);
      d.mesh.position.set(
        Math.cos(d.angle) * dist,
        Math.max(0.7, y),
        Math.sin(d.angle) * dist
      );
      d.mesh.scale.setScalar(0.65 + Math.sin(cycle * Math.PI) * 0.55);
    }

    // Realistic Indonesian flag wave
    if (flagMesh) {
      const pos = flagMesh.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const wave =
          Math.sin(vx * 2.6 - time * 5.2) * (vx * 0.13) +
          Math.cos(vx * 4.5 - time * 7.8) * (vx * 0.03);
        pos.setZ(i, wave);
      }
      pos.needsUpdate = true;
      flagMesh.geometry.computeVertexNormals();
    }

    // Portal swirling vortex & outer orbital ring
    if (portalRing) {
      portalRing.rotation.z = time * 0.45;
    }
    if (portalVortex) {
      portalVortex.rotation.z = -time * 1.1;
    }
    if (portalOuterOrbit) {
      portalOuterOrbit.rotation.y = time * 0.9;
      portalOuterOrbit.rotation.x = Math.sin(time * 0.7) * 0.35;
    }

    // Playground swings & see-saw gentle motion
    if (swingSeatA) swingSeatA.rotation.x = Math.sin(time * 2.1) * 0.36;
    if (swingSeatB) swingSeatB.rotation.x = Math.sin(time * 2.1 + 1.8) * 0.28;
    if (seesawBeam) seesawBeam.rotation.z = Math.sin(time * 1.6) * 0.22;

    // Mini stadium bouncing soccer ball
    if (soccerBall) {
      const bCycle = Math.abs(Math.sin(time * 2.6));
      soccerBall.position.y = 0.45 + bCycle * 0.65;
      soccerBall.position.z = 4 + Math.sin(time * 0.7) * 4.2;
      soccerBall.rotation.x = time * 2.2;
    }

    // Rotating 4-sided clock tower hands
    for (const mh of clockMinuteHands) {
      mh.rotation.z = -time * 0.4;
    }
    for (const hh of clockHourHands) {
      hh.rotation.z = -time * 0.033 - 1.2;
    }

    // Realistic cycling traffic light bulbs
    for (const tl of trafficLights) {
      const c = (time * 0.08 + tl.phaseOffset) % 1;
      tl.greenMat.emissiveIntensity = c < 0.42 ? 1.8 : 0.05;
      tl.yellowMat.emissiveIntensity = c >= 0.42 && c < 0.52 ? 1.8 : 0.05;
      tl.redMat.emissiveIntensity = c >= 0.52 ? 1.8 : 0.05;
    }

    // Smoothly cornering vehicles around rounded square ring road
    for (const v of vehicles) {
      v.progress = (v.progress + v.speed * dt) % 1;
      const pose = sampleRoundedSquare(v.progress, 33.2, 4.2);
      v.group.position.set(pose.x, 0.08, pose.z);
      v.group.rotation.y = pose.rotY;
      for (const wh of v.wheels) {
        wh.rotation.x += dt * 7.5;
      }
    }
  };

  update(0, 0);

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
  };

  return { group, colliders, update, dispose };
}
