import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import retiendasDem from './retiendasDem.json';

export interface ValleyEnvironment {
  group: THREE.Group;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  ambientLight: THREE.AmbientLight;
  monumentLights: THREE.PointLight[];
  updateTimeOfDay: (hour: number) => void;
  updateAnimation: (elapsed: number) => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Converts a grayscale height canvas to a tangent-space RGB Normal Map (Sobel filter).
 */
function heightToNormal(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const dst = img.data;

  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx =
        (sample(x + 1, y - 1) + 2 * sample(x + 1, y) + sample(x + 1, y + 1) -
          (sample(x - 1, y - 1) + 2 * sample(x - 1, y) + sample(x - 1, y + 1))) *
        strength;
      const dy =
        (sample(x - 1, y + 1) + 2 * sample(x, y + 1) + sample(x + 1, y + 1) -
          (sample(x - 1, y - 1) + 2 * sample(x, y - 1) + sample(x + 1, y - 1))) *
        strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  return tex;
}

/**
 * Bilinear interpolation over the real georeferenced DEM of Retiendas / Hoz del Río Jarama
 * (33x33 grid covering 480m x 480m centered at 40.96722°N, -3.28278°W, base 878.8 m a.s.l.).
 */
function sampleRealDem(x: number, z: number): number {
  const n = retiendasDem.gridSize;
  const half = retiendasDem.extentMeters * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / retiendasDem.extentMeters));
  const v = Math.max(0, Math.min(1, (z + half) / retiendasDem.extentMeters));

  const fx = u * (n - 1);
  const fz = v * (n - 1);
  const ix0 = Math.min(n - 2, Math.floor(fx));
  const iz0 = Math.min(n - 2, Math.floor(fz));
  const tx = fx - ix0;
  const tz = fz - iz0;

  const h = retiendasDem.heights;
  const h00 = h[iz0 * n + ix0];
  const h10 = h[iz0 * n + (ix0 + 1)];
  const h01 = h[(iz0 + 1) * n + ix0];
  const h11 = h[(iz0 + 1) * n + (ix0 + 1)];

  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

export function terrainHeight(x: number, z: number): number {
  const dx = Math.max(0, Math.abs(x + 4.5) - 26);
  const dz = Math.max(0, Math.abs(z + 5.5) - 23);
  const distFromPlateau = Math.hypot(dx, dz);

  // Gentle blend from the flat monastic terrace (Y = -0.54, 830m a.s.l.) into the exact real Bonaval DEM
  const blend = Math.min(1, Math.pow(distFromPlateau / 24, 1.3));
  const realRelY = sampleRealDem(x, z);
  const micro = (Math.sin(x * 0.13 + z * 0.11) * 0.25 + Math.cos(x * 0.25 - z * 0.21) * 0.12) * blend;

  return -0.54 + (realRelY * 0.92 + micro) * blend;
}

/**
 * Generates a crisp, clean sunlit Castilian meadow grass PBR texture + Sobel normal map
 * AND a clean warm limestone gravel esplanade texture for high-res close-up ground clarity.
 */
