import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createBonavalMaterials } from './materials';
import { buildBonavalMonastery, TimelineEra, ViewMode } from './architecture/bonavalModel';
import { createValleyEnvironment } from './environment/valleyEnvironment';
import { AnnotationManager } from './annotations';
import { exportMonasteryToGLTF, exportMonasteryToUSDZ } from './exporter';
import { InteriorTourController } from './interiorTour';
import { BonavalSoundscape } from './soundscape';

interface CameraPreset {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS: Record<string, CameraPreset> = {
  overview: {
    pos: new THREE.Vector3(34, 22, 36),
    target: new THREE.Vector3(-4, 5, -2),
  },
  southPortal: {
    pos: new THREE.Vector3(4.5, 6.2, 29),
    target: new THREE.Vector3(0, 5.6, 13.2),
  },
  apse: {
    pos: new THREE.Vector3(29, 10.5, 13),
    target: new THREE.Vector3(10, 6.2, 0),
  },
  interior: {
    pos: new THREE.Vector3(-19, 4.2, 0.8),
    target: new THREE.Vector3(8, 5.8, 0),
  },
  tower: {
    pos: new THREE.Vector3(-16, 12.5, 23),
    target: new THREE.Vector3(-5.5, 7.2, 10.6),
  },
  cloister: {
    pos: new THREE.Vector3(-28, 17, -37),
    target: new THREE.Vector3(-10, 4, -17),
  },
};

const MODE_DESCRIPTIONS: Record<ViewMode, string> = {
  ruins:
    'Estado actual consolidado: cabecera triabsidal con bóvedas nervadas, sacristía norte abovedada, arcos torales del crucero, fachada sur con portada abocinada, rosetón, torre de caracol y restos de la nave meridional.',
  reconstructed:
    'Reconstrucción histórica cisterciense completa (s. XIII–XVI) con cubiertas cruciformes de teja árabe, fachada basilical occidental, bóvedas de crucería, canecillos, puertas de roble, espadaña e hipótesis de claustro norte.',
  compare:
    'Modo comparativo: ajusta el deslizador para superponer gradualmente la reconstrucción histórica sobre la fábrica conservada en ruinas.',
};

// =========================================================================
// SCENE, CAMERA, RENDERER & CINEMATIC POST-PROCESSING
// =========================================================================
const container = document.getElementById('canvas-container')!;
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.2,
  600
);
camera.position.copy(CAMERA_PRESETS.overview.pos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
container.appendChild(renderer.domElement);

// VR camera rig positioned at human eye-level inside the nave when entering WebXR
const vrRig = new THREE.Group();
vrRig.name = 'WebXR_VR_Rig';
scene.add(vrRig);

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);

// Subtle cinematic bloom for golden-hour sunlight glints, river shimmer & night uplights
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.22,
  0.55,
  0.88
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.maxPolarAngle = Math.PI * 0.492;
controls.minDistance = 4;
controls.maxDistance = 145;
controls.target.copy(CAMERA_PRESETS.overview.target);
controls.update();

// =========================================================================
// BUILD WORLD: PBR MATERIALS, MONASTERY, JARAMA VALLEY, ANNOTATIONS
// =========================================================================
const materials = createBonavalMaterials();
const bonaval = buildBonavalMonastery(materials);
scene.add(bonaval.root);

const environment = createValleyEnvironment(scene, renderer);
const soundscape = new BonavalSoundscape();

// =========================================================================
// CAMERA FLY-TO & CINEMATIC DRONE TOUR SPLINE
// =========================================================================
let camAnimActive = false;
const camGoalPos = new THREE.Vector3();
const camGoalTarget = new THREE.Vector3();

let cinematicTourActive = false;
let cinematicT = 0;

const tourPosCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(36, 20, 32),    // SE aerial approach
    new THREE.Vector3(28, 10, 6),     // East Cabecera & polygonal apse
    new THREE.Vector3(20, 14, -28),   // NE Sacristy & Jarama river glimpse
    new THREE.Vector3(-12, 18, -42),  // North Cloister & river valley
    new THREE.Vector3(-42, 14, -14),  // NW Basilican West Facade
    new THREE.Vector3(-34, 11, 22),   // SW South Aisle & Spiral Stair Turret
    new THREE.Vector3(2, 7.5, 31),    // South Portal & Rose Window
  ],
  true,
  'catmullrom',
  0.5
);

const tourLookCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(2, 6, 0),
    new THREE.Vector3(10, 6.5, 0),
    new THREE.Vector3(4, 5.5, -10),
    new THREE.Vector3(-12, 4.5, -15),
    new THREE.Vector3(-18, 6.5, 0),
    new THREE.Vector3(-8, 6.5, 8),
    new THREE.Vector3(0, 6.0, 13),
  ],
  true,
  'catmullrom',
  0.5
);

const btnCinematic = document.getElementById('btn-cinematic') as HTMLButtonElement;
const btnInteriorTour = document.getElementById('btn-interior-tour') as HTMLButtonElement;
const interiorBar = document.getElementById('interior-bar')!;
const interiorStepEl = document.getElementById('interior-step')!;
const interiorTitleEl = document.getElementById('interior-title')!;
const interiorSubEl = document.getElementById('interior-subtitle')!;
const btnTourAuto = document.getElementById('btn-tour-auto') as HTMLButtonElement;
const btnTourAudio = document.getElementById('btn-tour-audio') as HTMLButtonElement;
const hudFooter = document.getElementById('hud-footer')!;

const interiorTour = new InteriorTourController(
  scene,
  camera,
  controls,
  renderer.domElement,
  (stop, idx, total) => {
    interiorStepEl.textContent = `${idx + 1} / ${total} · Tour interior`;
    interiorTitleEl.textContent = stop.title;
    interiorSubEl.textContent = stop.subtitle;
  }
);

function enterInteriorTour(startIndex = 0): void {
  setCinematicTour(false);
  camAnimActive = false;
  interiorTour.enter(startIndex);
  btnInteriorTour.classList.add('active');
  interiorBar.hidden = false;
  hudFooter.innerHTML =
    '<span>Arrastra para mirar 360° · WASD o flechas para caminar · Clic en círculos del suelo para moverte</span>';
}

function exitInteriorTour(flyToOverview = false): void {
  if (!interiorTour.active) return;
  interiorTour.exit();
  btnInteriorTour.classList.remove('active');
  btnTourAuto.classList.remove('active');
  btnTourAuto.textContent = '▶ Auto-paseo';
  btnTourAudio.classList.remove('active');
  btnTourAudio.textContent = '🔊 Audioguía';
  interiorBar.hidden = true;
  hudFooter.innerHTML =
    '<span>Arrastra para rotar · Rueda para zoom · Clic derecho para desplazar</span>';
  if (flyToOverview) {
    flyTo(CAMERA_PRESETS.overview.pos, CAMERA_PRESETS.overview.target);
  }
}

btnInteriorTour.addEventListener('click', () => {
  if (interiorTour.active) {
    exitInteriorTour(true);
  } else {
    enterInteriorTour(0);
  }
});

document.getElementById('btn-tour-prev')?.addEventListener('click', () => interiorTour.prev());
document.getElementById('btn-tour-next')?.addEventListener('click', () => interiorTour.next());
document.getElementById('btn-tour-exit')?.addEventListener('click', () => exitInteriorTour(true));
btnTourAuto.addEventListener('click', () => {
  const playing = interiorTour.toggleAutoPlay();
  btnTourAuto.classList.toggle('active', playing);
  btnTourAuto.textContent = playing ? '⏸ Pausar' : '▶ Auto-paseo';
});

btnTourAudio.addEventListener('click', () => {
  const enabled = interiorTour.toggleAudio();
  btnTourAudio.classList.toggle('active', enabled);
  btnTourAudio.textContent = enabled ? '🔇 Silenciar' : '🔊 Audioguía';
});

