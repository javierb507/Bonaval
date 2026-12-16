import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface InteriorStop {
  id: string;
  title: string;
  subtitle: string;
  narration: string;
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
  floorPos: THREE.Vector3;
  spiralClimb?: boolean;
}

export const INTERIOR_STOPS: InteriorStop[] = [
  {
    id: 'nave-pies',
    title: 'Pies de la Nave Central',
    subtitle: 'Perspectiva axial de las tres naves, pilares octogonales con columnas adosadas y bóvedas de crucería.',
    narration:
      'Nos encontramos en los pies de la nave central de Santa María de Bonaval. Desde aquí se aprecia la sobriedad cisterciense del siglo doce: pilares octogonales con columnas adosadas que sostienen arcos apuntados y bóvedas de crucería ojival orientadas hacia el altar mayor.',
    pos: new THREE.Vector3(-21.2, 1.85, 0),
    lookAt: new THREE.Vector3(8.0, 5.2, 0),
    floorPos: new THREE.Vector3(-21.2, 0.06, 0),
  },
  {
    id: 'coro',
    title: 'Coro Monástico y Arcadas',
    subtitle: 'Sillería de coro cisterciense entre los tramos orientales de la nave, iluminada por el claristorio ojival.',
    narration:
      'Avanzamos hacia el coro monástico, donde la comunidad de monjes procedentes de Valbuena celebraba las horas canónicas. Fíjate en la sillería caliza con marcas de cantero medievales y la luz tamizada de las vidrieras en grisalla.',
    pos: new THREE.Vector3(-10.8, 1.85, 0),
    lookAt: new THREE.Vector3(4.5, 6.2, 0),
    floorPos: new THREE.Vector3(-10.8, 0.06, 0),
  },
  {
    id: 'crucero',
    title: 'Crucero y Rosetón Sur',
    subtitle: 'Centro del transepto bajo los cuatro arcos torales apuntados, mirando hacia la Portada Sur y el gran óculo.',
    narration:
      'En el corazón del crucero se alzan los cuatro arcos torales apuntados. Al sur se abre la portada abocinada decorada con puntas de diamante y capiteles vegetales, coronada por el gran rosetón abocinado que baña de luz el transepto.',
    pos: new THREE.Vector3(0, 1.85, -1.5),
    lookAt: new THREE.Vector3(0, 7.6, 13.4),
    floorPos: new THREE.Vector3(0, 0.06, -1.5),
  },
  {
    id: 'capilla-mayor',
    title: 'Capilla Mayor y Ábside Poligonal',
    subtitle: 'Presbiterio elevado con altar mayor, bóveda nervada semihexagonal y tres ventanales ojivales hacia el Este.',
    narration:
      'Subimos al presbiterio de la cabecera triabsidal orientada al Este. La capilla mayor combina un tramo recto con un ábside semihexagonal cubierto por bóveda nervada e iluminado por tres esbeltos ventanales ojivales.',
    pos: new THREE.Vector3(6.8, 2.05, 0),
    lookAt: new THREE.Vector3(13.5, 4.6, 0),
    floorPos: new THREE.Vector3(6.8, 0.39, 0),
  },
  {
    id: 'sacristia',
    title: 'Sacristía Norte Abovedada',
    subtitle: 'Estancia mejor conservada del conjunto real, cubierta por una sólida bóveda de cañón apuntado.',
    narration:
      'Adosada al lado del Evangelio se conserva la sacristía, uno de los espacios mejor preservados del monasterio real, cubierta por una recia bóveda de cañón apuntado que ha resistido siglos de abandono.',
    pos: new THREE.Vector3(5.6, 1.75, -12.1),
    lookAt: new THREE.Vector3(10.5, 3.6, -12.1),
    floorPos: new THREE.Vector3(5.6, 0.06, -12.1),
  },
  {
    id: 'escalera-caracol',
    title: 'Torre y Escalera de Caracol (Ascenso)',
    subtitle: 'Ascenso helicoidal en torno al machón central de piedra, iluminado por estrechas saeteras.',
    narration:
      'Ascendemos ahora por el interior de la torre medieval de caracol adosada al crucero sur. Sus peldaños de piedra giran en espiral alrededor del machón central, iluminados por estrechas saeteras defensivas hasta alcanzar las cubiertas.',
    pos: new THREE.Vector3(-4.5, 3.0, 10.65),
    lookAt: new THREE.Vector3(-5.55, 5.2, 10.65),
    floorPos: new THREE.Vector3(-5.55, 0.06, 10.65),
    spiralClimb: true,
  },
  {
    id: 'mirador-torre',
    title: 'Mirador Superior de la Torre',
    subtitle: 'Vista elevada sobre los arcos torales del crucero, la cabecera poligonal y el valle del río Jarama.',
    narration:
      'Desde la coronación de la torre de caracol se domina la silueta completa del templo cisterciense, el encuentro cruciforme de sus bóvedas y el paraje natural de la Hoz del río Jarama en Retiendas.',
    pos: new THREE.Vector3(-6.2, 13.4, 12.2),
    lookAt: new THREE.Vector3(6.5, 7.5, -1.5),
    floorPos: new THREE.Vector3(-5.55, 11.8, 10.65),
  },
  {
    id: 'claustro-galeria',
    title: 'Galería del Claustro Norte',
    subtitle: 'Paseo claustral bajo arquerías apuntadas mirando al jardín central, la fuente lavabo y la Sala Capitular.',
    narration:
      'Finalizamos el recorrido en la hipótesis reconstructiva del claustro norte, con galerías de arcos apuntados, jardín con cipreses, fuente lavabo central y la portada tripartita de la Sala Capitular.',
    pos: new THREE.Vector3(-14.1, 1.75, -10.9),
    lookAt: new THREE.Vector3(-10.5, 2.6, -18.5),
    floorPos: new THREE.Vector3(-14.1, 0.06, -10.9),
  },
];