function createTerrainPBRTextures(): {
  meadowMap: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
} {
  const size = 512;
  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mCtx = mCanvas.getContext('2d')!;

  const gCanvas = document.createElement('canvas');
  gCanvas.width = size;
  gCanvas.height = size;
  const gCtx = gCanvas.getContext('2d')!;

  const hCanvas = document.createElement('canvas');
  hCanvas.width = size;
  hCanvas.height = size;
  const hCtx = hCanvas.getContext('2d')!;

  const rand = seededRand(4049);

  // 1. Clean sunlit Castilian meadow grass base
  mCtx.fillStyle = '#6f7e47';
  mCtx.fillRect(0, 0, size, size);
  hCtx.fillStyle = '#808080';
  hCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 320; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 10 + rand() * 28;
    const warm = rand() > 0.5;
    mCtx.fillStyle = warm ? 'rgba(138, 134, 78, 0.16)' : 'rgba(84, 106, 56, 0.16)';
    mCtx.beginPath();
    mCtx.arc(x, y, r, 0, Math.PI * 2);
    mCtx.fill();
  }

  for (let i = 0; i < 5200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 3 + rand() * 7;
    const ang = rand() * Math.PI * 2;
    const isLight = rand() > 0.45;
    mCtx.strokeStyle = isLight ? 'rgba(164, 174, 102, 0.34)' : 'rgba(72, 88, 44, 0.32)';
    mCtx.lineWidth = 1.25;
    mCtx.beginPath();
    mCtx.moveTo(x, y);
    mCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    mCtx.stroke();

    hCtx.fillStyle = isLight ? 'rgba(195,195,195,0.3)' : 'rgba(85,85,85,0.3)';
    hCtx.fillRect(x, y, 2, 2);
  }

  // 2. Clean warm ochre limestone gravel esplanade & path texture
  gCtx.fillStyle = '#c8ba9d';
  gCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 3.2;
    const v = 180 + (rand() - 0.5) * 52;
    gCtx.fillStyle = `rgb(${(v + 12) | 0}, ${(v + 3) | 0}, ${(v - 14) | 0})`;
    gCtx.fillRect(x, y, s, s);
  }

  const wrapTex = (canvas: HTMLCanvasElement, rep: number) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rep, rep);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  return {
    meadowMap: wrapTex(mCanvas, 44),
    gravelMap: wrapTex(gCanvas, 36),
    normalMap: heightToNormal(hCanvas, 1.35, 44, 44),
  };
}

/**
 * Creates a realistic alpha-cutout foliage branch cluster texture (painted with hundreds of organic leaves & twigs).
 */
