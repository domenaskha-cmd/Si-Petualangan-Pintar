"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import InlineAvatar from "./InlineAvatar";
import { ScanFace, PersonStanding, MoveHorizontal } from "lucide-react";
import { getAvatarPreset } from "@/data/avatars";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { AvatarConfig } from "@/types/game";
import {
  animateCharacterRig,
  buildCharacterRig,
  type CharacterRig,
} from "@/game/avatarBuilder";

interface AvatarPreviewCanvasProps {
  config: AvatarConfig;
  playerName: string;
  spinTrigger?: number;
  jumpTrigger?: number;
}

export default function AvatarPreviewCanvas({
  config,
  playerName,
  spinTrigger = 0,
  jumpTrigger = 0,
}: AvatarPreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const yawRef = useRef(0.18);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const jumpVelRef = useRef(0);
  const jumpYRef = useRef(0);
  const waveUntilRef = useRef(0);
  const [fallback, setFallback] = useState(false);
  const [closeUp, setCloseUp] = useState(false);
  const closeUpRef = useRef(false);

  useEffect(() => {
    closeUpRef.current = closeUp;
  }, [closeUp]);

  // Spin / wave burst on avatar change
  useEffect(() => {
    if (spinTrigger > 0) {
      waveUntilRef.current = performance.now() + 1600;
    }
  }, [spinTrigger]);

  useEffect(() => {
    if (jumpTrigger > 0 && jumpYRef.current <= 0.05) {
      jumpVelRef.current = 6.2;
      waveUntilRef.current = performance.now() + 1400;
    }
  }, [jumpTrigger]);

  // Setup renderer & sunlit Pixar studio turntable stage once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || fallback) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setFallback(true));
      return;
    }

    const lostContext = (event: Event) => { event.preventDefault(); setFallback(true); };
    renderer.domElement.addEventListener("webglcontextlost", lostContext);
    const w = container.clientWidth || 360;
    const h = container.clientHeight || 360;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Subtle soft studio reflections for lifelike glossy eyes, hair sheen & gold trims
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    const envTex = environment.texture;
    room.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.42;

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 60);
    const camPos = new THREE.Vector3(0, 1.85, 4.45);
    const camTarget = new THREE.Vector3(0, 1.15, 0);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    // Three-point warm sunny Pixar portrait lighting
    const hemi = new THREE.HemisphereLight("#FFFFFF", "#A7F3D0", 0.95);
    scene.add(hemi);

    const key = new THREE.DirectionalLight("#FFF7E6", 1.65);
    key.position.set(3.8, 6.8, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    const sc = 2.6;
    key.shadow.camera.left = -sc;
    key.shadow.camera.right = sc;
    key.shadow.camera.top = sc;
    key.shadow.camera.bottom = -sc;
    scene.add(key);

    const fill = new THREE.DirectionalLight("#BAE6FD", 0.65);
    fill.position.set(-4.5, 3.0, 3.0);
    scene.add(fill);

    const rim = new THREE.DirectionalLight("#FDE68A", 0.85);
    rim.position.set(-2.5, 4.8, -5.0);
    scene.add(rim);

    // ---- Rich Garden Turntable Podium ----
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const podiumGroup = new THREE.Group();

    // Lower golden-wood bevel rim
    const base = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.52, 1.72, 0.34, 36)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#F59E0B",
          roughness: 0.32,
          metalness: 0.22,
        })
      )
    );
    base.position.y = -0.17;
    base.receiveShadow = true;
    podiumGroup.add(base);

    // White marble inner stage top
    const top = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.22, 1.24, 0.08, 36)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: "#FFFFFF",
          roughness: 0.38,
          clearcoat: 0.35,
        })
      )
    );
    top.position.y = 0.01;
    top.receiveShadow = true;
    podiumGroup.add(top);

    // Soft grassy ring collar around marble disc
    const grassRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.36, 0.14, 12, 36)),
      track(
        new THREE.MeshStandardMaterial({
          color: "#4ADE80",
          roughness: 0.82,
        })
      )
    );
    grassRing.rotation.x = Math.PI / 2;
    grassRing.scale.set(1, 1, 0.45);
    grassRing.position.y = 0.02;
    grassRing.receiveShadow = true;
    podiumGroup.add(grassRing);

    // Tiny decorative colorful blossoms tucked around podium edge
    const bloomCols = ["#F43F5E", "#FACC15", "#38BDF8", "#EC4899", "#A855F7", "#FFFFFF"];
    const bloomGeo = track(new THREE.SphereGeometry(0.085, 8, 8));
    const leafGeo = track(new THREE.SphereGeometry(0.11, 8, 8));
    const leafMat = track(new THREE.MeshStandardMaterial({ color: "#16A34A", roughness: 0.78 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      const r = 1.38;
      const lf = new THREE.Mesh(leafGeo, leafMat);
      lf.scale.set(1.2, 0.55, 1.2);
      lf.position.set(Math.cos(a) * r, 0.07, Math.sin(a) * r);
      const bl = new THREE.Mesh(
        bloomGeo,
        track(
          new THREE.MeshStandardMaterial({
            color: bloomCols[i % bloomCols.length],
            roughness: 0.4,
          })
        )
      );
      bl.position.set(Math.cos(a) * r, 0.14, Math.sin(a) * r);
      podiumGroup.add(lf, bl);
    }

    // Floating background sparkle orbs
    const orbGeo = track(new THREE.OctahedronGeometry(0.095, 0));
    const miniStars: { mesh: THREE.Mesh; baseY: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        orbGeo,
        track(
          new THREE.MeshStandardMaterial({
            color: bloomCols[i % bloomCols.length],
            emissive: bloomCols[i % bloomCols.length],
            emissiveIntensity: 0.25,
            roughness: 0.25,
            metalness: 0.35,
          })
        )
      );
      const angle = (i / 6) * Math.PI * 2;
      const r = 1.72 + (i % 2) * 0.25;
      const baseY = 0.75 + (i % 3) * 0.58;
      m.position.set(Math.cos(angle) * r, baseY, Math.sin(angle) * r - 0.9);
      scene.add(m);
      miniStars.push({ mesh: m, baseY });
    }

    scene.add(podiumGroup);

    const handleResize = () => {
      if (!container || !renderer) return;
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      if (!draggingRef.current && !closeUpRef.current) {
        yawRef.current += dt * 0.10;
      } else if (!draggingRef.current && closeUpRef.current) {
        // Gently center face when zoomed in!
        yawRef.current = THREE.MathUtils.lerp(
          yawRef.current,
          Math.sin(elapsed * 0.6) * 0.24,
          dt * 3
        );
      }

      // Smooth camera transition between full-body and portrait close-up
      const wantPosY = closeUpRef.current ? 1.98 : 1.72;
      const wantPosZ = closeUpRef.current ? 2.65 : 5.1;
      const wantLookY = closeUpRef.current ? 2.08 : 1.24;
      camPos.y = THREE.MathUtils.lerp(camPos.y, wantPosY, dt * 6);
      camPos.z = THREE.MathUtils.lerp(camPos.z, wantPosZ, dt * 6);
      camTarget.y = THREE.MathUtils.lerp(camTarget.y, wantLookY, dt * 6);
      camera.position.copy(camPos);
      camera.lookAt(camTarget);

      // Joyful bounce physics
      if (jumpYRef.current > 0 || jumpVelRef.current > 0) {
        jumpYRef.current += jumpVelRef.current * dt;
        jumpVelRef.current -= 18 * dt;
        if (jumpYRef.current <= 0) {
          jumpYRef.current = 0;
          jumpVelRef.current = 0;
        }
      }

      const rig = rigRef.current;
      if (rig) {
        rig.root.rotation.y = yawRef.current;
        rig.root.position.y = 0.05 + jumpYRef.current;
        const waving = now < waveUntilRef.current && jumpYRef.current <= 0.02;
        animateCharacterRig(rig, elapsed, 0, jumpYRef.current <= 0.02, waving);
      }

      miniStars.forEach((s, idx) => {
        s.mesh.position.y = s.baseY + Math.sin(elapsed * 2.1 + idx) * 0.14;
        s.mesh.rotation.y += dt * 1.6;
        s.mesh.rotation.x += dt * 0.9;
      });

      renderer?.render(scene, camera);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (rigRef.current) {
        scene.remove(rigRef.current.root);
        rigRef.current.dispose();
        rigRef.current = null;
      }
      for (const d of disposables) d.dispose();
      sceneRef.current = null;
      environment.dispose();
      pmrem.dispose();
      renderer?.domElement.removeEventListener("webglcontextlost", lostContext);
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
    };
  }, [fallback]);

  // Rebuild sculpted character mesh whenever AvatarConfig changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
      rigRef.current = null;
    }

    const rig = buildCharacterRig(config, { withBackpack: true, scale: 1.06 });
    rig.root.position.y = 0.05;
    rig.root.rotation.y = yawRef.current;
    scene.add(rig.root);
    rigRef.current = rig;
    yawRef.current = 0.12;
  }, [
    config.avatarId,
    config.shirtStyle,
    config.shirtColor,
    config.hairColor,
    config.skinColor,
    config.pantsColor,
    config,
  ]);

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    yawRef.current += dx * 0.014;
  };

  const onPointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      className="relative h-full w-full select-none touch-none cursor-grab active:cursor-grabbing"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {!fallback && <><span className="model-name">{playerName}</span>
      <button type="button" className="model-corner" onPointerDown={e=>e.stopPropagation()} onClick={()=>setCloseUp(v=>!v)} aria-pressed={closeUp}>
        {closeUp ? <PersonStanding size={14}/> : <ScanFace size={14}/>} {closeUp ? "Seluruh badan" : "Lihat wajah"}
      </button></>}
      {fallback ? <div className="preview-unavailable" style={{background:getAvatarPreset(config.avatarId).backdrop}}>
        <InlineAvatar id={config.avatarId} config={config} className="fallback-vector"/>
        <p className="model-error-note">Mode vektor aktif. Seluruh karakter dan warna pilihanmu tetap ditampilkan.</p>
      </div> : <><div ref={containerRef} className="h-full w-full"/>
        <span className="model-tip"><MoveHorizontal size={12}/> Geser untuk memutar</span></>}
    </div>
  );
}