// Minimap coordinate mapping: world X [-27..16], Z [-28..16] -> SVG [0..220] x [0..200]
function worldToMap(x: number, z: number): { mx: number; my: number } {
  const mx = ((x + 27) / 43) * 204 + 8;
  const my = ((z + 28) / 44) * 184 + 8;
  return { mx, my };
}

export class InteriorTourController {
  public active = false;
  public autoPlay = false;
  public audioEnabled = false;
  public currentIndex = 0;

  private audioEl: HTMLAudioElement | null = null;
  private audioPlaying = false;
  private playbackRate = 1.0;
  private audioVolume = 0.9;

  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private domElement: HTMLElement;
  private waypointGroup = new THREE.Group();
  private waypointMeshes: THREE.Mesh[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private hoveredMesh: THREE.Mesh | null = null;

  // Smooth transition & spiral climb state
  private transitioning = false;
  private goalPos = new THREE.Vector3();
  private goalTarget = new THREE.Vector3();
  private autoTimer = 0;
  private spiralProgress = 0;
  private spiralActive = false;

  // Keyboard walking state (WASD / Arrows)
  private keys = new Set<string>();
  private walkForward = new THREE.Vector3();
  private walkRight = new THREE.Vector3();
  private walkDelta = new THREE.Vector3();

  // 2D Minimap DOM refs
  private minimapContainer: HTMLElement | null = null;
  private minimapPlayer: SVGGElement | null = null;
  private minimapStopEls: SVGGElement[] = [];

  private onChange?: (stop: InteriorStop, index: number, total: number) => void;

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    controls: OrbitControls,
    domElement: HTMLElement,
    onChange?: (stop: InteriorStop, index: number, total: number) => void
  ) {
    this.camera = camera;
    this.controls = controls;
    this.domElement = domElement;
    this.onChange = onChange;

    this.waypointGroup.name = 'Puntos_Suelo_Tour_Interior';
    this.waypointGroup.visible = false;
    this.buildWaypoints();
    scene.add(this.waypointGroup);

    this.buildMinimap();
    this.bindEvents();
  }