function createLeafClusterTexture(variant: 'oak' | 'poplar'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(variant === 'oak' ? 1901 : 2902);

  ctx.clearRect(0, 0, size, size);

  // Fine branching dark twigs radiating from center
  ctx.strokeStyle = '#3f3021';
  ctx.lineCap = 'round';
  for (let b = 0; b < 9; b++) {
    const a = (b / 9) * Math.PI * 2 + (rand() - 0.5) * 0.4;
    const len = 55 + rand() * 48;
    ctx.lineWidth = 2.5 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.52);
    ctx.quadraticCurveTo(
      size * 0.5 + Math.cos(a + 0.25) * len * 0.5,
      size * 0.52 + Math.sin(a + 0.25) * len * 0.5,
      size * 0.5 + Math.cos(a) * len,
      size * 0.52 + Math.sin(a) * len
    );
    ctx.stroke();
  }

  // Hundreds of organic individual leaves (shadow layer -> midtone -> sunlit tips)
  const leafCount = variant === 'oak' ? 260 : 210;
  for (let i = 0; i < leafCount; i++) {
    const dist = Math.pow(rand(), 0.65) * 102;
    const ang = rand() * Math.PI * 2;
    const lx = size * 0.5 + Math.cos(ang) * dist;
    const ly = size * 0.5 + Math.sin(ang) * dist;
    const rx = (variant === 'oak' ? 7 : 6) + rand() * 7;
    const ry = (variant === 'oak' ? 4.5 : 5.5) + rand() * 4;

    const sunBias = (size - ly) / size; // brighter near top
    let r: number, g: number, b: number;
    if (variant === 'oak') {
      // Castilian holm oak (encina): deep olive-sage green
      r = 58 + sunBias * 38 + (rand() - 0.5) * 24;
      g = 76 + sunBias * 44 + (rand() - 0.5) * 26;
      b = 42 + sunBias * 20 + (rand() - 0.5) * 16;
    } else {
      // Riparian poplar (chopo): lighter warm spring/autumn-tinted green
      r = 92 + sunBias * 56 + (rand() - 0.5) * 32;
      g = 114 + sunBias * 52 + (rand() - 0.5) * 30;
      b = 52 + sunBias * 24 + (rand() - 0.5) * 18;
    }

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.fillStyle = `rgb(${Math.min(220, Math.max(25, r)) | 0}, ${Math.min(220, Math.max(30, g)) | 0}, ${Math.min(180, Math.max(18, b)) | 0})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates an alpha-cutout wild Castilian grass & rosemary tuft texture (replaces artificial cones!).
 */
function createGrassTuftTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(6123);

  ctx.clearRect(0, 0, size, size);

  const blades = 52;
  for (let i = 0; i < blades; i++) {
    const baseX = 48 + rand() * 160;
    const h = 85 + rand() * 145;
    const lean = (rand() - 0.5) * 78;
    const isDry = rand() > 0.58;

    const grad = ctx.createLinearGradient(baseX, size, baseX + lean, size - h);
    if (isDry) {
      grad.addColorStop(0, '#5a5634');
      grad.addColorStop(0.6, '#96874e');
      grad.addColorStop(1, '#c4b172');
    } else {
      grad.addColorStop(0, '#3a4a26');
      grad.addColorStop(0.6, '#62783c');
      grad.addColorStop(1, '#8ea354');
    }

    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4 + rand() * 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX, size);
    ctx.quadraticCurveTo(baseX + lean * 0.35, size - h * 0.55, baseX + lean, size - h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a crossed X-shaped double-quad BufferGeometry for realistic grass tufts & foliage cards.
 */
function createCrossedQuadGeometry(width: number, height: number, yOffset = 0): THREE.BufferGeometry {
  const hw = width * 0.5;
  const y0 = yOffset;
  const y1 = yOffset + height;
  const positions = new Float32Array([
    // Quad 1 (along X)
    -hw, y0, 0, hw, y0, 0, hw, y1, 0,
    -hw, y0, 0, hw, y1, 0, -hw, y1, 0,
    // Quad 2 (along Z)
    0, y0, -hw, 0, y0, hw, 0, y1, hw,
    0, y0, -hw, 0, y1, hw, 0, y1, -hw,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Animated custom GLSL water shader for the Río Jarama.
 */
function createJaramaRiver(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uSkyColor: { value: THREE.Color };
    uWaterDeep: { value: THREE.Color };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color('#ffdfb0') },
    uSkyColor: { value: new THREE.Color('#8cb6dc') },
    uWaterDeep: { value: new THREE.Color('#1d444d') },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 pos = position;
        float w1 = sin(pos.x * 0.35 + uTime * 1.45) * 0.045;
        float w2 = cos(pos.z * 0.55 - uTime * 1.15 + pos.x * 0.18) * 0.032;
        pos.y += w1 + w2;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uWaterDeep;
      varying vec3 vWorldPos;
      varying vec2 vUv;

      void main() {
        vec2 p = vWorldPos.xz;
        float r1 = sin(p.x * 1.6 + uTime * 2.1 + sin(p.y * 0.8)) * 0.5;
        float r2 = cos(p.y * 2.2 - uTime * 1.7 + p.x * 0.9) * 0.5;
        float r3 = sin((p.x + p.y) * 3.1 + uTime * 2.9) * 0.25;

        vec3 normal = normalize(vec3((r1 + r3) * 0.14, 1.0, (r2 - r3) * 0.14));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);

        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.2);
        fresnel = clamp(0.14 + fresnel * 0.78, 0.0, 0.92);

        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 96.0) * 1.35;

        vec3 shallow = uWaterDeep * 1.35 + vec3(0.05, 0.08, 0.04);
        vec3 col = mix(shallow, uSkyColor, fresnel) + uSunColor * spec;

        float edgeFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        gl_FragColor = vec4(col, clamp(0.86 * edgeFade + 0.12, 0.0, 0.94));
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(420, 420, 96, 96);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  // Sits at the real Jarama river gorge floor (~825.5m a.s.l., -4.5m below the 830m monastery terrace)
  mesh.position.set(0, -4.3, 0);
  return { mesh, uniforms };
}

function createSoaringBirds(): {
  group: THREE.Group;
  update: (elapsed: number) => void;
} {
  const group = new THREE.Group();
  const birdMat = new THREE.MeshStandardMaterial({
    color: '#262320',
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, 0, 0.12, 0.65, 0, -0.1, 0, 0, -0.16], 3)
  );
  wingGeo.computeVertexNormals();

  interface BirdState {
    root: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    radiusX: number;
    radiusZ: number;
    height: number;
    speed: number;
    phase: number;
    flapSpeed: number;
  }

  const birds: BirdState[] = [];
  const rand = seededRand(8831);

  for (let i = 0; i < 14; i++) {
    const bRoot = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 5), birdMat);
    body.rotation.x = Math.PI / 2;
    bRoot.add(body);

    const leftWing = new THREE.Mesh(wingGeo, birdMat);
    const rightWing = new THREE.Mesh(wingGeo, birdMat);
    rightWing.scale.x = -1;
    bRoot.add(leftWing, rightWing);

    group.add(bRoot);
    birds.push({
      root: bRoot,
      leftWing,
      rightWing,
      radiusX: 24 + rand() * 36,
      radiusZ: 20 + rand() * 30,
      height: 20 + rand() * 14,
      speed: 0.14 + rand() * 0.12,
      phase: rand() * Math.PI * 2,
      flapSpeed: 5.5 + rand() * 3.5,
    });
  }

  const update = (elapsed: number) => {
    for (const b of birds) {
      const a = elapsed * b.speed + b.phase;
      const x = -4 + Math.cos(a) * b.radiusX;
      const z = -6 + Math.sin(a) * b.radiusZ;
      const y = b.height + Math.sin(elapsed * 0.7 + b.phase) * 1.4;

      const nx = -4 + Math.cos(a + 0.05) * b.radiusX;
      const nz = -6 + Math.sin(a + 0.05) * b.radiusZ;

      b.root.position.set(x, y, z);
      b.root.lookAt(nx, y, nz);

      const glide = Math.sin(elapsed * 0.9 + b.phase) > 0.15 ? 1 : 0.18;
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * 0.55 * glide;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
  };

  return { group, update };
}

function createSunlitMotes(): {
  points: THREE.Points;
  update: (elapsed: number) => void;
} {
  const count = 240;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const rand = seededRand(5150);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = -26 + rand() * 44;
    positions[i * 3 + 1] = 0.8 + rand() * 13.5;
    positions[i * 3 + 2] = -20 + rand() * 38;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: '#ffe9b8',
    size: 0.1,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);

  const update = (elapsed: number) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const ph = phases[i];
      pos.setY(i, pos.getY(i) + Math.sin(elapsed * 0.6 + ph) * 0.0025);
      pos.setX(i, pos.getX(i) + Math.cos(elapsed * 0.4 + ph) * 0.002);
    }
    pos.needsUpdate = true;
  };

  return { points, update };
}

export function createValleyEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): ValleyEnvironment {
  const group = new THREE.Group();
  group.name = 'Entorno_Valle_Jarama_Retiendas';

  // 1. Physical Sky Dome + PMREM Environment Map Generator
  const sky = new Sky();
  sky.scale.setScalar(4500);
  scene.add(sky);

  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 4.2;
  skyUniforms['rayleigh'].value = 1.8;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.82;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRT: THREE.WebGLRenderTarget | null = null;

  // 2. Real Georeferenced Retiendas Terrain (440m x 440m) draped with REAL 2048px IGN PNOA Aerial Orthophoto (CC-BY 4.0)
  const size = 440;
  const segs = 180;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, terrainHeight(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainPBR = createTerrainPBRTextures();
  const texLoader = new THREE.TextureLoader();
  const orthoTex = texLoader.load(`${import.meta.env.BASE_URL}textures/retiendas-pnoa-ortho.jpg`);
  orthoTex.colorSpace = THREE.SRGBColorSpace;
  orthoTex.anisotropy = Math.min(16, renderer.capabilities.getMaxAnisotropy());

  const terrainMat = new THREE.MeshStandardMaterial({
    map: orthoTex,
    normalMap: terrainPBR.normalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.92,
    metalness: 0.0,
  });

  // Hybrid AAA ground shader:
  // - Crisp high-res Castilian meadow + clean ochre gravel esplanade & path around the monastery (erases blurry satellite roof smudges!)
  // - Smoothly blends into the real georeferenced IGN PNOA satellite orthophoto across the surrounding Retiendas valley!
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uMeadowMap = { value: terrainPBR.meadowMap };
    shader.uniforms.uGravelMap = { value: terrainPBR.gravelMap };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uMeadowMap;
        uniform sampler2D uGravelMap;
        varying vec3 vTerrainWorldPos;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        vec2 wp = vTerrainWorldPos.xz;
        vec3 meadowCol = texture2D(uMeadowMap, wp * 0.11).rgb;
        vec3 gravelCol = texture2D(uGravelMap, wp * 0.14).rgb;

        // Clean gravel esplanade around the monastery perimeter & winding path to the South Portal
        vec2 mCenter = wp - vec2(-4.5, -3.5);
        float esplanadeBox = max(abs(mCenter.x) - 25.5, abs(mCenter.y) - 23.0);
        float esplanadeMask = 1.0 - smoothstep(-1.5, 4.5, esplanadeBox);

        float pathX = sin(wp.y * 0.055) * 4.6;
        float distPath = abs(wp.x - pathX);
        float pathMask = (1.0 - smoothstep(1.8, 3.6, distPath)) * smoothstep(12.0, 18.0, wp.y) * (1.0 - smoothstep(85.0, 115.0, wp.y));
        float gravelMask = clamp(max(esplanadeMask * 0.85, pathMask), 0.0, 1.0);

        vec3 crispLocalGround = mix(meadowCol, gravelCol, gravelMask);

        // Smooth transition from crisp local precinct (0..42m) into real IGN PNOA satellite valley (42..72m)
        float distFromMonastery = length(mCenter);
        float orthoBlend = smoothstep(38.0, 72.0, distFromMonastery);

        // Gently lift & sharpen the distant PNOA satellite photo with high-frequency meadow detail
        vec3 sharpenedOrtho = diffuseColor.rgb * 1.12 * mix(vec3(0.84), vec3(1.18), meadowCol);
        diffuseColor.rgb = mix(crispLocalGround, sharpenedOrtho, orthoBlend);`
      );
  };

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 3. Animated Río Jarama Shader Water
  const river = createJaramaRiver();
  group.add(river.mesh);

  // 4. Photorealistic Multi-Card Alpha-Cutout Trees (Encinas castellanas & Chopos ribereños — ZERO low-poly balls!)
  const rand = seededRand(7711);
  const oakCount = 115;
  const poplarCount = 75;
  const totalTrees = oakCount + poplarCount;

  // Tapered organic bark trunk
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.28, 3.8, 7);
  trunkGeo.translate(0, 1.9, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3b2c', roughness: 0.95 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, totalTrees);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  // Alpha-cutout leaf cluster cards (5 crossed-quad clusters per tree = lush dappled foliage!)
  const clustersPerTree = 5;
  const cardGeo = createCrossedQuadGeometry(3.6, 3.4, -1.7);

  const oakLeafMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture('oak'),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.9,
  });
  const poplarLeafMat = new THREE.MeshStandardMaterial({
    map: createLeafClusterTexture('poplar'),
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.88,
  });

  const oakCanopies = new THREE.InstancedMesh(cardGeo, oakLeafMat, oakCount * clustersPerTree);
  oakCanopies.castShadow = true;
  oakCanopies.receiveShadow = true;

  const poplarCanopies = new THREE.InstancedMesh(cardGeo, poplarLeafMat, poplarCount * clustersPerTree);
  poplarCanopies.castShadow = true;
  poplarCanopies.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cCol = new THREE.Color();
  let oakIdx = 0;
  let poplarIdx = 0;
  let trunkIdx = 0;

  let attempts = 0;
  while ((oakIdx < oakCount || poplarIdx < poplarCount) && attempts < 4000) {
    attempts++;
    const x = (rand() - 0.5) * 340;
    const z = (rand() - 0.5) * 340;

    // Keep monastery terrace & dirt approach path completely clear
    if (x > -34 && x < 24 && z > -35 && z < 23) continue;
    const pathX = Math.sin(z * 0.055) * 4.6;
    if (Math.abs(x - pathX) < 6.0 && z > 12 && z < 110) continue;

    const y = terrainHeight(x, z);
    if (y < -2.4) continue;

    const isRiparianZone = z < -32 && z > -85;
    const makePoplar = isRiparianZone && poplarIdx < poplarCount;
    const makeOak = !isRiparianZone && oakIdx < oakCount;
    if (!makePoplar && !makeOak) continue;

    const baseScale = makePoplar ? 0.85 + rand() * 0.5 : 0.9 + rand() * 0.65;
    const heightScale = makePoplar ? 1.75 + rand() * 1.15 : 0.85 + rand() * 0.5;

    // Trunk
    dummy.position.set(x, y - 0.25, z);
    dummy.rotation.set((rand() - 0.5) * 0.1, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    dummy.scale.set(baseScale * 0.85, heightScale, baseScale * 0.85);
    dummy.updateMatrix();
    trunks.setMatrixAt(trunkIdx++, dummy.matrix);

    const topY = y + 3.4 * heightScale;
    const targetMesh = makePoplar ? poplarCanopies : oakCanopies;
    const slotBase = (makePoplar ? poplarIdx++ : oakIdx++) * clustersPerTree;

    for (let k = 0; k < clustersPerTree; k++) {
      const ang = (k / clustersPerTree) * Math.PI * 2 + rand() * 0.6;
      const spread = k === 0 ? 0 : (makePoplar ? 0.65 : 1.55) * baseScale;
      const yShift = makePoplar
        ? (k - 1.5) * 1.35 * baseScale
        : (k === 0 ? 0.95 : (rand() - 0.4) * 0.85) * baseScale;

      dummy.position.set(
        x + Math.cos(ang) * spread,
        topY + yShift,
        z + Math.sin(ang) * spread
      );
      dummy.rotation.set(
        (rand() - 0.5) * 0.35,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.35
      );
      const cs = baseScale * (k === 0 ? 1.18 : 0.82 + rand() * 0.38);
      dummy.scale.set(
        cs * (makePoplar ? 0.82 : 1.15),
        cs * (makePoplar ? 1.32 : 0.88),
        cs * (makePoplar ? 0.82 : 1.15)
      );
      dummy.updateMatrix();
      targetMesh.setMatrixAt(slotBase + k, dummy.matrix);

      cCol.set('#ffffff').offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.12);
      targetMesh.setColorAt(slotBase + k, cCol);
    }
  }
  group.add(trunks, oakCanopies, poplarCanopies);

  // 5. Realistic Alpha-Cutout Wild Castilian Grass Tufts (Crossed-Plane Grass Blades — ZERO CONES!)
  const grassCount = 1600;
  const grassGeo = createCrossedQuadGeometry(0.95, 0.72, 0);
  const grassMat = new THREE.MeshStandardMaterial({
    map: createGrassTuftTexture(),
    alphaTest: 0.36,
    side: THREE.DoubleSide,
    roughness: 0.94,
  });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassMesh.receiveShadow = true;

  let gPlaced = 0;
  let gAttempts = 0;
  while (gPlaced < grassCount && gAttempts < 6000) {
    gAttempts++;
    const gx = (rand() - 0.5) * 155;
    const gz = (rand() - 0.5) * 155;

    // Strictly exclude monastery interior, cloister, AND the dirt approach road!
    if (gx > -26.5 && gx < 15.5 && gz > -27.5 && gz < 15.0) continue;
    const pathX = Math.sin(gz * 0.055) * 4.6;
    if (gz > 13 && gz < 110 && Math.abs(gx - pathX) < 4.2) continue;

    const gy = terrainHeight(gx, gz);
    if (gy < -2.4) continue;

    dummy.position.set(gx, gy - 0.05, gz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const gs = 0.65 + rand() * 0.95;
    dummy.scale.set(gs, gs * (0.75 + rand() * 0.5), gs);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(gPlaced, dummy.matrix);

    cCol.set('#ffffff').offsetHSL((rand() - 0.5) * 0.04, 0, (rand() - 0.5) * 0.14);
    grassMesh.setColorAt(gPlaced, cCol);
    gPlaced++;
  }
  grassMesh.count = gPlaced;
  group.add(grassMesh);

  // 6. Natural Weathered Limestone Boulders & Outcrops (replaces boxy Lego walls!)
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  // Organic vertex displacement on rock geometry
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const disp = 0.82 + 0.28 * Math.sin(vx * 3.1 + vy * 2.7) * Math.cos(vz * 3.4);
    rPos.setXYZ(i, vx * disp, vy * disp * 0.72, vz * disp);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: '#918776',
    map: terrainPBR.gravelMap,
    normalMap: terrainPBR.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughness: 0.95,
  });

  const rockCount = 110;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  let rPlaced = 0;
  // Natural rustic limestone border boulders nestled along the dirt approach path edges
  for (let z = 18; z <= 58 && rPlaced < 36; z += 4.2) {
    const pathX = Math.sin(z * 0.055) * 4.6;
    for (const side of [-1, 1]) {
      if (rand() < 0.25) continue;
      const rx = pathX + side * (3.6 + rand() * 1.1);
      const ry = terrainHeight(rx, z);
      dummy.position.set(rx, ry + 0.05, z);
      dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      dummy.scale.set(0.45 + rand() * 0.55, 0.35 + rand() * 0.35, 0.5 + rand() * 0.65);
      dummy.updateMatrix();
      rocks.setMatrixAt(rPlaced++, dummy.matrix);
    }
  }
  // Larger limestone crags scattered on the surrounding Jarama valley slopes
  while (rPlaced < rockCount) {
    const rx = (rand() - 0.5) * 220;
    const rz = (rand() - 0.5) * 220;
    if (rx > -32 && rx < 22 && rz > -32 && rz < 22) continue;
    const ry = terrainHeight(rx, rz);
    dummy.position.set(rx, ry + 0.15, rz);
    dummy.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    dummy.scale.set(0.8 + rand() * 2.2, 0.5 + rand() * 1.2, 0.8 + rand() * 2.0);
    dummy.updateMatrix();
    rocks.setMatrixAt(rPlaced++, dummy.matrix);
  }
  rocks.count = rPlaced;
  group.add(rocks);

  // 7. Living Atmospheric Wildlife & Sunlit Motes
  const birds = createSoaringBirds();
  group.add(birds.group);

  const motes = createSunlitMotes();
  group.add(motes.points);

  // 8. High-Resolution Lighting System (4096x4096 Shadows!)
  const hemiLight = new THREE.HemisphereLight('#c8dcf0', '#6b5e4a', 0.65);
  scene.add(hemiLight);

  const ambientLight = new THREE.AmbientLight('#fff4e4', 0.18);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight('#fff2da', 2.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 175;
  const d = 46;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.00035;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const monumentCoords: [number, number, number][] = [
    [0, 3.2, 16.5],
    [15.8, 3.2, 0],
    [0, 4.5, 0],
    [-14.1, 3.0, -18],
    [-5.6, 5.0, 13.8],
  ];
  const monumentLights = monumentCoords.map(([lx, ly, lz]) => {
    const pt = new THREE.PointLight('#ffbe6b', 0, 38, 1.45);
    pt.position.set(lx, ly, lz);
    scene.add(pt);
    return pt;
  });

  const fog = new THREE.FogExp2('#cfd8e0', 0.0028);
  scene.fog = fog;

  const sunDirVec = new THREE.Vector3();

  const updateTimeOfDay = (hour: number) => {
    const dayProgress = Math.max(0, Math.min(1, (hour - 6) / 14));
    const elevation = Math.sin(dayProgress * Math.PI);
    const azimuth = (dayProgress - 0.5) * Math.PI * 1.18;

    const radius = 84;
    const sunY = Math.max(-4, elevation * radius - (hour > 20 || hour < 6 ? 12 : 0));
    const sunX = Math.sin(azimuth) * radius * 0.92;
    const sunZ = Math.cos(azimuth) * radius * 0.72;
    sunLight.position.set(sunX, Math.max(3, sunY), sunZ);

    sunDirVec.set(sunX, Math.max(-6, sunY), sunZ).normalize();
    skyUniforms['sunPosition'].value.copy(sunDirVec);
    river.uniforms.uSunDir.value.copy(sunDirVec);

    const isNight = hour >= 20.2 || hour <= 6.2;
    const isGolden = (hour >= 6.2 && hour <= 8.6) || (hour >= 16.0 && hour <= 20.2);

    if (isNight) {
      sky.visible = false;
      scene.background = new THREE.Color('#0c121e');
      sunLight.intensity = 0.25;
      sunLight.color.set('#7a9ad0');
      hemiLight.intensity = 0.22;
      hemiLight.color.set('#2a3b5c');
      hemiLight.groundColor.set('#161411');
      ambientLight.intensity = 0.12;
      fog.color.set('#0c121e');
      fog.density = 0.0046;
      river.uniforms.uSkyColor.value.set('#182438');
      river.uniforms.uSunColor.value.set('#7a9ad0');
      motes.points.visible = false;
      monumentLights.forEach((l) => (l.intensity = 34));
    } else if (isGolden) {
      sky.visible = true;
      scene.background = null;
      const warmth = 1 - Math.min(1, elevation * 1.55);
      skyUniforms['turbidity'].value = 6.2 + warmth * 3.4;
      skyUniforms['rayleigh'].value = 2.3 + warmth * 1.1;
      sunLight.intensity = 1.85 + elevation * 1.25;
      sunLight.color.set('#ffb46b').lerp(new THREE.Color('#fff2da'), 1 - warmth);
      hemiLight.intensity = 0.58;
      hemiLight.color.set('#e8b896');
      hemiLight.groundColor.set('#5a4b3a');
      ambientLight.intensity = 0.2;
      const fogCol = new THREE.Color('#d99f79').lerp(new THREE.Color('#b6cce0'), 1 - warmth * 0.72);
      fog.color.copy(fogCol);
      fog.density = 0.003;
      river.uniforms.uSkyColor.value.copy(fogCol);
      river.uniforms.uSunColor.value.copy(sunLight.color);
      motes.points.visible = true;
      monumentLights.forEach((l) => (l.intensity = hour > 18.0 ? 22 : 0));
    } else {
      sky.visible = true;
      scene.background = null;
      skyUniforms['turbidity'].value = 3.2;
      skyUniforms['rayleigh'].value = 1.5;
      sunLight.intensity = 2.95;
      sunLight.color.set('#fff7eb');
      hemiLight.intensity = 0.72;
      hemiLight.color.set('#c9e0f5');
      hemiLight.groundColor.set('#7c6e58');
      ambientLight.intensity = 0.22;
      fog.color.set('#c4d6e6');
      fog.density = 0.0024;
      river.uniforms.uSkyColor.value.set('#8cb8e0');
      river.uniforms.uSunColor.value.set('#fff7eb');
      motes.points.visible = true;
      monumentLights.forEach((l) => (l.intensity = 0));
    }

    if (sky.visible) {
      if (envRT) envRT.dispose();
      envRT = pmremGenerator.fromScene(sky as unknown as THREE.Scene, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = isGolden ? 0.65 : 0.78;
    } else {
      scene.environment = null;
    }
  };

  const updateAnimation = (elapsed: number) => {
    river.uniforms.uTime.value = elapsed;
    birds.update(elapsed);
    if (motes.points.visible) motes.update(elapsed);

    // Subtle organic breeze on foliage & wild grass
    oakCanopies.rotation.z = Math.sin(elapsed * 0.65) * 0.0035;
    poplarCanopies.rotation.z = Math.sin(elapsed * 0.85 + 0.5) * 0.0045;
    grassMesh.rotation.z = Math.sin(elapsed * 1.45) * 0.006;
  };

  updateTimeOfDay(16.5);
  scene.add(group);

  return {
    group,
    sunLight,
    hemiLight,
    ambientLight,
    monumentLights,
    updateTimeOfDay,
    updateAnimation,
  };
}