const tourAudioSpeed = document.getElementById('tour-audio-speed') as HTMLSelectElement;
tourAudioSpeed?.addEventListener('change', () => {
  interiorTour.setPlaybackRate(Number(tourAudioSpeed.value));
});

const tourAudioVol = document.getElementById('tour-audio-vol') as HTMLInputElement;
tourAudioVol?.addEventListener('input', () => {
  interiorTour.setVolume(Number(tourAudioVol.value));
});

function setCinematicTour(active: boolean): void {
  cinematicTourActive = active;
  btnCinematic.classList.toggle('active', active);
  if (active) {
    exitInteriorTour(false);
    camAnimActive = false;
  }
}

btnCinematic.addEventListener('click', () => {
  setCinematicTour(!cinematicTourActive);
});

function flyTo(pos: THREE.Vector3, target: THREE.Vector3): void {
  setCinematicTour(false);
  exitInteriorTour(false);
  camGoalPos.copy(pos);
  camGoalTarget.copy(target);
  camAnimActive = true;
}

controls.addEventListener('start', () => {
  camAnimActive = false;
  if (cinematicTourActive) setCinematicTour(false);
});

const annotations = new AnnotationManager((hs) => {
  const offset = new THREE.Vector3(10, 6, 12);
  flyTo(hs.position.clone().add(offset), hs.position);
});

// =========================================================================
// UI BINDINGS
// =========================================================================
let currentMode: ViewMode = 'reconstructed';
const modeButtons = document.querySelectorAll<HTMLButtonElement>('.mode-btn');
const compareGroup = document.getElementById('compare-slider-group')!;
const compareSlider = document.getElementById('compare-slider') as HTMLInputElement;
const compareValue = document.getElementById('compare-value')!;
const modeDesc = document.getElementById('mode-description')!;

function applyMode(mode: ViewMode): void {
  currentMode = mode;
  modeButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mode));
  compareGroup.style.display = mode === 'compare' ? 'flex' : 'none';
  modeDesc.textContent = MODE_DESCRIPTIONS[mode];

  const ratio = Number(compareSlider.value) / 100;
  bonaval.setMode(mode, ratio);
}

const TIMELINE_NOTES: Record<TimelineEra, string> = {
  '1164':
    'c. 1164–1220 · Fase fundacional (Alfonso VIII y monjes de Valbuena): cabecera triabsidal con bóveda sexpartita y crucero concluidos; naves occidentales en obra con andamiaje y cabria medieval.',
  '1300':
    's. XIII–XVI · Plenitud monástica cisterciense: templo completo de tres naves con bóvedas de crucería, cubiertas de teja árabe, sillería de coro, espadaña e hipótesis de claustro norte.',
  '1821':
    '1821–s. XX · Desamortización y abandono: salida de la comunidad monástica, expolio y desplome progresivo de cubiertas, bóvedas y nave septentrional sin consolidación.',
  '2018':
    'Actualidad (BIC 1992 · Consolidación JCCM 2018): ruina consolidada y acondicionada para visitas guiadas junto a la Hoz del río Jarama.',
};

const timelineButtons = document.querySelectorAll<HTMLButtonElement>('.timeline-btn');
const timelineNote = document.getElementById('timeline-note')!;

function applyTimelineEra(era: TimelineEra): void {
  timelineButtons.forEach((b) => b.classList.toggle('active', b.dataset.era === era));
  timelineNote.textContent = TIMELINE_NOTES[era];
  bonaval.setTimelineEra(era);

  // Keep top mode switcher visually synchronized
  const mappedMode: ViewMode = era === '1300' ? 'reconstructed' : 'ruins';
  currentMode = mappedMode;
  modeButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === mappedMode));
  compareGroup.style.display = 'none';
  modeDesc.textContent = MODE_DESCRIPTIONS[mappedMode];
}

timelineButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const era = btn.dataset.era as TimelineEra;
    if (era) applyTimelineEra(era);
  });
});

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode as ViewMode;
    if (mode) {
      applyMode(mode);
      const syncEra: TimelineEra = mode === 'ruins' ? '2018' : '1300';
      timelineButtons.forEach((b) => b.classList.toggle('active', b.dataset.era === syncEra));
      timelineNote.textContent = TIMELINE_NOTES[syncEra];
    }
  });
});

compareSlider.addEventListener('input', () => {
  compareValue.textContent = `${compareSlider.value}%`;
  if (currentMode === 'compare') {
    bonaval.setMode('compare', Number(compareSlider.value) / 100);
  }
});

// Time of day lighting controls
const timeSlider = document.getElementById('time-slider') as HTMLInputElement;
const timeValue = document.getElementById('time-value')!;
const timeChips = document.querySelectorAll<HTMLButtonElement>('.chip-btn[data-time]');

function formatHour(h: number): string {
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function setTime(hour: number): void {
  if (!Number.isFinite(hour)) return;
  timeSlider.value = String(hour);
  timeValue.textContent = formatHour(hour);
  environment.updateTimeOfDay(hour);
  bloomPass.strength = hour >= 19.5 || hour <= 6.5 ? 0.42 : 0.2;
  timeChips.forEach((c) => c.classList.toggle('active', Number(c.dataset.time) === hour));
}

timeSlider.addEventListener('input', () => setTime(Number(timeSlider.value)));
timeChips.forEach((chip) => {
  chip.addEventListener('click', () => setTime(Number(chip.dataset.time)));
});

// Camera presets
const camButtons = document.querySelectorAll<HTMLButtonElement>('.cam-btn');
camButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.cam!;
    camButtons.forEach((b) => b.classList.toggle('active', b === btn));
    if (key === 'interior') {
      enterInteriorTour(0);
      return;
    }
    const preset = CAMERA_PRESETS[key];
    if (!preset) return;
    flyTo(preset.pos, preset.target);
  });
});

// Environment, scientific MSI overlay & wireframe toggles
const toggleEnv = document.getElementById('toggle-environment') as HTMLInputElement;
toggleEnv.addEventListener('change', () => {
  environment.group.visible = toggleEnv.checked;
});

const toggleSoundscape = document.getElementById('toggle-soundscape') as HTMLInputElement;
toggleSoundscape?.addEventListener('change', () => {
  const on = soundscape.toggle();
  toggleSoundscape.checked = on;
  showToast(on ? 'Paisaje sonoro 3D activado (río Jarama, brisa y acústica interior)' : 'Paisaje sonoro silenciado');
});

const soundscapeVol = document.getElementById('soundscape-vol') as HTMLInputElement;
soundscapeVol?.addEventListener('input', () => {
  soundscape.setVolume(Number(soundscapeVol.value));
});

document.getElementById('btn-bell')?.addEventListener('click', () => {
  soundscape.playBell();
});

const toggleMsi = document.getElementById('toggle-msi') as HTMLInputElement;
const msiLegend = document.getElementById('msi-legend')!;
toggleMsi.addEventListener('change', () => {
  bonaval.setScientificOverlay(toggleMsi.checked);
  msiLegend.hidden = !toggleMsi.checked;
});

const toggleWire = document.getElementById('toggle-wireframe') as HTMLInputElement;
toggleWire.addEventListener('change', () => {
  bonaval.root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const mat = obj.material as THREE.MeshStandardMaterial;
      if ('wireframe' in mat) {
        mat.wireframe = toggleWire.checked;
      }
    }
  });
});

// Annotations toggle
const btnAnnotations = document.getElementById('btn-annotations') as HTMLButtonElement;
let annotationsOn = true;
btnAnnotations.addEventListener('click', () => {
  annotationsOn = !annotationsOn;
  btnAnnotations.classList.toggle('active', annotationsOn);
  annotations.setVisible(annotationsOn);
});