  private buildWaypoints(): void {
    const ringGeo = new THREE.RingGeometry(0.42, 0.62, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const discGeo = new THREE.CircleGeometry(0.4, 24);
    discGeo.rotateX(-Math.PI / 2);

    INTERIOR_STOPS.forEach((stop, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e8c484',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, mat);
      ring.position.copy(stop.floorPos);
      ring.userData.stopIndex = idx;

      const innerMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const disc = new THREE.Mesh(discGeo, innerMat);
      disc.position.y = -0.005;
      disc.userData.stopIndex = idx;
      ring.add(disc);

      this.waypointGroup.add(ring);
      this.waypointMeshes.push(ring, disc);
    });
  }

  private buildMinimap(): void {
    const container = document.getElementById('interior-minimap-svg');
    if (!container) return;
    this.minimapContainer = document.getElementById('interior-minimap');

    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 220 200');
    svg.setAttribute('width', '220');
    svg.setAttribute('height', '200');

    const rect = (x1: number, z1: number, x2: number, z2: number, fill: string, stroke: string) => {
      const p1 = worldToMap(x1, z1);
      const p2 = worldToMap(x2, z2);
      const r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', String(Math.min(p1.mx, p2.mx)));
      r.setAttribute('y', String(Math.min(p1.my, p2.my)));
      r.setAttribute('width', String(Math.abs(p2.mx - p1.mx)));
      r.setAttribute('height', String(Math.abs(p2.my - p1.my)));
      r.setAttribute('fill', fill);
      r.setAttribute('stroke', stroke);
      r.setAttribute('stroke-width', '1.2');
      r.setAttribute('rx', '2');
      return r;
    };

    // Architectural footprint shapes (Latin cross + cloister + sacristy + turret)
    // Cloister North
    svg.appendChild(rect(-24, -26.8, -4.2, -9.2, 'rgba(134, 158, 96, 0.16)', 'rgba(214, 173, 108, 0.38)'));
    svg.appendChild(rect(-19.9, -23.3, -8.3, -12.7, 'rgba(92, 122, 68, 0.3)', 'rgba(214, 173, 108, 0.35)'));
    // Chapter House wing
    svg.appendChild(rect(-4.2, -27.0, 4.2, -13.4, 'rgba(214, 173, 108, 0.14)', 'rgba(214, 173, 108, 0.38)'));
    // Sacristy North
    svg.appendChild(rect(4.2, -14.8, 10.5, -9.4, 'rgba(214, 173, 108, 0.24)', 'rgba(214, 173, 108, 0.6)'));
    // Three-nave body
    svg.appendChild(rect(-25, -9.2, 4.2, 9.2, 'rgba(214, 173, 108, 0.22)', 'rgba(214, 173, 108, 0.65)'));
    // Transept
    svg.appendChild(rect(-4.2, -13.4, 4.2, 13.4, 'rgba(214, 173, 108, 0.26)', 'rgba(214, 173, 108, 0.72)'));
    // Lateral Apses
    svg.appendChild(rect(4.2, -9.4, 10.2, 9.4, 'rgba(214, 173, 108, 0.24)', 'rgba(214, 173, 108, 0.65)'));

    // Polygonal Central Apse
    const apsePts = [
      [10.2, -4.2],
      [13.8, -2.2],
      [13.8, 2.2],
      [10.2, 4.2],
    ]
      .map(([ax, az]) => {
        const p = worldToMap(ax, az);
        return `${p.mx.toFixed(1)},${p.my.toFixed(1)}`;
      })
      .join(' ');
    const apsePoly = document.createElementNS(ns, 'polygon');
    apsePoly.setAttribute('points', apsePts);
    apsePoly.setAttribute('fill', 'rgba(214, 173, 108, 0.32)');
    apsePoly.setAttribute('stroke', 'rgba(214, 173, 108, 0.85)');
    apsePoly.setAttribute('stroke-width', '1.3');
    svg.appendChild(apsePoly);

    // Spiral Stair Turret circle
    const tp = worldToMap(-5.55, 10.65);
    const turretDot = document.createElementNS(ns, 'circle');
    turretDot.setAttribute('cx', String(tp.mx));
    turretDot.setAttribute('cy', String(tp.my));
    turretDot.setAttribute('r', '7');
    turretDot.setAttribute('fill', 'rgba(214, 173, 108, 0.32)');
    turretDot.setAttribute('stroke', 'rgba(214, 173, 108, 0.85)');
    turretDot.setAttribute('stroke-width', '1.2');
    svg.appendChild(turretDot);

    // Cardinal labels (N / E / S / O)
    const addLabel = (txt: string, x: number, y: number) => {
      const t = document.createElementNS(ns, 'text');
      t.setAttribute('x', String(x));
      t.setAttribute('y', String(y));
      t.setAttribute('fill', 'rgba(245, 239, 228, 0.45)');
      t.setAttribute('font-size', '9');
      t.setAttribute('font-weight', '600');
      t.setAttribute('text-anchor', 'middle');
      t.textContent = txt;
      svg.appendChild(t);
    };
    addLabel('N · Claustro', 110, 12);
    addLabel('S · Portada Sur', 110, 196);
    addLabel('E', 212, 118);
    addLabel('O', 9, 118);

    // Clickable stop markers
    INTERIOR_STOPS.forEach((stop, idx) => {
      const p = worldToMap(stop.floorPos.x, stop.floorPos.z);
      const g = document.createElementNS(ns, 'g');
      g.style.cursor = 'pointer';
      g.setAttribute('class', 'minimap-stop');

      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', String(p.mx));
      c.setAttribute('cy', String(p.my));
      c.setAttribute('r', '7.5');
      c.setAttribute('fill', 'rgba(20, 18, 16, 0.88)');
      c.setAttribute('stroke', '#d6ad6c');
      c.setAttribute('stroke-width', '1.4');
      g.appendChild(c);

      const num = document.createElementNS(ns, 'text');
      num.setAttribute('x', String(p.mx));
      num.setAttribute('y', String(p.my + 3));
      num.setAttribute('fill', '#f5efe4');
      num.setAttribute('font-size', '8.5');
      num.setAttribute('font-weight', '700');
      num.setAttribute('text-anchor', 'middle');
      num.textContent = String(idx + 1);
      g.appendChild(num);

      const titleEl = document.createElementNS(ns, 'title');
      titleEl.textContent = `${idx + 1}. ${stop.title}`;
      g.appendChild(titleEl);

      g.addEventListener('click', () => {
        this.autoPlay = false;
        this.goToStop(idx);
      });

      svg.appendChild(g);
      this.minimapStopEls.push(g);
    });

    // Live player marker + directional FOV cone
    const playerG = document.createElementNS(ns, 'g');
    const cone = document.createElementNS(ns, 'path');
    cone.setAttribute('d', 'M 0 0 L 18 -9 A 20 20 0 0 1 18 9 Z');
    cone.setAttribute('fill', 'rgba(228, 190, 130, 0.36)');
    playerG.appendChild(cone);

    const pDot = document.createElementNS(ns, 'circle');
    pDot.setAttribute('r', '4');
    pDot.setAttribute('fill', '#ffffff');
    pDot.setAttribute('stroke', '#d6ad6c');
    pDot.setAttribute('stroke-width', '1.8');
    playerG.appendChild(pDot);

    svg.appendChild(playerG);
    this.minimapPlayer = playerG;

    container.appendChild(svg);
  }

  private updateMinimapUI(): void {
    if (!this.minimapPlayer) return;
    const p = worldToMap(this.camera.position.x, this.camera.position.z);
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const deg = (Math.atan2(dir.z, dir.x) * 180) / Math.PI;
    this.minimapPlayer.setAttribute('transform', `translate(${p.mx.toFixed(1)}, ${p.my.toFixed(1)}) rotate(${deg.toFixed(1)})`);

    this.minimapStopEls.forEach((g, idx) => {
      const circle = g.querySelector('circle');
      const text = g.querySelector('text');
      if (!circle || !text) return;
      const isCur = idx === this.currentIndex;
      circle.setAttribute('fill', isCur ? '#d6ad6c' : 'rgba(20, 18, 16, 0.88)');
      text.setAttribute('fill', isCur ? '#19140e' : '#f5efe4');
    });
  }

  private speakStop(stop: InteriorStop): void {
    this.stopSpeech();
    if (!this.audioEnabled) return;

    // 1. Prefer pre-generated studio-quality Castilian Spanish neural narration MP3 (Issue #7)
    const audioUrl = `${import.meta.env.BASE_URL}audio/tour/${stop.id}.mp3`;
    const audio = new Audio(audioUrl);
    audio.volume = this.audioVolume;
    audio.playbackRate = this.playbackRate;
    this.audioEl = audio;
    this.audioPlaying = true;

    audio.addEventListener('ended', () => {
      this.audioPlaying = false;
      // Smoothly trigger next stop in Auto-paseo shortly after narration finishes
      if (this.active && this.autoPlay) {
        this.autoTimer = 5.6;
      }
    });

    audio.addEventListener('error', () => {
      this.audioPlaying = false;
      this.speakFallbackWebSpeech(stop);
    });

    audio.play().catch(() => {
      this.audioPlaying = false;
      this.speakFallbackWebSpeech(stop);
    });
  }

  private speakFallbackWebSpeech(stop: InteriorStop): void {
    if (!this.audioEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(`${stop.title}. ${stop.narration}`);
    utter.lang = 'es-ES';
    utter.rate = this.playbackRate;
    utter.volume = this.audioVolume;

    const voices = window.speechSynthesis.getVoices();
    const esVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (esVoice) utter.voice = esVoice;

    this.audioPlaying = true;
    utter.onend = () => {
      this.audioPlaying = false;
      if (this.active && this.autoPlay) this.autoTimer = 5.6;
    };
    window.speechSynthesis.speak(utter);
  }

  public stopSpeech(): void {
    this.audioPlaying = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
    if (this.audioEl) this.audioEl.playbackRate = rate;
  }

  public setVolume(vol: number): void {
    this.audioVolume = Math.max(0, Math.min(1, vol));
    if (this.audioEl) this.audioEl.volume = this.audioVolume;
  }

  public isAudioPlaying(): boolean {
    return this.audioPlaying;
  }

  public toggleAudio(): boolean {
    this.audioEnabled = !this.audioEnabled;
    if (this.audioEnabled && this.active) {
      this.speakStop(INTERIOR_STOPS[this.currentIndex]);
    } else {
      this.stopSpeech();
    }
    return this.audioEnabled;
  }

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
        if (this.active) {
          this.transitioning = false;
          this.spiralActive = false;
          this.autoPlay = false;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.domElement.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      this.updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.waypointMeshes, false);
      const hit = hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
      this.hoveredMesh = hit;
      this.domElement.style.cursor = hit ? 'pointer' : '';
    });

