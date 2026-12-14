"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type {
  AvatarConfig,
  MissionDefinition,
  MissionProgressItem,
  WorldHudSnapshot,
} from "@/types/game";
import {
  BONUS_COIN_SPOTS,
  PORTAL_POSITION,
  getLevelInfo,
} from "@/data/levels";
import { getMissionsForLevel } from "@/data/missions";
import {
  animateCharacterRig,
  buildCharacterRig,
  createFloatingLabelSprite,
  type CharacterRig,
} from "@/game/avatarBuilder";
import { buildCityWorld, type ColliderBox } from "@/game/cityBuilder";
import { soundEngine } from "@/game/audioEngine";

export interface GameWorldHandle {
  setJoystick: (x: number, y: number) => void;
  setSprint: (active: boolean) => void;
  triggerJump: () => void;
  teleportTo: (x: number, z: number, faceX?: number, faceZ?: number) => void;
  getPosition: () => { x: number; y: number; z: number };
  celebrate: () => void;
}

interface GameWorldCanvasProps {
  level: number;
  playerName: string;
  playerGrade: number;
  avatarConfig: AvatarConfig;
  initialPosition: { x: number; y: number; z: number };
  missionsProgress: MissionProgressItem[];
  collectedBonusCoins: string[];
  paused: boolean;
  onHudUpdate: (snapshot: WorldHudSnapshot) => void;
  onInteractMission: (mission: MissionDefinition) => void;
  onInteractPortal: () => void;
  onCollectBonusCoin: (coinKey: string) => void;
}

interface NpcEntity {
  mission: MissionDefinition;
  group: THREE.Group;
  rig: CharacterRig;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  marker: THREE.Mesh;
  labelDispose: () => void;
  completed: boolean;
}

interface BonusCoinEntity {
  key: string;
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
}

function lerpAngle(current: number, target: number, t: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * t;
}

function makeSkyGradientTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, topHex);
    grad.addColorStop(0.55, horizonHex);
    grad.addColorStop(1, "#FFFFFF");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const GameWorldCanvas = forwardRef<GameWorldHandle, GameWorldCanvasProps>(
  function GameWorldCanvas(
    {
      level,
      playerName,
      playerGrade,
      avatarConfig,
      initialPosition,
      missionsProgress,
      collectedBonusCoins,
      paused,
      onHudUpdate,
      onInteractMission,
      onInteractPortal,
      onCollectBonusCoin,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState(false);

    // Live mutable refs so the 60fps loop never triggers unnecessary re-builds
    const joyRef = useRef({ x: 0, y: 0 });
    const sprintBtnRef = useRef(false);
    const keysRef = useRef<Set<string>>(new Set());
    const pausedRef = useRef(paused);
    const posRef = useRef({
      x: initialPosition.x,
      y: Math.max(0, initialPosition.y),
      z: initialPosition.z,
    });
    const velYRef = useRef(0);
    const groundedRef = useRef(true);
    const playerRotYRef = useRef(Math.PI); // Facing North (-Z) toward fountain & SD Pintar!
    const cameraYawRef = useRef(0); // Camera behind player looking toward -Z
    const cameraPitchRef = useRef(0.25);
    const celebrateUntilRef = useRef(0);
    const nearbyMissionRef = useRef<MissionDefinition | null>(null);
    const nearbyPortalRef = useRef(false);

    // Pointer drag camera orbit tracking
    const dragPtrIdRef = useRef<number | null>(null);
    const dragLastRef = useRef({ x: 0, y: 0 });

    // Latest callbacks
    const onHudRef = useRef(onHudUpdate);
    const onMissionRef = useRef(onInteractMission);
    const onPortalRef = useRef(onInteractPortal);
    const onCoinRef = useRef(onCollectBonusCoin);
    const completedSetRef = useRef<Set<number>>(new Set());
    const collectedCoinsSetRef = useRef<Set<string>>(new Set(collectedBonusCoins));
    const npcsRef = useRef<NpcEntity[]>([]);
    const bonusCoinsRef = useRef<BonusCoinEntity[]>([]);

    useEffect(() => {
      pausedRef.current = paused;
      if (paused) {
        keysRef.current.clear();
      }
    }, [paused]);

    useEffect(() => {
      onHudRef.current = onHudUpdate;
      onMissionRef.current = onInteractMission;
      onPortalRef.current = onInteractPortal;
      onCoinRef.current = onCollectBonusCoin;
    }, [onHudUpdate, onInteractMission, onInteractPortal, onCollectBonusCoin]);

    // Sync completed mission visual state without tearing down WebGL scene
    useEffect(() => {
      const done = new Set<number>();
      for (const mp of missionsProgress) {
        if (mp.level === level && mp.completed) {
          done.add(mp.missionIndex);
        }
      }
      completedSetRef.current = done;

      for (const npc of npcsRef.current) {
        const isDone = done.has(npc.mission.missionIndex);
        npc.completed = isDone;
        const ringMat = npc.ring.material as THREE.MeshBasicMaterial;
        const beamMat = npc.beam.material as THREE.MeshBasicMaterial;
        const markMat = npc.marker.material as THREE.MeshStandardMaterial;
        if (isDone) {
          ringMat.color.set("#22C55E");
          beamMat.opacity = 0.0;
          npc.beam.visible = false;
          markMat.color.set("#22C55E");
          markMat.emissive.set("#16A34A");
        } else if (npc.mission.category === "numerasi") {
          ringMat.color.set("#F59E0B");
          beamMat.color.set("#FACC15");
          beamMat.opacity = 0.17;
          npc.beam.visible = true;
          markMat.color.set("#FACC15");
          markMat.emissive.set("#D97706");
        } else {
          ringMat.color.set("#0EA5E9");
          beamMat.color.set("#38BDF8");
          beamMat.opacity = 0.17;
          npc.beam.visible = true;
          markMat.color.set("#38BDF8");
          markMat.emissive.set("#0284C7");
        }
      }
    }, [missionsProgress, level]);

    // Sync collected bonus coins
    useEffect(() => {
      const s = new Set(collectedBonusCoins);
      collectedCoinsSetRef.current = s;
      for (const bc of bonusCoinsRef.current) {
        if (s.has(bc.key)) {
          bc.collected = true;
          bc.mesh.visible = false;
        }
      }
    }, [collectedBonusCoins]);

    const doJump = () => {
      if (pausedRef.current) return;
      if (groundedRef.current) {
        velYRef.current = 10.6;
        groundedRef.current = false;
        soundEngine.unlock();
        soundEngine.playJump();
      }
    };

    useImperativeHandle(ref, () => ({
      setJoystick: (x: number, y: number) => {
        joyRef.current = { x, y };
      },
      setSprint: (active: boolean) => {
        sprintBtnRef.current = active;
      },
      triggerJump: doJump,
      teleportTo: (x: number, z: number, faceX?: number, faceZ?: number) => {
        posRef.current = { x, y: 0, z };
        velYRef.current = 0;
        groundedRef.current = true;
        if (faceX !== undefined && faceZ !== undefined) {
          const dx = faceX - x;
          const dz = faceZ - z;
          const angle = Math.atan2(dx, dz);
          playerRotYRef.current = angle;
          // Place GTA chase camera smoothly behind the player looking at target
          cameraYawRef.current = Math.atan2(-dx, -dz);
        }
        soundEngine.playPortal();
      },
      getPosition: () => ({ ...posRef.current }),
      celebrate: () => {
        celebrateUntilRef.current = performance.now() + 2000;
        if (groundedRef.current) {
          velYRef.current = 8.2;
          groundedRef.current = false;
        }
      },
    }));

    // Update spawn position when switching level
    useEffect(() => {
      posRef.current = {
        x: initialPosition.x,
        y: Math.max(0, initialPosition.y),
        z: initialPosition.z,
      };
      velYRef.current = 0;
      groundedRef.current = true;
      playerRotYRef.current = Math.PI;
      cameraYawRef.current = 0;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [level]);

    // Keyboard controls
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (pausedRef.current) return;
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;

        const code = e.code;
        if (
          [
            "ArrowUp",
            "ArrowDown",
            "ArrowLeft",
            "ArrowRight",
            "Space",
          ].includes(code)
        ) {
          e.preventDefault();
        }
        soundEngine.unlock();
        keysRef.current.add(code);

        if (code === "Space") {
          doJump();
        } else if (code === "KeyE" || code === "Enter") {
          if (nearbyMissionRef.current) {
            soundEngine.playNpcHello();
            onMissionRef.current(nearbyMissionRef.current);
          } else if (nearbyPortalRef.current) {
            soundEngine.playPortal();
            onPortalRef.current();
          }
        }
      };

      const onKeyUp = (e: KeyboardEvent) => {
        keysRef.current.delete(e.code);
      };

      const onBlur = () => {
        keysRef.current.clear();
        joyRef.current = { x: 0, y: 0 };
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      window.addEventListener("blur", onBlur);
      return () => {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
      };
    }, []);

    // Build Three.js Scene per level / avatar
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer | null = null;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: "high-performance",
        });
      } catch {
        queueMicrotask(() => setWebglError(true));
        return;
      }

      const width = container.clientWidth || window.innerWidth;
      const height = container.clientHeight || window.innerHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const levelInfo = getLevelInfo(level);
      const scene = new THREE.Scene();

      const skyTex = makeSkyGradientTexture(
        levelInfo.skyTopHex,
        levelInfo.skyHorizonHex
      );
      scene.background = skyTex;
      scene.fog = new THREE.Fog(levelInfo.fogHex, 78, 215);

      // Subtle glossy PBR environment map for realistic water, glass, car paint, eyes & gold
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      scene.environmentIntensity = 0.34;

      const camera = new THREE.PerspectiveCamera(56, width / height, 0.25, 320);

      // Three-point warm sunny outdoor illumination
      const hemiLight = new THREE.HemisphereLight(
        "#FFFFFF",
        levelInfo.grassHex,
        0.95
      );
      scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(
        levelInfo.sunHex,
        levelInfo.sunIntensity * 1.08
      );
      sunLight.position.set(42, 64, 34);
      sunLight.castShadow = true;
      const shadowRes = width < 768 ? 1024 : 2048;
      sunLight.shadow.mapSize.set(shadowRes, shadowRes);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 175;
      const sc = 62;
      sunLight.shadow.camera.left = -sc;
      sunLight.shadow.camera.right = sc;
      sunLight.shadow.camera.top = sc;
      sunLight.shadow.camera.bottom = -sc;
      sunLight.shadow.bias = -0.00045;
      scene.add(sunLight);

      // Soft cool sky bounce fill light opposite the sun for rich character sculpting
      const bounceLight = new THREE.DirectionalLight("#BAE6FD", 0.35);
      bounceLight.position.set(-40, 22, -35);
      scene.add(bounceLight);

      // 1. Build 3D Open-World City
      const city = buildCityWorld(levelInfo);
      scene.add(city.group);
      const colliders: ColliderBox[] = city.colliders;

      // 2. Build Player 3D Avatar + Name Plate + Guide Chevron
      const playerGroup = new THREE.Group();
      const playerRig = buildCharacterRig(avatarConfig, {
        withBackpack: true,
        scale: 1.0,
      });
      playerGroup.add(playerRig.root);

      const playerLabel = createFloatingLabelSprite(
        playerName,
        `Kelas ${playerGrade}`,
        "rgba(15, 23, 42, 0.85)",
        "#FACC15"
      );
      playerLabel.sprite.position.set(0, 2.92, 0);
      playerLabel.sprite.scale.set(2.45, 0.74, 1);
      playerGroup.add(playerLabel.sprite);

      // Subtle floating golden guide arrow pointing to nearest uncompleted mission
      const guidePivot = new THREE.Group();
      guidePivot.position.set(0, 3.6, 0);
      const arrowGeo = new THREE.ConeGeometry(0.24, 0.65, 4);
      arrowGeo.rotateX(Math.PI / 2); // Tip points toward +Z
      const arrowMat = new THREE.MeshStandardMaterial({
        color: "#FACC15",
        emissive: "#F59E0B",
        emissiveIntensity: 0.45,
        roughness: 0.3,
      });
      const guideArrow = new THREE.Mesh(arrowGeo, arrowMat);
      guidePivot.add(guideArrow);
      playerGroup.add(guidePivot);

      playerGroup.position.set(
        posRef.current.x,
        posRef.current.y,
        posRef.current.z
      );
      scene.add(playerGroup);

      // 3. Build 10 Level Mission NPCs with GTA-style glowing mission rings & beacons
      const missions = getMissionsForLevel(level);
      const npcList: NpcEntity[] = [];
      const extraDisposables: { dispose: () => void }[] = [
        skyTex,
        envTex,
        pmrem,
        arrowGeo,
        arrowMat,
      ];

      // Cute subtle footstep & jump-landing dust puff particle pool
      const puffGeo = new THREE.SphereGeometry(0.16, 7, 7);
      const puffPool: {
        mesh: THREE.Mesh;
        mat: THREE.MeshBasicMaterial;
        life: number;
        vx: number;
        vy: number;
        vz: number;
      }[] = [];
      extraDisposables.push(puffGeo);
      for (let i = 0; i < 14; i++) {
        const pMat = new THREE.MeshBasicMaterial({
          color: "#F8FAFC",
          transparent: true,
          opacity: 0,
          depthWrite: false,
        });
        extraDisposables.push(pMat);
        const pm = new THREE.Mesh(puffGeo, pMat);
        pm.visible = false;
        scene.add(pm);
        puffPool.push({ mesh: pm, mat: pMat, life: 0, vx: 0, vy: 0, vz: 0 });
      }
      let puffCursor = 0;
      let lastPuffAt = 0;
      const spawnDustPuff = (px: number, pz: number, spread = 0.25) => {
        const p = puffPool[puffCursor % puffPool.length];
        puffCursor++;
        p.life = 1.0;
        p.mesh.visible = true;
        p.mesh.position.set(
          px + (Math.random() - 0.5) * spread,
          0.14,
          pz + (Math.random() - 0.5) * spread
        );
        p.mesh.scale.setScalar(0.6);
        p.vx = (Math.random() - 0.5) * 0.9;
        p.vy = 0.9 + Math.random() * 0.6;
        p.vz = (Math.random() - 0.5) * 0.9;
      };

      const ringGeo = new THREE.RingGeometry(1.15, 1.55, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const beamGeo = new THREE.CylinderGeometry(1.15, 1.35, 9.5, 18, 1, true);
      const markGeo = new THREE.OctahedronGeometry(0.4, 0);
      extraDisposables.push(ringGeo, beamGeo, markGeo);

      for (const m of missions) {
        const isDone = completedSetRef.current.has(m.missionIndex);
        const ng = new THREE.Group();
        ng.position.set(m.position.x, 0, m.position.z);

        const npcAvatarId =
          m.npcGender === "girl"
            ? m.missionIndex % 3 === 0
              ? "girl_3"
              : m.missionIndex % 2 === 0
              ? "girl_2"
              : "girl_1"
            : m.missionIndex % 3 === 0
            ? "boy_3"
            : m.missionIndex % 2 === 0
            ? "boy_2"
            : "boy_1";

        const rig = buildCharacterRig(
          {
            avatarId: npcAvatarId,
            shirtStyle: m.category === "numerasi" ? "jacket" : "hoodie",
            shirtColor: m.npcShirtColor,
            hairColor: m.npcHairColor,
            skinColor: m.npcSkinColor,
            pantsColor: "#1E293B",
          },
          { withBackpack: false, scale: 1.04 }
        );
        rig.root.rotation.y = m.position.rotY;
        ng.add(rig.root);

        const ringColor = isDone
          ? "#22C55E"
          : m.category === "numerasi"
          ? "#F59E0B"
          : "#0EA5E9";
        const ringMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.position.y = 0.08;
        ng.add(ring);

        const beamMat = new THREE.MeshBasicMaterial({
          color: m.category === "numerasi" ? "#FACC15" : "#38BDF8",
          transparent: true,
          opacity: isDone ? 0 : 0.17,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.y = 4.75;
        beam.visible = !isDone;
        ng.add(beam);

        const markMat = new THREE.MeshStandardMaterial({
          color: isDone
            ? "#22C55E"
            : m.category === "numerasi"
            ? "#FACC15"
            : "#38BDF8",
          emissive: isDone
            ? "#16A34A"
            : m.category === "numerasi"
            ? "#D97706"
            : "#0284C7",
          emissiveIntensity: 0.45,
          roughness: 0.25,
        });
        const marker = new THREE.Mesh(markGeo, markMat);
        marker.position.y = 3.55;
        ng.add(marker);

        extraDisposables.push(ringMat, beamMat, markMat);

        const label = createFloatingLabelSprite(
          `#${m.missionIndex} ${m.npcName}`,
          m.category === "numerasi" ? "NUMERASI" : "LITERASI",
          m.category === "numerasi"
            ? "rgba(180, 83, 9, 0.9)"
            : "rgba(3, 105, 161, 0.9)",
          "#FFFFFF"
        );
        label.sprite.position.set(0, 2.95, 0);
        label.sprite.scale.set(2.85, 0.86, 1);
        ng.add(label.sprite);

        scene.add(ng);
        npcList.push({
          mission: m,
          group: ng,
          rig,
          ring,
          beam,
          marker,
          labelDispose: label.dispose,
          completed: isDone,
        });
      }
      npcsRef.current = npcList;

      // 4. Build 12 Gleaming Beveled Bonus Gold Coins with Rim & Star Center
      const coinGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.12, 22);
      coinGeo.rotateX(Math.PI / 2);
      const coinRimGeo = new THREE.TorusGeometry(0.46, 0.065, 8, 22);
      const coinGemGeo = new THREE.OctahedronGeometry(0.18, 0);
      const coinMat = new THREE.MeshStandardMaterial({
        color: "#FACC15",
        emissive: "#D97706",
        emissiveIntensity: 0.32,
        roughness: 0.16,
        metalness: 0.78,
      });
      const coinRimMat = new THREE.MeshStandardMaterial({
        color: "#FEF08A",
        emissive: "#CA8A04",
        emissiveIntensity: 0.25,
        roughness: 0.14,
        metalness: 0.85,
      });
      extraDisposables.push(coinGeo, coinRimGeo, coinGemGeo, coinMat, coinRimMat);

      const coinEntities: BonusCoinEntity[] = [];
      for (const spot of BONUS_COIN_SPOTS) {
        const key = `L${level}_${spot.id}`;
        const already = collectedCoinsSetRef.current.has(key);
        const cm = new THREE.Mesh(coinGeo, coinMat);
        const rim = new THREE.Mesh(coinRimGeo, coinRimMat);
        const gem = new THREE.Mesh(coinGemGeo, coinRimMat);
        gem.scale.set(1, 1, 0.65);
        cm.add(rim, gem);
        cm.position.set(spot.x, 1.2, spot.z);
        cm.visible = !already;
        cm.castShadow = true;
        scene.add(cm);
        coinEntities.push({
          key,
          mesh: cm,
          x: spot.x,
          z: spot.z,
          collected: already,
        });
      }
      bonusCoinsRef.current = coinEntities;

      // Smooth camera target initialization
      const camPos = new THREE.Vector3(
        posRef.current.x,
        posRef.current.y + 5.2,
        posRef.current.z + 10.2
      );
      const camLook = new THREE.Vector3(
        posRef.current.x,
        posRef.current.y + 1.8,
        posRef.current.z - 2
      );
      camera.position.copy(camPos);
      camera.lookAt(camLook);

      const resolveCollision = (nx: number, nz: number): { x: number; z: number } => {
        let rx = THREE.MathUtils.clamp(nx, -56.5, 56.5);
        let rz = THREE.MathUtils.clamp(nz, -56.5, 56.5);
        for (const box of colliders) {
          if (rx > box.minX && rx < box.maxX && rz > box.minZ && rz < box.maxZ) {
            const dL = Math.abs(rx - box.minX);
            const dR = Math.abs(box.maxX - rx);
            const dT = Math.abs(rz - box.minZ);
            const dB = Math.abs(box.maxZ - rz);
            const minD = Math.min(dL, dR, dT, dB);
            if (minD === dL) rx = box.minX;
            else if (minD === dR) rx = box.maxX;
            else if (minD === dT) rz = box.minZ;
            else rz = box.maxZ;
          }
        }
        return { x: rx, z: rz };
      };

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || window.innerWidth;
        const h = container.clientHeight || window.innerHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", handleResize);

      let rafId = 0;
      let lastTime = performance.now();
      let elapsed = 0;
      let lastHudEmit = 0;

      const animate = (now: number) => {
        rafId = requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        city.update(elapsed, dt);

        // Camera keyboard rotation (Q / R)
        const keys = keysRef.current;
        if (!pausedRef.current) {
          if (keys.has("KeyQ")) cameraYawRef.current += 2.0 * dt;
          if (keys.has("KeyR")) cameraYawRef.current -= 2.0 * dt;
        }

        // Gather input vector (joystick + keyboard)
        let inX = joyRef.current.x;
        let inY = joyRef.current.y; // +1 = forward (up)
        if (!pausedRef.current) {
          if (keys.has("KeyW") || keys.has("ArrowUp")) inY += 1;
          if (keys.has("KeyS") || keys.has("ArrowDown")) inY -= 1;
          if (keys.has("KeyA") || keys.has("ArrowLeft")) inX -= 1;
          if (keys.has("KeyD") || keys.has("ArrowRight")) inX += 1;
        } else {
          inX = 0;
          inY = 0;
        }

        const mag = Math.hypot(inX, inY);
        if (mag > 1) {
          inX /= mag;
          inY /= mag;
        }

        const isSprinting =
          !pausedRef.current &&
          mag > 0.15 &&
          (sprintBtnRef.current ||
            keys.has("ShiftLeft") ||
            keys.has("ShiftRight"));

        const moveSpeed = isSprinting ? 14.5 : 8.6;
        let speedRatio = 0;

        if (mag > 0.08 && !pausedRef.current) {
          const yaw = cameraYawRef.current;
          // Camera forward projected on XZ plane
          const fwdX = -Math.sin(yaw);
          const fwdZ = -Math.cos(yaw);
          const rightX = Math.cos(yaw);
          const rightZ = -Math.sin(yaw);

          const moveX = fwdX * inY + rightX * inX;
          const moveZ = fwdZ * inY + rightZ * inX;

          const next = resolveCollision(
            posRef.current.x + moveX * moveSpeed * dt,
            posRef.current.z + moveZ * moveSpeed * dt
          );
          posRef.current.x = next.x;
          posRef.current.z = next.z;

          const targetRot = Math.atan2(moveX, moveZ);
          playerRotYRef.current = lerpAngle(
            playerRotYRef.current,
            targetRot,
            Math.min(1, dt * 13)
          );
          speedRatio = isSprinting ? 1.0 : Math.min(0.75, mag * 0.75);

          if (groundedRef.current) {
            soundEngine.playStep(isSprinting);
            if (isSprinting && now - lastPuffAt > 120) {
              lastPuffAt = now;
              spawnDustPuff(posRef.current.x, posRef.current.z, 0.36);
            }
          }
        }

        // Jump & Gravity + soft landing dust ring
        if (!groundedRef.current || velYRef.current > 0) {
          posRef.current.y += velYRef.current * dt;
          velYRef.current -= 28 * dt;
          if (posRef.current.y <= 0) {
            posRef.current.y = 0;
            velYRef.current = 0;
            groundedRef.current = true;
            for (let k = 0; k < 4; k++) {
              spawnDustPuff(posRef.current.x, posRef.current.z, 0.55);
            }
          }
        }

        // Update dust puff particles
        for (const p of puffPool) {
          if (p.life <= 0) continue;
          p.life -= dt * 2.4;
          if (p.life <= 0) {
            p.mesh.visible = false;
            continue;
          }
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          const sc = 0.65 + (1 - p.life) * 1.15;
          p.mesh.scale.setScalar(sc);
          p.mat.opacity = p.life * 0.45;
        }

        // Apply player transform & animation
        playerGroup.position.set(
          posRef.current.x,
          posRef.current.y,
          posRef.current.z
        );
        playerRig.root.rotation.y = playerRotYRef.current;
        const isCelebrating = now < celebrateUntilRef.current;
        animateCharacterRig(
          playerRig,
          elapsed,
          speedRatio,
          groundedRef.current,
          isCelebrating && speedRatio < 0.05
        );

        // Animate NPCs & find closest interactive NPC + nearest uncompleted NPC
        let closestNpc: MissionDefinition | null = null;
        let closestDist = Infinity;
        let nearestTodo: MissionDefinition | null = null;
        let nearestTodoDist = Infinity;

        for (const npc of npcList) {
          const dx = posRef.current.x - npc.mission.position.x;
          const dz = posRef.current.z - npc.mission.position.z;
          const d = Math.hypot(dx, dz);

          const isClose = d < 6.5;
          if (isClose) {
            const lookAngle = Math.atan2(dx, dz);
            npc.rig.root.rotation.y = lerpAngle(
              npc.rig.root.rotation.y,
              lookAngle,
              dt * 5
            );
          }
          animateCharacterRig(npc.rig, elapsed + npc.mission.missionIndex, 0, true, isClose && !npc.completed);

          // Pulse ring & bob marker
          const pulse = 1 + Math.sin(elapsed * 3.8 + npc.mission.missionIndex) * 0.08;
          npc.ring.scale.setScalar(pulse);
          npc.marker.position.y =
            3.78 + Math.sin(elapsed * 3.2 + npc.mission.missionIndex) * 0.22;
          npc.marker.rotation.y += dt * 2.2;

          if (d < 4.5 && d < closestDist) {
            closestDist = d;
            closestNpc = npc.mission;
          }
          if (!npc.completed && d < nearestTodoDist) {
            nearestTodoDist = d;
            nearestTodo = npc.mission;
          }
        }

        nearbyMissionRef.current = closestNpc;

        // Check Portal proximity
        const portalDist = Math.hypot(
          posRef.current.x - PORTAL_POSITION.x,
          posRef.current.z - PORTAL_POSITION.z
        );
        nearbyPortalRef.current = portalDist < 5.0;

        // Update floating golden guide arrow above player
        if (nearestTodo) {
          guidePivot.visible = true;
          const gdx = nearestTodo.position.x - posRef.current.x;
          const gdz = nearestTodo.position.z - posRef.current.z;
          guidePivot.rotation.y = Math.atan2(gdx, gdz);
          guidePivot.position.y = 3.62 + Math.sin(elapsed * 4.5) * 0.14;
          (guideArrow.material as THREE.MeshStandardMaterial).color.set(
            nearestTodo.category === "numerasi" ? "#FACC15" : "#38BDF8"
          );
        } else {
          guidePivot.visible = false;
        }

        // Animate & collect bonus coins
        for (const bc of coinEntities) {
          if (bc.collected) continue;
          bc.mesh.rotation.y += dt * 3.0;
          bc.mesh.position.y = 1.15 + Math.sin(elapsed * 3.5 + bc.x) * 0.18;
          const d = Math.hypot(posRef.current.x - bc.x, posRef.current.z - bc.z);
          if (d < 1.65) {
            bc.collected = true;
            bc.mesh.visible = false;
            collectedCoinsSetRef.current.add(bc.key);
            soundEngine.playCoin();
            onCoinRef.current(bc.key);
          }
        }

        // Smooth GTA 5 Third-Person Chase Camera
        const targetFov = isSprinting ? 64 : 57;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dt * 6);
          camera.updateProjectionMatrix();
        }

        const camDist = isSprinting ? 9.6 : 7.8;
        const pitch = cameraPitchRef.current;
        const yaw = cameraYawRef.current;
        const horizDist = Math.cos(pitch) * camDist;
        const desiredCamX = posRef.current.x + Math.sin(yaw) * horizDist;
        const desiredCamZ = posRef.current.z + Math.cos(yaw) * horizDist;
        const desiredCamY = Math.max(
          2.1,
          posRef.current.y + 2.0 + Math.sin(pitch) * camDist
        );

        const smooth = Math.min(1, dt * 9.5);
        camPos.x = THREE.MathUtils.lerp(camPos.x, desiredCamX, smooth);
        camPos.y = THREE.MathUtils.lerp(camPos.y, desiredCamY, smooth);
        camPos.z = THREE.MathUtils.lerp(camPos.z, desiredCamZ, smooth);
        camera.position.copy(camPos);

        const desiredLookX = posRef.current.x - Math.sin(yaw) * 1.4;
        const desiredLookY = posRef.current.y + 1.85;
        const desiredLookZ = posRef.current.z - Math.cos(yaw) * 1.4;
        camLook.x = THREE.MathUtils.lerp(camLook.x, desiredLookX, smooth * 1.15);
        camLook.y = THREE.MathUtils.lerp(camLook.y, desiredLookY, smooth * 1.15);
        camLook.z = THREE.MathUtils.lerp(camLook.z, desiredLookZ, smooth * 1.15);
        camera.lookAt(camLook);

        renderer?.render(scene, camera);

        // Emit throttled HUD snapshot (~12 fps)
        if (now - lastHudEmit > 85) {
          lastHudEmit = now;
          let nearestInfo: WorldHudSnapshot["nearestUncompleted"] = null;
          if (nearestTodo) {
            const targetAngle = Math.atan2(
              nearestTodo.position.x - posRef.current.x,
              -(nearestTodo.position.z - posRef.current.z)
            );
            nearestInfo = {
              missionIndex: nearestTodo.missionIndex,
              title: nearestTodo.title,
              landmark: nearestTodo.landmark,
              category: nearestTodo.category,
              distance: Math.round(nearestTodoDist),
              angleDiff: targetAngle,
            };
          }
          onHudRef.current({
            playerX: posRef.current.x,
            playerZ: posRef.current.z,
            playerRotY: playerRotYRef.current,
            cameraYaw: cameraYawRef.current,
            isSprinting,
            isGrounded: groundedRef.current,
            nearbyMission: closestNpc,
            nearbyMissionDistance: closestNpc ? closestDist : 999,
            nearbyPortal: nearbyPortalRef.current,
            nearestUncompleted: nearestInfo,
          });
        }
      };

      // Render 1st frame right away
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);

      return () => {
        cancelAnimationFrame(rafId);
        window.removeEventListener("resize", handleResize);
        city.dispose();
        playerRig.dispose();
        playerLabel.dispose();
        for (const npc of npcList) {
          npc.rig.dispose();
          npc.labelDispose();
        }
        npcsRef.current = [];
        bonusCoinsRef.current = [];
        for (const d of extraDisposables) {
          d.dispose();
        }
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }, [
      level,
      playerName,
      playerGrade,
      avatarConfig.avatarId,
      avatarConfig.shirtStyle,
      avatarConfig.shirtColor,
      avatarConfig.hairColor,
      avatarConfig.skinColor,
      avatarConfig.pantsColor,
      avatarConfig,
    ]);

    // Drag camera orbit handlers (works seamlessly on mobile touch & desktop mouse!)
    const handlePointerDown = (e: React.PointerEvent) => {
      if (pausedRef.current) return;
      if (dragPtrIdRef.current !== null) return;
      soundEngine.unlock();
      dragPtrIdRef.current = e.pointerId;
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (dragPtrIdRef.current !== e.pointerId) return;
      const dx = e.clientX - dragLastRef.current.x;
      const dy = e.clientY - dragLastRef.current.y;
      dragLastRef.current = { x: e.clientX, y: e.clientY };
      cameraYawRef.current -= dx * 0.0065;
      cameraPitchRef.current = THREE.MathUtils.clamp(
        cameraPitchRef.current + dy * 0.004,
        0.14,
        0.72
      );
    };

    const handlePointerUp = (e: React.PointerEvent) => {
      if (dragPtrIdRef.current === e.pointerId) {
        dragPtrIdRef.current = null;
      }
    };

    if (webglError) {
      return (
        <div className="relative flex h-full w-full items-center justify-center bg-sky-200 p-6 text-center">
          <Image
            src="/images/city-backdrop.png"
            alt="Kota Pintar"
            fill
            className="object-cover opacity-50"
          />
          <div className="relative z-10 max-w-md rounded-3xl border-4 border-white bg-white/95 p-6 shadow-xl">
            <p className="text-4xl">🏙️</p>
            <h2 className="mt-2 text-xl font-black text-slate-900">
              Mode Peta Misi Aktif
            </h2>
            <p className="mt-1 text-sm font-bold text-slate-600">
              Perangkat ini belum mengaktifkan WebGL 3D. Kamu tetap bisa
              menyelesaikan semua 60 misi lewat tombol <strong>Daftar Misi</strong>!
            </p>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="h-full w-full touch-none select-none cursor-grab active:cursor-grabbing"
      />
    );
  }
);

export default GameWorldCanvas;
