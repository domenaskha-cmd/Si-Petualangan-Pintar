import * as THREE from "three";

function configureRepeat(
  tex: THREE.CanvasTexture,
  rx: number,
  ry: number,
  isColor = true
): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Deterministic pseudo-random helper so textures stay crisp & consistent
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGrassTexture(
  baseHex: string,
  altHex: string,
  repeatX = 24,
  repeatY = 24
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Subtle sunlit park mowing bands
    ctx.fillStyle = altHex;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, size / 2, size);
    ctx.globalAlpha = 0.14;
    ctx.fillRect(0, 0, size, size / 2);
    ctx.globalAlpha = 1;

    const rand = mulberry32(101);

    // Soft organic tonal patches
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(15,60,20,0.08)";
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 8 + rand() * 20, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine grass blade strokes
    for (let i = 0; i < 520; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 4 + rand() * 7;
      ctx.strokeStyle =
        rand() > 0.45 ? "rgba(255,255,220,0.16)" : "rgba(10,55,20,0.18)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 4, y - len);
      ctx.stroke();
    }

    // Tiny cheerful park clover / wildflower specks
    const flowerCols = ["#FFFFFF", "#FEF08A", "#FBCFE8"];
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = flowerCols[i % flowerCols.length];
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(rand() * size, rand() * size, 1.5 + rand() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createAsphaltTexture(
  repeatX = 1,
  repeatY = 12
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#334155";
    ctx.fillRect(0, 0, size, size);

    // Subtle tire wear tracks along left and right lanes
    ctx.fillStyle = "rgba(15,23,42,0.18)";
    ctx.fillRect(42, 0, 44, size);
    ctx.fillRect(170, 0, 44, size);

    // Fine mineral aggregate speckles
    const rand = mulberry32(404);
    for (let i = 0; i < 2400; i++) {
      const bright = rand() > 0.5;
      ctx.fillStyle = bright
        ? `rgba(226,232,240,${0.04 + rand() * 0.08})`
        : `rgba(15,23,42,${0.08 + rand() * 0.14})`;
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }

    // Crisp outer road edge safety lines
    ctx.fillStyle = "rgba(248,250,252,0.85)";
    ctx.fillRect(10, 0, 7, size);
    ctx.fillRect(size - 17, 0, 7, size);
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createSidewalkTileTexture(
  baseHex = "#E2E8F0",
  groutHex = "#CBD5E1",
  repeatX = 4,
  repeatY = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, size, size);

    const cols = 4;
    const rows = 4;
    const cw = size / cols;
    const ch = size / rows;
    const rand = mulberry32(77);

    for (let r = 0; r < rows; r++) {
      const stagger = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + stagger;
        const y = r * ch;
        ctx.fillStyle = baseHex;
        ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        // Subtle warm/cool variation per stone tile
        const shade = (rand() - 0.5) * 0.08;
        ctx.fillStyle =
          shade > 0
            ? `rgba(255,255,255,${shade})`
            : `rgba(30,41,59,${-shade})`;
        ctx.fillRect(x + 2, y + 2, cw - 4, ch - 4);
        // Soft top-left highlight bevel
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.fillRect(x + 2, y + 2, cw - 4, 2);
      }
    }
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createPlazaMosaicTexture(warmHex: string): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = warmHex;
    ctx.fillRect(0, 0, size, size);

    // Concentric stone rings
    const rings = [
      { r: 248, col: "#E2E8F0" },
      { r: 230, col: warmHex },
      { r: 192, col: "#FFFBEB" },
      { r: 158, col: warmHex },
      { r: 118, col: "#F8FAFC" },
    ];
    for (const rg of rings) {
      ctx.fillStyle = rg.col;
      ctx.beginPath();
      ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.45)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Radial cobblestone lines
    ctx.strokeStyle = "rgba(120,113,108,0.26)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80);
      ctx.lineTo(cx + Math.cos(a) * 248, cy + Math.sin(a) * 248);
      ctx.stroke();
    }

    // Cheerful 8-point compass rose inlay
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? "#F59E0B" : "#38BDF8";
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, -188);
      ctx.lineTo(18, -120);
      ctx.lineTo(0, -108);
      ctx.lineTo(-18, -120);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createRoofTileTexture(
  baseHex: string,
  darkHex: string,
  repeatX = 6,
  repeatY = 4
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = darkHex;
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 8;
    const rh = size / rows;
    const cw = size / cols;

    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const offset = r % 2 === 0 ? 0 : cw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + offset;
        const grad = ctx.createLinearGradient(x, y, x + cw, y);
        grad.addColorStop(0, darkHex);
        grad.addColorStop(0.45, baseHex);
        grad.addColorStop(0.65, "rgba(255,255,255,0.22)");
        grad.addColorStop(1, darkHex);

        ctx.fillStyle = baseHex;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cw - 2, rh - 1, [2, 2, 10, 10]);
        ctx.fill();

        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.roundRect(x + 1, y + 1, cw - 2, rh - 1, [2, 2, 10, 10]);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Shadow lip under tile
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.fillRect(x + 1, y + rh - 3, cw - 2, 3);
      }
    }
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createWaterTexture(
  deepHex = "#0EA5E9",
  lightHex = "#38BDF8",
  repeatX = 18,
  repeatY = 18
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, deepHex);
    grad.addColorStop(0.5, lightHex);
    grad.addColorStop(1, deepHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Stylized sunlit caustic wave ribbons
    ctx.strokeStyle = "rgba(224,242,254,0.42)";
    ctx.lineCap = "round";
    for (let row = 0; row < 8; row++) {
      const y = row * 32 + 16;
      ctx.lineWidth = row % 2 === 0 ? 4 : 2.5;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const wy = y + Math.sin((x / size) * Math.PI * 4 + row * 1.1) * 7;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Subtle specular sparkles
    const rand = mulberry32(909);
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.ellipse(
        rand() * size,
        rand() * size,
        5 + rand() * 8,
        1.8,
        0.15,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createWoodTexture(
  baseHex = "#B45309",
  grainHex = "#78350F",
  repeatX = 2,
  repeatY = 2
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = grainHex;
    ctx.globalAlpha = 0.35;
    for (let y = 4; y < size; y += 8) {
      ctx.lineWidth = y % 32 === 4 ? 2.5 : 1;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(42, y + 3, 86, y - 3, size, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createSandTexture(repeatX = 16, repeatY = 16): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#FDE68A";
    ctx.fillRect(0, 0, size, size);
    const rand = mulberry32(312);
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle =
        rand() > 0.5 ? "rgba(217,119,6,0.12)" : "rgba(255,255,255,0.22)";
      ctx.fillRect(rand() * size, rand() * size, 2, 2);
    }
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), repeatX, repeatY);
}

export function createFacadeTexture(options: {
  wallHex: string;
  trimHex?: string;
  windowHex?: string;
  accentHex?: string;
  cols: number;
  rows: number;
  withPlinth?: boolean;
  withCurtains?: boolean;
  withFlowerBoxes?: boolean;
}): THREE.CanvasTexture {
  const {
    wallHex,
    trimHex = "#FFFFFF",
    windowHex = "#7DD3FC",
    accentHex = "#CBD5E1",
    cols,
    rows,
    withPlinth = true,
    withCurtains = true,
    withFlowerBoxes = false,
  } = options;

  const w = 512;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base warm stucco gradient (slightly darker near bottom ground shadow)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, wallHex);
    wallGrad.addColorStop(0.88, wallHex);
    wallGrad.addColorStop(1, "rgba(0,0,0,0.08)");
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, w, h);

    // Fine plaster texture specks
    const rand = mulberry32(cols * 31 + rows * 17);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle =
        rand() > 0.5 ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.04)";
      ctx.fillRect(rand() * w, rand() * h, 3, 3);
    }

    // Subtle decorative horizontal belt molding per floor
    const floorH = (withPlinth ? h - 56 : h) / rows;
    for (let r = 1; r < rows; r++) {
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, r * floorH - 5, w, 10);
      ctx.fillStyle = "rgba(15,23,42,0.12)";
      ctx.fillRect(0, r * floorH + 5, w, 5);
    }

    // Stone base plinth at ground level
    if (withPlinth) {
      ctx.fillStyle = "#CBD5E1";
      ctx.fillRect(0, h - 54, w, 54);
      ctx.fillStyle = "#94A3B8";
      ctx.fillRect(0, h - 56, w, 6);
      ctx.strokeStyle = "rgba(71,85,105,0.28)";
      ctx.lineWidth = 2;
      for (let bx = 0; bx < w; bx += 64) {
        ctx.strokeRect(bx, h - 50, 64, 24);
        ctx.strokeRect(bx + 32, h - 26, 64, 26);
      }
    }

    // Top cornice highlight
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(0, 0, w, 14);
    ctx.globalAlpha = 1;

    // Multi-pane detailed realistic windows
    const padX = Math.max(26, w / (cols * 3.8));
    const winW = (w - padX * (cols + 1)) / cols;
    const winH = floorH * 0.58;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = padX + c * (winW + padX);
        const wy = r * floorH + floorH * 0.2;

        // Outer soft drop shadow
        ctx.fillStyle = "rgba(15,23,42,0.16)";
        ctx.beginPath();
        ctx.roundRect(wx - 4, wy + 2, winW + 8, winH + 10, 8);
        ctx.fill();

        // Crisp white wooden frame
        ctx.fillStyle = trimHex;
        ctx.beginPath();
        ctx.roundRect(wx - 6, wy - 6, winW + 12, winH + 12, 8);
        ctx.fill();

        // Glass gradient reflecting sunny sky
        const glassGrad = ctx.createLinearGradient(wx, wy, wx, wy + winH);
        glassGrad.addColorStop(0, "#38BDF8");
        glassGrad.addColorStop(0.5, windowHex);
        glassGrad.addColorStop(1, "#E0F2FE");
        ctx.fillStyle = glassGrad;
        ctx.fillRect(wx, wy, winW, winH);

        // Warm subtle curtains inside
        if (withCurtains) {
          ctx.fillStyle = "rgba(255,251,235,0.68)";
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + winW * 0.26, wy);
          ctx.quadraticCurveTo(wx + winW * 0.14, wy + winH * 0.6, wx, wy + winH);
          ctx.closePath();
          ctx.fill();

          ctx.beginPath();
          ctx.moveTo(wx + winW, wy);
          ctx.lineTo(wx + winW * 0.74, wy);
          ctx.quadraticCurveTo(
            wx + winW * 0.86,
            wy + winH * 0.6,
            wx + winW,
            wy + winH
          );
          ctx.closePath();
          ctx.fill();
        }

        // Diagonal glass reflection shine
        ctx.fillStyle = "rgba(255,255,255,0.38)";
        ctx.beginPath();
        ctx.moveTo(wx + winW * 0.12, wy);
        ctx.lineTo(wx + winW * 0.42, wy);
        ctx.lineTo(wx, wy + winH * 0.55);
        ctx.lineTo(wx, wy + winH * 0.22);
        ctx.closePath();
        ctx.fill();

        // Cross mullion bars
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx + winW / 2 - 3, wy, 6, winH);
        ctx.fillRect(wx, wy + winH * 0.52 - 3, winW, 6);

        // Window sill ledge
        ctx.fillStyle = "#F8FAFC";
        ctx.fillRect(wx - 10, wy + winH + 4, winW + 20, 10);
        ctx.fillStyle = "rgba(15,23,42,0.18)";
        ctx.fillRect(wx - 8, wy + winH + 14, winW + 16, 4);

        // Optional cute terracotta window flower box
        if (withFlowerBoxes) {
          ctx.fillStyle = "#C2410C";
          ctx.fillRect(wx + 2, wy + winH - 2, winW - 4, 14);
          ctx.fillStyle = "#16A34A";
          for (let f = 0; f < 5; f++) {
            const fx = wx + 8 + ((winW - 16) * f) / 4;
            ctx.beginPath();
            ctx.arc(fx, wy + winH - 5, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          const bCols = ["#F43F5E", "#FACC15", "#EC4899", "#FFFFFF"];
          for (let f = 0; f < 4; f++) {
            const fx = wx + 12 + ((winW - 24) * f) / 3;
            ctx.fillStyle = bCols[(f + c + r) % bCols.length];
            ctx.beginPath();
            ctx.arc(fx, wy + winH - 8, 4.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    // Subtle ground ambient occlusion shadow
    ctx.fillStyle = wallGrad;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createSkyDomeTexture(
  topHex: string,
  horizonHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, topHex);
    grad.addColorStop(0.36, topHex);
    grad.addColorStop(0.54, horizonHex);
    grad.addColorStop(0.62, "#FFFBEB");
    grad.addColorStop(1.0, horizonHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle distant wispy horizon clouds painted into the dome
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    for (let i = 0; i < 16; i++) {
      const cx = (i / 16) * 512 + (i % 2) * 14;
      const cy = 248 + Math.sin(i * 1.9) * 14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 42 + (i % 3) * 16, 10 + (i % 2) * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFabricTexture(baseHex: string): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let y = 0; y < size; y += 4) {
      ctx.fillRect(0, y, size, 1);
    }
    ctx.fillStyle = "rgba(15,23,42,0.04)";
    for (let x = 0; x < size; x += 4) {
      ctx.fillRect(x, 0, 1, size);
    }
  }

  return configureRepeat(new THREE.CanvasTexture(canvas), 4, 4);
}