    this.domElement.addEventListener('click', (e) => {
      if (!this.active) return;
      this.updatePointer(e);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.waypointMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.stopIndex;
        if (typeof idx === 'number') {
          this.autoPlay = false;
          this.goToStop(idx);
        }
      }
    });
  }

  private updatePointer(e: PointerEvent | MouseEvent): void {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  public enter(startIndex = 0): void {
    this.active = true;
    this.waypointGroup.visible = true;
    if (this.minimapContainer) this.minimapContainer.hidden = false;
    this.controls.minDistance = 0.25;
    this.controls.maxDistance = 12;
    this.controls.maxPolarAngle = Math.PI * 0.85;
    this.controls.rotateSpeed = 0.65;
    this.goToStop(startIndex);
  }

  public exit(): void {
    this.active = false;
    this.autoPlay = false;
    this.transitioning = false;
    this.spiralActive = false;
    this.waypointGroup.visible = false;
    if (this.minimapContainer) this.minimapContainer.hidden = true;
    this.stopSpeech();
    this.domElement.style.cursor = '';
    this.controls.minDistance = 4;
    this.controls.maxDistance = 145;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.rotateSpeed = 1.0;
  }

  public goToStop(index: number): void {
    const total = INTERIOR_STOPS.length;
    this.currentIndex = ((index % total) + total) % total;
    const stop = INTERIOR_STOPS[this.currentIndex];

    this.spiralActive = Boolean(stop.spiralClimb);
    this.spiralProgress = 0;

    const dir = new THREE.Vector3().subVectors(stop.lookAt, stop.pos).normalize();
    this.goalPos.copy(stop.pos);
    this.goalTarget.copy(stop.pos).addScaledVector(dir, 0.55);
    this.transitioning = true;
    this.autoTimer = 0;

    this.onChange?.(stop, this.currentIndex, total);
    this.speakStop(stop);
  }

  public next(): void {
    this.goToStop(this.currentIndex + 1);
  }

  public prev(): void {
    this.goToStop(this.currentIndex - 1);
  }

  public toggleAutoPlay(): boolean {
    this.autoPlay = !this.autoPlay;
    this.autoTimer = 0;
    return this.autoPlay;
  }

  public update(delta: number, elapsed: number): void {
    if (!this.active) return;

    // Animate floor waypoint rings
    this.waypointGroup.children.forEach((child, idx) => {
      const isCurrent = idx === this.currentIndex;
      const isHovered = this.hoveredMesh?.userData.stopIndex === idx;
      const pulse = 1 + Math.sin(elapsed * 3.0 + idx) * 0.08;
      const scale = isHovered ? 1.28 : isCurrent ? 1.12 * pulse : pulse;
      child.scale.setScalar(scale);

      const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
      mat.color.set(isCurrent ? '#ffffff' : isHovered ? '#ffe09e' : '#d6ad6c');
      mat.opacity = isCurrent ? 0.95 : isHovered ? 0.95 : 0.65;
    });

    // Animated helical ascent inside the Spiral Stair Turret!
    if (this.spiralActive && !this.transitioning) {
      this.spiralProgress = Math.min(1, this.spiralProgress + delta * 0.14);
      const turretX = -5.55;
      const turretZ = 10.65;
      const radius = 0.95;
      const angle = this.spiralProgress * Math.PI * 3.2;
      const y = 2.8 + this.spiralProgress * 7.2;

      this.camera.position.set(
        turretX + Math.cos(angle) * radius,
        y,
        turretZ + Math.sin(angle) * radius
      );
      const lookAngle = angle + 0.65;
      this.controls.target.set(
        turretX + Math.cos(lookAngle) * radius * 0.65,
        y + 0.55,
        turretZ + Math.sin(lookAngle) * radius * 0.65
      );
    }

    // Smooth camera glide to selected interior stop
    if (this.transitioning) {
      const lerpFactor = Math.min(1, delta * 3.8);
      this.camera.position.lerp(this.goalPos, lerpFactor);
      this.controls.target.lerp(this.goalTarget, lerpFactor);
      if (this.camera.position.distanceTo(this.goalPos) < 0.08) {
        this.transitioning = false;
      }
    }

    // Auto-play progression through interior stops (waits for neural audio narration to finish!)
    if (this.autoPlay && !this.transitioning) {
      if (!this.spiralActive) {
        const dir = new THREE.Vector3().subVectors(this.controls.target, this.camera.position);
        dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), delta * 0.14);
        this.controls.target.copy(this.camera.position).add(dir);
      }

      if (!this.audioEnabled || !this.audioPlaying) {
        this.autoTimer += delta;
        if (this.autoTimer > (this.spiralActive ? 8.5 : 7.0)) {
          this.next();
        }
      }
    }

    // Intuitive eye-level WASD / Arrow-key walking
    if (this.keys.size > 0) {
      const speed = 5.2 * delta;
      this.camera.getWorldDirection(this.walkForward);
      this.walkForward.y = 0;
      if (this.walkForward.lengthSq() > 0.0001) this.walkForward.normalize();
      this.walkRight.crossVectors(this.walkForward, new THREE.Vector3(0, 1, 0)).normalize();

      this.walkDelta.set(0, 0, 0);
      if (this.keys.has('w') || this.keys.has('arrowup')) this.walkDelta.addScaledVector(this.walkForward, speed);
      if (this.keys.has('s') || this.keys.has('arrowdown')) this.walkDelta.addScaledVector(this.walkForward, -speed);
      if (this.keys.has('d') || this.keys.has('arrowright')) this.walkDelta.addScaledVector(this.walkRight, speed);
      if (this.keys.has('a') || this.keys.has('arrowleft')) this.walkDelta.addScaledVector(this.walkRight, -speed);

      this.camera.position.add(this.walkDelta);
      this.controls.target.add(this.walkDelta);

      const inPresbytery = this.camera.position.x > 4.2 && Math.abs(this.camera.position.z) < 4.5;
      const onTowerTop = this.currentIndex === 6;
      if (!onTowerTop) {
        const targetEyeY = inPresbytery ? 2.05 : 1.8;
        this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetEyeY, 0.12);
      }
    }

    this.updateMinimapUI();
  }
}
