"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { getLevelInfo } from "@/data/levels";
import { buildCityWorld } from "@/game/cityBuilder";

interface CityPreviewCanvasProps {
  level?: number;
}

export default function CityPreviewCanvas({ level = 1 }: CityPreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      return;
    }

    const levelInfo = getLevelInfo(level);
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = false;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(levelInfo.skyHorizonHex);
    scene.fog = new THREE.Fog(levelInfo.fogHex, 68, 195);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.05).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.28;

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 280);

    const hemi = new THREE.HemisphereLight("#FFFFFF", levelInfo.grassHex, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(levelInfo.sunHex, levelInfo.sunIntensity);
    sun.position.set(42, 62, 30);
    scene.add(sun);

    const city = buildCityWorld(levelInfo);
    scene.add(city.group);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      city.update(elapsed, dt);

      const angle = elapsed * 0.1 + 0.48;
      const radius = 38;
      camera.position.set(
        Math.sin(angle) * radius,
        16.5 + Math.sin(elapsed * 0.32) * 1.8,
        Math.cos(angle) * radius
      );
      camera.lookAt(0, 3.0, -5);

      renderer?.render(scene, camera);
    };

    city.update(0, 0.016);
    camera.position.set(18, 16.5, 34);
    camera.lookAt(0, 3.0, -5);
    renderer.render(scene, camera);

    const readyTimer = window.setTimeout(() => setWebglReady(true), 30);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.clearTimeout(readyTimer);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      city.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [level]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-sky-300">
      <Image
        src="/images/city-backdrop.png"
        alt="Kota Pintar 3D"
        fill
        priority
        className={`object-cover transition-opacity duration-700 ${
          webglReady ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        ref={containerRef}
        className={`absolute inset-0 transition-opacity duration-700 ${
          webglReady ? "opacity-100" : "opacity-0"
        }`}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-400/15 via-transparent to-emerald-950/20" />
    </div>
  );
}