// Toast helper
const toast = document.getElementById('toast')!;
let toastTimer: number | undefined;
function showToast(msg: string): void {
  toast.textContent = msg;
  toast.hidden = false;
  if (toastTimer) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.hidden = true;
  }, 3200);
}

// Export buttons (.glb, .gltf & AR .usdz)
document.getElementById('btn-export-glb')?.addEventListener('click', () => {
  const suffix = currentMode === 'ruins' ? 'ruinas' : 'reconstruccion';
  exportMonasteryToGLTF(bonaval.root, true, `monasterio-bonaval-${suffix}`, showToast);
});

document.getElementById('btn-export-gltf')?.addEventListener('click', () => {
  const suffix = currentMode === 'ruins' ? 'ruinas' : 'reconstruccion';
  exportMonasteryToGLTF(bonaval.root, false, `monasterio-bonaval-${suffix}`, showToast);
});

document.getElementById('btn-export-usdz')?.addEventListener('click', () => {
  const suffix = currentMode === 'ruins' ? 'ruinas' : 'reconstruccion';
  void exportMonasteryToUSDZ(bonaval.root, `monasterio-bonaval-ar-${suffix}`, showToast);
});

// WebXR Immersive VR launcher (1:1 scale inside the church!)
const btnVr = document.getElementById('btn-vr') as HTMLButtonElement;
let activeXrSession: XRSession | null = null;

btnVr?.addEventListener('click', async () => {
  if (activeXrSession) {
    await activeXrSession.end();
    return;
  }
  const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
  if (!xr) {
    showToast('WebXR no disponible en este navegador. Abre la URL HTTPS en unas gafas VR (Meta Quest / Vision Pro).');
    return;
  }
  try {
    const supported = await xr.isSessionSupported('immersive-vr');
    if (!supported) {
      showToast('No se detectaron gafas VR compatibles conectadas a este dispositivo.');
      return;
    }
    const session = await xr.requestSession('immersive-vr', {
      optionalFeatures: ['local-floor', 'bounded-floor'],
    });
    activeXrSession = session;
    btnVr.classList.add('active');
    vrRig.position.set(-6, 0, 0);
    vrRig.add(camera);
    session.addEventListener('end', () => {
      activeXrSession = null;
      btnVr.classList.remove('active');
      scene.add(camera);
    });
    await renderer.xr.setSession(session);
  } catch (err) {
    console.error('Error iniciando sesión WebXR:', err);
    showToast('No se pudo iniciar la sesión WebXR.');
  }
});

// =========================================================================
// RESIZE & RENDER LOOP
// =========================================================================
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
});

const clock = new THREE.Clock();
const tourPosTemp = new THREE.Vector3();
const tourLookTemp = new THREE.Vector3();

function animate(): void {
  const delta = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (!renderer.xr.isPresenting) {
    if (interiorTour.active) {
      interiorTour.update(delta, elapsed);
    } else if (cinematicTourActive) {
      cinematicT = (cinematicT + delta * 0.022) % 1;
      tourPosCurve.getPointAt(cinematicT, tourPosTemp);
      tourLookCurve.getPointAt(cinematicT, tourLookTemp);
      camera.position.lerp(tourPosTemp, 0.04);
      controls.target.lerp(tourLookTemp, 0.05);
    } else if (camAnimActive) {
      camera.position.lerp(camGoalPos, 0.065);
      controls.target.lerp(camGoalTarget, 0.065);
      if (
        camera.position.distanceTo(camGoalPos) < 0.15 &&
        controls.target.distanceTo(camGoalTarget) < 0.15
      ) {
        camAnimActive = false;
      }
    }
    controls.update();
  }

  environment.updateAnimation(elapsed);
  soundscape.update(
    camera.position,
    interiorTour.active,
    Number(timeSlider.value),
    interiorTour.isAudioPlaying()
  );

  if (renderer.xr.isPresenting) {
    renderer.render(scene, camera);
  } else {
    composer.render();
    annotations.update(camera, window.innerWidth, window.innerHeight);
  }
}

renderer.setAnimationLoop(animate);
