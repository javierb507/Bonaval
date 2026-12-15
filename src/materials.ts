import * as THREE from 'three';

export interface BonavalMaterials {
  ashlar: THREE.MeshStandardMaterial;
  ashlarTrim: THREE.MeshStandardMaterial;
  ashlarRuins: THREE.MeshStandardMaterial;
  ashlarSouthWeathered: THREE.MeshStandardMaterial;
  ashlarNorthMossy: THREE.MeshStandardMaterial;
  rubble: THREE.MeshStandardMaterial;
  vaultPlaster: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  flagstone: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  gravel: THREE.MeshStandardMaterial;
  msiScientific: THREE.ShaderMaterial;
  allArchitectural: THREE.Material[];
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Converts a grayscale heightmap canvas into a true tangent-space RGB Normal Map using a Sobel filter.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = w;
  normalCanvas.height = h;
  const dstCtx = normalCanvas.getContext('2d')!;
  const dstImg = dstCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return srcData[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  dstCtx.putImageData(dstImg, 0, 0);
  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Carves an authentic medieval Cistercian stonecutter mark (marca de cantero de Bonaval)
 * into both the albedo canvas and the heightmap canvas (so the Sobel normalMap renders real chisel depth).
 */
function drawStonecutterMark(
  ctx: CanvasRenderingContext2D,
  hCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  s: number,
  kind: number
): void {
  const strokeMark = (target: CanvasRenderingContext2D, color: string, width: number) => {
    target.save();
    target.strokeStyle = color;
    target.lineWidth = width;
    target.lineCap = 'round';
    target.lineJoin = 'round';
    target.beginPath();

    switch (kind % 7) {
      case 0: // Arrow / flecha de cantero
        target.moveTo(cx, cy + s);
        target.lineTo(cx, cy - s);
        target.moveTo(cx - s * 0.55, cy - s * 0.35);
        target.lineTo(cx, cy - s);
        target.lineTo(cx + s * 0.55, cy - s * 0.35);
        break;
      case 1: // Hourglass / reloj de arena (doble triángulo)
        target.moveTo(cx - s * 0.65, cy - s * 0.75);
        target.lineTo(cx + s * 0.65, cy - s * 0.75);
        target.lineTo(cx - s * 0.65, cy + s * 0.75);
        target.lineTo(cx + s * 0.65, cy + s * 0.75);
        target.closePath();
        break;
      case 2: // Cross potent / cruz patada cisterciense
        target.moveTo(cx, cy - s * 0.85);
        target.lineTo(cx, cy + s * 0.85);
        target.moveTo(cx - s * 0.8, cy);
        target.lineTo(cx + s * 0.8, cy);
        target.moveTo(cx - s * 0.35, cy - s * 0.85);
        target.lineTo(cx + s * 0.35, cy - s * 0.85);
        break;
      case 3: // Mason's square / escuadra + barra
        target.moveTo(cx - s * 0.6, cy - s * 0.8);
        target.lineTo(cx - s * 0.6, cy + s * 0.7);
        target.lineTo(cx + s * 0.75, cy + s * 0.7);
        target.moveTo(cx - s * 0.6, cy);
        target.lineTo(cx + s * 0.35, cy - s * 0.5);
        break;
      case 4: // Delta / triángulo con ápice
        target.moveTo(cx, cy - s * 0.85);
        target.lineTo(cx + s * 0.75, cy + s * 0.65);
        target.lineTo(cx - s * 0.75, cy + s * 0.65);
        target.closePath();
        break;
      case 5: // Medieval M / zig-zag ligature
        target.moveTo(cx - s * 0.75, cy + s * 0.65);
        target.lineTo(cx - s * 0.45, cy - s * 0.7);
        target.lineTo(cx, cy + s * 0.2);
        target.lineTo(cx + s * 0.45, cy - s * 0.7);
        target.lineTo(cx + s * 0.75, cy + s * 0.65);
        break;
      default: // Chi-Rho / P-bar mark
        target.moveTo(cx - s * 0.25, cy + s * 0.85);
        target.lineTo(cx - s * 0.25, cy - s * 0.85);
        target.lineTo(cx + s * 0.55, cy - s * 0.45);
        target.lineTo(cx - s * 0.25, cy - s * 0.05);
        break;
    }

    target.stroke();
    target.restore();
  };

  // Subtle darkened chisel groove on color map + deep carved groove on heightmap
  strokeMark(ctx, 'rgba(62, 54, 42, 0.46)', 1.8);
  strokeMark(hCtx, '#3a3a3a', 2.4);
}

function createAshlarTextures(
  seed: number,
  weathering: number,
  mossAmount: number,
  repeatX: number,
  repeatY: number,
  saltEfflorescence = 0
): {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = size;
  aoCanvas.height = size;
  const aoCtx = aoCanvas.getContext('2d')!;

  const rand = seededRandom(seed);

  // Recessed lime mortar bed
  ctx.fillStyle = '#6c6457';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#181818';
  hCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f2f2f2';
  rCtx.fillRect(0, 0, size, size);
  aoCtx.fillStyle = '#484848';
  aoCtx.fillRect(0, 0, size, size);

  const rows = 8;
  const rowH = size / rows;
  const mortar = 4;

  for (let row = 0; row < rows; row++) {
    const y = row * rowH;
    const cols = 4;
    const colW = size / cols;
    const offset = row % 2 === 0 ? 0 : colW * 0.5;

    for (let col = -1; col <= cols; col++) {
      const x = col * colW + offset;
      const w = colW - mortar;
      const h = rowH - mortar;

      // Golden-grey Castilian limestone of Guadalajara
      const tone = (rand() - 0.5) * 26;
      const warm = (rand() - 0.35) * 16;
      const r = Math.min(238, Math.max(132, 198 + tone + warm - weathering * 15));
      const g = Math.min(226, Math.max(125, 185 + tone + warm * 0.65 - weathering * 15));
      const b = Math.min(206, Math.max(108, 160 + tone - weathering * 17));

      ctx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
      ctx.fillRect(x + mortar * 0.5, y + mortar * 0.5, w, h);

      // Subtle bevel edge lighting on each stone block
      ctx.strokeStyle = `rgba(250, 240, 222, 0.16)`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + mortar * 0.5 + 1, y + mortar * 0.5 + 1, w - 2, h - 2);

      // Stone pores, chisel marks & sedimentary veining
      for (let i = 0; i < 85; i++) {
        const sx = x + mortar + rand() * (w - 4);
        const sy = y + mortar + rand() * (h - 4);
        const sw = 1 + rand() * 6;
        const sh = 1 + rand() * 3;
        const delta = (rand() - 0.5) * 34;
        ctx.fillStyle = `rgba(${delta > 0 ? 248 : 48}, ${delta > 0 ? 238 : 42}, ${delta > 0 ? 220 : 34}, ${0.06 + rand() * 0.11})`;
        ctx.fillRect(sx, sy, sw, sh);
      }

      // Heightmap: bevelled block face with subtle surface noise
      const bv = Math.min(242, Math.max(150, 200 + (rand() - 0.5) * 38));
      hCtx.fillStyle = `rgb(${(bv * 0.65) | 0}, ${(bv * 0.65) | 0}, ${(bv * 0.65) | 0})`;
      hCtx.fillRect(x + mortar * 0.5, y + mortar * 0.5, w, h);
      hCtx.fillStyle = `rgb(${bv | 0}, ${bv | 0}, ${bv | 0})`;
      hCtx.fillRect(x + mortar * 0.5 + 2, y + mortar * 0.5 + 2, w - 4, h - 4);

      for (let i = 0; i < 35; i++) {
        const sx = x + mortar + rand() * (w - 4);
        const sy = y + mortar + rand() * (h - 4);
        const nv = Math.min(255, Math.max(90, bv + (rand() - 0.5) * 44));
        hCtx.fillStyle = `rgb(${nv | 0}, ${nv | 0}, ${nv | 0})`;
        hCtx.fillRect(sx, sy, 2 + rand() * 4, 2 + rand() * 3);
      }

      // Roughness per block
      const rv = Math.min(245, Math.max(155, 205 + (rand() - 0.5) * 34));
      rCtx.fillStyle = `rgb(${rv | 0}, ${rv | 0}, ${rv | 0})`;
      rCtx.fillRect(x + mortar * 0.5, y + mortar * 0.5, w, h);

      // Ambient occlusion: soft edge falloff around each block's mortar seam
      aoCtx.fillStyle = '#c8c8c8';
      aoCtx.fillRect(x + mortar * 0.5, y + mortar * 0.5, w, h);
      aoCtx.fillStyle = '#ffffff';
      aoCtx.fillRect(x + mortar * 0.5 + 3, y + mortar * 0.5 + 3, w - 6, h - 6);

      // Carve authentic medieval stonecutter mark (marca de cantero) on ~18% of blocks
      if (rand() < 0.18 && col >= 0 && col < cols) {
        const mx = x + mortar * 0.5 + w * (0.3 + rand() * 0.4);
        const my = y + mortar * 0.5 + h * (0.35 + rand() * 0.3);
        drawStonecutterMark(ctx, hCtx, mx, my, 7 + rand() * 4, Math.floor(rand() * 7));
      }
    }
  }

  // Vertical rain-wash weathering streaks
  if (weathering > 0) {
    for (let i = 0; i < 45 * weathering; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sw = 6 + rand() * 24;
      const sh = 45 + rand() * 160;
      const grad = ctx.createLinearGradient(sx, sy, sx, sy + sh);
      grad.addColorStop(0, `rgba(54, 48, 40, ${0.16 * weathering})`);
      grad.addColorStop(1, 'rgba(54, 48, 40, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(sx, sy, sw, sh);
    }
  }

  // Sierra Norte golden ochre lichen & green moss in ruins
  if (mossAmount > 0) {
    for (let i = 0; i < 65 * mossAmount; i++) {
      const mx = rand() * size;
      const my = rand() * size;
      const mr = 4 + rand() * 20;
      const isOchreLichen = rand() > 0.5;
      ctx.fillStyle = isOchreLichen
        ? `rgba(182, 150, 68, ${0.2 * mossAmount})`
        : `rgba(78, 98, 54, ${0.24 * mossAmount})`;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Anisotropic salt crystallization efflorescence & granular spalling (epsomite/hexahydrite, PMC11086225)
  if (saltEfflorescence > 0) {
    for (let i = 0; i < 75 * saltEfflorescence; i++) {
      const sx = rand() * size;
      const sy = rand() * size;
      const sr = 5 + rand() * 19;
      // Whitish-ochre salt crust
      ctx.fillStyle = `rgba(236, 228, 210, ${0.22 * saltEfflorescence})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();

      // Recessed erosion pit in heightmap (alveolization / arenization)
      hCtx.fillStyle = `rgba(38, 38, 38, ${0.42 * saltEfflorescence})`;
      hCtx.beginPath();
      hCtx.arc(sx, sy, sr * 0.65, 0, Math.PI * 2);
      hCtx.fill();
    }
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  return {
    map: configure(colorCanvas, true),
    normalMap: heightCanvasToNormalTexture(heightCanvas, 2.6, repeatX, repeatY),
    roughnessMap: configure(roughCanvas, false),
    aoMap: configure(aoCanvas, false),
  };
}

function createRoofTileTextures(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  const rand = seededRandom(9021);
  const cols = 16;
  const rows = 10;
  const colW = size / cols;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * colW;
      const y = r * rowH;

      const shift = (rand() - 0.5) * 38;
      const red = Math.min(204, Math.max(102, 156 + shift));
      const green = Math.min(132, Math.max(60, 89 + shift * 0.65));
      const blue = Math.min(96, Math.max(44, 62 + shift * 0.45));

      const grad = ctx.createLinearGradient(x, y, x + colW, y);
      grad.addColorStop(0, `rgb(${(red * 0.68) | 0}, ${(green * 0.68) | 0}, ${(blue * 0.68) | 0})`);
      grad.addColorStop(0.48, `rgb(${red | 0}, ${green | 0}, ${blue | 0})`);
      grad.addColorStop(1, `rgb(${(red * 0.58) | 0}, ${(green * 0.58) | 0}, ${(blue * 0.58) | 0})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, colW, rowH);

      // Overlap shadow & aged lichen speck on random tiles
      ctx.fillStyle = 'rgba(26, 14, 8, 0.38)';
      ctx.fillRect(x, y + rowH - 5, colW, 5);
      if (rand() > 0.78) {
        ctx.fillStyle = 'rgba(154, 148, 86, 0.22)';
        ctx.fillRect(x + 4, y + 6, colW - 8, rowH * 0.45);
      }

      const hGrad = hCtx.createLinearGradient(x, y, x + colW, y);
      hGrad.addColorStop(0, '#222222');
      hGrad.addColorStop(0.5, '#f4f4f4');
      hGrad.addColorStop(1, '#1d1d1d');
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(x, y, colW, rowH);
      hCtx.fillStyle = '#141414';
      hCtx.fillRect(x, y + rowH - 4, colW, 4);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(6, 4);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  return {
    map,
    normalMap: heightCanvasToNormalTexture(heightCanvas, 3.2, 6, 4),
  };
}

function createFlagstoneTextures(): { map: THREE.CanvasTexture; normalMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const heightCanvas = document.createElement('canvas');
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext('2d')!;

  const rand = seededRandom(3344);
  // Clean warm lime-mortar joints
  ctx.fillStyle = '#8b8272';
  ctx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#303030';
  hCtx.fillRect(0, 0, size, size);

  const grid = 6;
  const step = size / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const x = c * step + (r % 2 === 0 ? 0 : step * 0.5);
      const y = r * step;
      const v = 198 + (rand() - 0.5) * 22;
      const drawSlab = (sx: number) => {
        ctx.fillStyle = `rgb(${(v + 8) | 0}, ${(v + 2) | 0}, ${(v - 12) | 0})`;
        ctx.fillRect(sx + 2, y + 2, step - 4, step - 4);
        // Subtle natural stone grain
        for (let k = 0; k < 18; k++) {
          const gx = sx + 3 + rand() * (step - 8);
          const gy = y + 3 + rand() * (step - 8);
          ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,238,0.12)' : 'rgba(110,100,84,0.09)';
          ctx.fillRect(gx, gy, 3 + rand() * 6, 2 + rand() * 4);
        }
        hCtx.fillStyle = '#dcdcdc';
        hCtx.fillRect(sx + 2, y + 2, step - 4, step - 4);
      };
      drawSlab(x % size);
      if (x + step > size) drawSlab(x - size);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  return {
    map,
    normalMap: heightCanvasToNormalTexture(heightCanvas, 1.4, 8, 8),
  };
}

function createOakWoodTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(5512);

  ctx.fillStyle = '#4e3522';
  ctx.fillRect(0, 0, size, size);

  // Vertical planks & wood grain
  const planks = 6;
  const pw = size / planks;
  for (let i = 0; i < planks; i++) {
    const shade = (rand() - 0.5) * 18;
    ctx.fillStyle = `rgb(${(78 + shade) | 0}, ${(53 + shade * 0.7) | 0}, ${(34 + shade * 0.5) | 0})`;
    ctx.fillRect(i * pw + 1, 0, pw - 2, size);
    ctx.fillStyle = '#25170e';
    ctx.fillRect(i * pw, 0, 2, size);
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = `rgba(30, 18, 10, ${0.08 + rand() * 0.14})`;
    ctx.fillRect(rand() * size, 0, 1 + rand() * 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGrisailleGlassTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e4decb';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#38322c';
  ctx.lineWidth = 4;
  const step = 32;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  ctx.strokeStyle = '#4c453c';
  ctx.lineWidth = 3;
  for (let y = 32; y < size; y += 64) {
    for (let x = 32; x < size; x += 64) {
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Scientific GIS false-color shader visualizing the Mechanical Soundness Index (MSI)
 * & anisotropic salt-weathering risk (Gómez-Heras et al., Sensors 2024, PMC11086225):
 *   +Z (South-facing) -> Low MSI / High thermal overheating (+14 °C) & salt stress (Red/Orange)
 *   ±X (East/West)    -> Moderate MSI (Amber/Yellow)
 *   -Z (North-facing) -> Higher MSI / Cooler shaded masonry (Teal/Blue)
 */
function createMSIScientificMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    name: 'Mapa_Cientifico_MSI_PMC11086225',
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;

      void main() {
        vec3 n = normalize(vWorldNormal);
        // South exposure (+Z = 1.0 -> max thermal overheating & salt stress, -Z = -1.0 -> shaded north)
        float southExposure = clamp(n.z * 0.5 + 0.5, 0.0, 1.0);

        // Capillary moisture rise near the ground (Y < 3.5m increases salt crystallization risk)
        float capillary = exp(-max(vWorldPos.y, 0.0) * 0.42) * 0.35;

        // Horizontal roofs / floors show neutral moderate exposure
        float isVertical = 1.0 - abs(n.y);
        float risk = clamp(mix(0.32, southExposure * 0.82 + capillary, isVertical), 0.0, 1.0);

        // Scientific GIS color ramp: Blue (High MSI) -> Cyan -> Amber -> Orange -> Crimson (Low MSI)
        vec3 cHighMSI = vec3(0.12, 0.42, 0.78);
        vec3 cMidGood = vec3(0.16, 0.72, 0.68);
        vec3 cModerate = vec3(0.92, 0.78, 0.24);
        vec3 cLowMSI = vec3(0.88, 0.22, 0.14);

        vec3 col;
        if (risk < 0.33) {
          col = mix(cHighMSI, cMidGood, risk / 0.33);
        } else if (risk < 0.66) {
          col = mix(cMidGood, cModerate, (risk - 0.33) / 0.33);
        } else {
          col = mix(cModerate, cLowMSI, (risk - 0.66) / 0.34);
        }

        // Subtle elevation contour lines every 1.5m (GIS DEM aesthetic)
        float contour = smoothstep(0.06, 0.0, abs(fract(vWorldPos.y / 1.5) - 0.5));
        col = mix(col, vec3(1.0), contour * 0.16);

        // Soft directional shading so architectural 3D relief stays crisp
        vec3 lightDir = normalize(vec3(0.45, 0.75, 0.55));
        float lambert = 0.58 + 0.42 * max(dot(n, lightDir), 0.0);
        gl_FragColor = vec4(col * lambert, 1.0);
      }
    `,
  });
}

export function createBonavalMaterials(): BonavalMaterials {
  const cleanStone = createAshlarTextures(1164, 0.35, 0.08, 2, 2, 0);
  const ruinStone = createAshlarTextures(1821, 0.95, 0.78, 2, 2, 0.35);
  const southSaltStone = createAshlarTextures(2686, 1.15, 0.12, 2, 2, 1.15);
  const northMossStone = createAshlarTextures(2687, 0.85, 1.45, 2, 2, 0.05);
  const rubbleStone = createAshlarTextures(2024, 1.25, 0.95, 3, 2, 0.2);
  const roof = createRoofTileTextures();
  const floor = createFlagstoneTextures();
  const woodTex = createOakWoodTexture();
  const glassTex = createGrisailleGlassTexture();

  const ashlar = new THREE.MeshStandardMaterial({
    name: 'Silleria_Caliza_Reconstruida',
    map: cleanStone.map,
    normalMap: cleanStone.normalMap,
    normalScale: new THREE.Vector2(0.92, 0.92),
    roughnessMap: cleanStone.roughnessMap,
    aoMap: cleanStone.aoMap,
    aoMapIntensity: 0.55,
    roughness: 0.86,
    metalness: 0.02,
  });

  const ashlarTrim = new THREE.MeshStandardMaterial({
    name: 'Silleria_Labrada_Molduras',
    color: new THREE.Color('#dad0bc'),
    map: cleanStone.map,
    normalMap: cleanStone.normalMap,
    normalScale: new THREE.Vector2(0.6, 0.6),
    aoMap: cleanStone.aoMap,
    aoMapIntensity: 0.45,
    roughness: 0.78,
    metalness: 0.03,
  });

  const ashlarRuins = new THREE.MeshStandardMaterial({
    name: 'Silleria_Caliza_Ruinas',
    map: ruinStone.map,
    normalMap: ruinStone.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: ruinStone.roughnessMap,
    aoMap: ruinStone.aoMap,
    aoMapIntensity: 0.7,
    roughness: 0.92,
    metalness: 0.02,
  });

  const ashlarSouthWeathered = new THREE.MeshStandardMaterial({
    name: 'Silleria_Sur_Meteorizacion_Salina',
    color: new THREE.Color('#e3d4ba'),
    map: southSaltStone.map,
    normalMap: southSaltStone.normalMap,
    normalScale: new THREE.Vector2(1.38, 1.38),
    roughnessMap: southSaltStone.roughnessMap,
    aoMap: southSaltStone.aoMap,
    aoMapIntensity: 0.78,
    roughness: 0.95,
    metalness: 0.01,
  });

  const ashlarNorthMossy = new THREE.MeshStandardMaterial({
    name: 'Silleria_Norte_Patina_Humeda',
    color: new THREE.Color('#c8ccb8'),
    map: northMossStone.map,
    normalMap: northMossStone.normalMap,
    normalScale: new THREE.Vector2(1.12, 1.12),
    roughnessMap: northMossStone.roughnessMap,
    aoMap: northMossStone.aoMap,
    aoMapIntensity: 0.75,
    roughness: 0.93,
    metalness: 0.01,
  });

  const msiScientific = createMSIScientificMaterial();

  const rubble = new THREE.MeshStandardMaterial({
    name: 'Mamposteria_Cimentacion',
    color: new THREE.Color('#a89d8a'),
    map: rubbleStone.map,
    normalMap: rubbleStone.normalMap,
    normalScale: new THREE.Vector2(1.3, 1.3),
    roughness: 0.96,
    metalness: 0.01,
  });

  const vaultPlaster = new THREE.MeshStandardMaterial({
    name: 'Boveda_Plementeria_Caliza',
    color: new THREE.Color('#d2c7b1'),
    map: cleanStone.map,
    normalMap: cleanStone.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.9,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });

  const roofTile = new THREE.MeshStandardMaterial({
    name: 'Cubierta_Teja_Arabe',
    map: roof.map,
    normalMap: roof.normalMap,
    normalScale: new THREE.Vector2(1.25, 1.25),
    roughness: 0.82,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const flagstone = new THREE.MeshStandardMaterial({
    name: 'Enlosado_Piedra',
    map: floor.map,
    normalMap: floor.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: 0.88,
    metalness: 0.02,
  });

  const wood = new THREE.MeshStandardMaterial({
    name: 'Madera_Roble_Envejecida',
    map: woodTex,
    roughness: 0.82,
    metalness: 0.04,
  });

  const iron = new THREE.MeshStandardMaterial({
    name: 'Hierro_Forjado',
    color: new THREE.Color('#252220'),
    roughness: 0.52,
    metalness: 0.78,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    name: 'Vidriera_Grisalla_Cisterciense',
    map: glassTex,
    color: new THREE.Color('#f0e8d4'),
    roughness: 0.22,
    metalness: 0.04,
    transmission: 0.5,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
  });

  const gravel = new THREE.MeshStandardMaterial({
    name: 'Grava_Consolidacion',
    color: new THREE.Color('#b5a990'),
    roughness: 0.98,
    metalness: 0.0,
  });

  return {
    ashlar,
    ashlarTrim,
    ashlarRuins,
    ashlarSouthWeathered,
    ashlarNorthMossy,
    rubble,
    vaultPlaster,
    roofTile,
    flagstone,
    wood,
    iron,
    glass,
    gravel,
    msiScientific,
    allArchitectural: [
      ashlar,
      ashlarTrim,
      ashlarRuins,
      ashlarSouthWeathered,
      ashlarNorthMossy,
      rubble,
      vaultPlaster,
      roofTile,
      flagstone,
      wood,
      iron,
      glass,
      gravel,
    ],
  };
}
