import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface InteriorStop {
  id: string;
  title: string;
  subtitle: string;
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
  floorPos: THREE.Vector3;
}

export const INTERIOR_STOPS: InteriorStop[] = [
  {
    id: 'nave-pies',
    title: 'Pies de la Nave Central',
    subtitle: 'Perspectiva axial de las tres naves, pilares octogonales con columnas adosadas y bóvedas de crucería.',
    pos: new THREE.Vector3(-21.2, 1.85, 0),
    lookAt: new THREE.Vector3(8.0, 5.2, 0),
    floorPos: new THREE.Vector3(-21.2, 0.06, 0),
  },
  {
    id: 'coro',
    title: 'Coro Monástico y Arcadas',
    subtitle: 'Sillería de coro cisterciense entre los tramos orientales de la nave, iluminada por el claristorio ojival.',
    pos: new THREE.Vector3(-10.8, 1.85, 0),
    lookAt: new THREE.Vector3(4.5, 6.2, 0),
    floorPos: new THREE.Vector3(-10.8, 0.06, 0),
  },
  {
    id: 'crucero',
    title: 'Crucero y Rosetón Sur',
    subtitle: 'Centro del transepto bajo los cuatro arcos torales apuntados, mirando hacia la Portada Sur y el gran óculo.',
    pos: new THREE.Vector3(0, 1.85, -1.5),
    lookAt: new THREE.Vector3(0, 7.6, 13.4),
    floorPos: new THREE.Vector3(0, 0.06, -1.5),
  },
  {
    id: 'capilla-mayor',
    title: 'Capilla Mayor y Ábside Poligonal',
    subtitle: 'Presbiterio elevado con altar mayor, bóveda nervada semihexagonal y tres ventanales ojivales hacia el Este.',
    pos: new THREE.Vector3(6.8, 2.05, 0),
    lookAt: new THREE.Vector3(13.5, 4.6, 0),
    floorPos: new THREE.Vector3(6.8, 0.39, 0),
  },
  {
    id: 'sacristia',
    title: 'Sacristía Norte Abovedada',
    subtitle: 'Estancia mejor conservada del conjunto real, cubierta por una sólida bóveda de cañón apuntado.',
    pos: new THREE.Vector3(5.6, 1.75, -12.1),
    lookAt: new THREE.Vector3(10.5, 3.6, -12.1),
    floorPos: new THREE.Vector3(5.6, 0.06, -12.1),
  },
  {
    id: 'claustro-galeria',
    title: 'Galería del Claustro Norte',
    subtitle: 'Paseo claustral bajo arquerías apuntadas mirando al jardín central, la fuente lavabo y la Sala Capitular.',
    pos: new THREE.Vector3(-14.1, 1.75, -10.9),
    lookAt: new THREE.Vector3(-10.5, 2.6, -18.5),
    floorPos: new THREE.Vector3(-14.1, 0.06, -10.9),
  },
];

export class InteriorTourController {
  public active = false;
  public autoPlay = false;
  public currentIndex = 0;

  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private domElement: HTMLElement;
  private waypointGroup = new THREE.Group();
  private waypointMeshes: THREE.Mesh[] = [];
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private hoveredMesh: THREE.Mesh | null = null;

  // Smooth transition state
  private transitioning = false;
  private goalPos = new THREE.Vector3();
  private goalTarget = new THREE.Vector3();
  private autoTimer = 0;

  // Keyboard walking state (WASD / Arrows)
  private keys = new Set<string>();
  private walkForward = new THREE.Vector3();
  private walkRight = new THREE.Vector3();
  private walkDelta = new THREE.Vector3();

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

  private bindEvents(): void {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        this.keys.add(k);
        if (this.active) {
          this.transitioning = false;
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
    // Allow natural 360° head-turn inside the church without swinging through walls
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
    this.waypointGroup.visible = false;
    this.domElement.style.cursor = '';
    // Restore exterior orbit limits
    this.controls.minDistance = 4;
    this.controls.maxDistance = 145;
    this.controls.maxPolarAngle = Math.PI * 0.492;
    this.controls.rotateSpeed = 1.0;
  }

  public goToStop(index: number): void {
    const total = INTERIOR_STOPS.length;
    this.currentIndex = ((index % total) + total) % total;
    const stop = INTERIOR_STOPS[this.currentIndex];

    // Place OrbitControls target 0.55m in front of camera along lookAt direction for natural 360° look-around!
    const dir = new THREE.Vector3().subVectors(stop.lookAt, stop.pos).normalize();
    this.goalPos.copy(stop.pos);
    this.goalTarget.copy(stop.pos).addScaledVector(dir, 0.55);
    this.transitioning = true;
    this.autoTimer = 0;

    this.onChange?.(stop, this.currentIndex, total);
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

    // Animate floor waypoint rings (subtle breathing pulse + hover highlight)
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

    // Smooth camera glide to selected interior stop
    if (this.transitioning) {
      const lerpFactor = Math.min(1, delta * 3.8);
      this.camera.position.lerp(this.goalPos, lerpFactor);
      this.controls.target.lerp(this.goalTarget, lerpFactor);
      if (this.camera.position.distanceTo(this.goalPos) < 0.08) {
        this.transitioning = false;
      }
    }

    // Auto-play progression through interior stops
    if (this.autoPlay && !this.transitioning) {
      this.autoTimer += delta;
      // Gently pan head around while admiring each interior station
      const dir = new THREE.Vector3().subVectors(this.controls.target, this.camera.position);
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), delta * 0.14);
      this.controls.target.copy(this.camera.position).add(dir);

      if (this.autoTimer > 6.5) {
        this.next();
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

      // Keep human eye-level inside the monastery floor bounds
      const inPresbytery = this.camera.position.x > 4.2 && Math.abs(this.camera.position.z) < 4.5;
      const targetEyeY = inPresbytery ? 2.05 : 1.8;
      this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, targetEyeY, 0.12);
    }
  }
}
