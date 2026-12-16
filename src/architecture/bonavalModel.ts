import * as THREE from 'three';
import { BonavalMaterials } from '../materials';
import {
  createBasilicanWestFacade,
  createButtress,
  createCistercianPier,
  createCorbelCornice,
  createGableRoof,
  createJaggedWall,
  createPointedArch,
  createPointedBarrelVault,
  createPolygonalApseRoof,
  createPolygonalApseVault,
  createPortalDoors,
  createRibbedVault,
  createRoseWindow,
  createSpiralStaircase,
  createSplayedPortal,
  createWallWithPointedOpening,
  enableShadows,
} from './geometryHelpers';

export type ViewMode = 'ruins' | 'reconstructed' | 'compare';
export type TimelineEra = '1164' | '1300' | '1821' | '2018';

export interface BonavalAssembly {
  root: THREE.Group;
  ruinsBaseGroup: THREE.Group;
  ruinsOnlyGroup: THREE.Group;
  reconstructedGroup: THREE.Group;
  setMode: (mode: ViewMode, compareRatio?: number) => void;
  setTimelineEra: (era: TimelineEra) => void;
  setScientificOverlay: (enabled: boolean) => void;
}

function makeBox(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * Builds the architecturally aligned, dual-state 3D model of the
 * Monasterio de Santa María de Bonaval (Retiendas, Guadalajara).
 *
 * Orientation:
 *   +X = East (Cabecera / Triple Apse)
 *   -X = West (Three Naves / Basilican West Facade)
 *   +Z = South (Portada Sur, Rose Window, Spiral Stair Turret, South Aisle)
 *   -Z = North (Sacristy, North Transept, North Cloister & Chapter House)
 */
export function buildBonavalMonastery(materials: BonavalMaterials): BonavalAssembly {
  const root = new THREE.Group();
  root.name = 'Monasterio_Santa_Maria_de_Bonaval';

  // 1. Standing historic masonry visible in BOTH ruins and reconstructed modes (zero z-fighting!)
  const ruinsBaseGroup = new THREE.Group();
  ruinsBaseGroup.name = 'Fabrica_Historica_Conservada';
  root.add(ruinsBaseGroup);

  // 2. Elements ONLY visible in Ruins mode (jagged ruin walls, fallen blocks, consolidation gravel)
  const ruinsOnlyGroup = new THREE.Group();
  ruinsOnlyGroup.name = 'Elementos_Estado_Ruina';
  root.add(ruinsOnlyGroup);

  // 3. Reconstructed historical architecture (upper walls, roofs, vaults, doors, west naves, cloister)
  const reconstructedGroup = new THREE.Group();
  reconstructedGroup.name = 'Reconstruccion_Historica_Cisterciense';
  root.add(reconstructedGroup);

  // 4. Foundational construction phase (c. 1164-1220): medieval timber scaffolding & nave masonry in progress
  const foundationalGroup = new THREE.Group();
  foundationalGroup.name = 'Fase_Fundacional_Obras_1164';
  foundationalGroup.visible = false;
  root.add(foundationalGroup);

  // 5. Modern 2018 JCCM consolidation elements (gravel + interpretive lectern — hidden in 1821 abandonment era!)
  const consolidation2018Group = new THREE.Group();
  consolidation2018Group.name = 'Consolidacion_JCCM_2018';
  root.add(consolidation2018Group);

  const stoneRuin = materials.ashlarRuins;
  const stoneSouth = materials.ashlarSouthWeathered;
  const stoneNorth = materials.ashlarNorthMossy;
  const stoneNew = materials.ashlar;
  const trim = materials.ashlarTrim;
  const rubble = materials.rubble;
  const vaultMat = materials.vaultPlaster;
  const roofMat = materials.roofTile;
  const floorMat = materials.flagstone;
  const woodMat = materials.wood;
  const ironMat = materials.iron;
  const glassMat = materials.glass;

  const MAIN_EAVES_H = 13.6;
  const MAIN_RIDGE_RISE = 3.2;

  // =========================================================================
  // A. FLOOR PLINTH & PAVING
  // =========================================================================
  ruinsBaseGroup.add(makeBox(36.0, 0.56, 19.6, -7.2, -0.28, 0, floorMat));
  ruinsBaseGroup.add(makeBox(10.0, 0.56, 28.0, 0, -0.28, 0, floorMat));
  ruinsBaseGroup.add(makeBox(11.6, 0.56, 19.6, 9.8, -0.28, 0, floorMat));

  // Elevated presbytery steps (gradas del presbiterio)
  ruinsBaseGroup.add(makeBox(10.2, 0.34, 8.2, 9.5, 0.17, 0, trim));

  // Consolidation gravel patches (only visible in 2018 consolidated ruins, not in 1821 abandonment)
  consolidation2018Group.add(makeBox(20.6, 0.06, 17.8, -14.7, 0.03, 0, materials.gravel));

  // =========================================================================
  // B. CROSSING (EL CRUCERO) — 4 Monumental Piers & Soaring Pointed Arches
  // =========================================================================
  const crossingPierCoords: [number, number][] = [
    [4.2, 4.2],
    [4.2, -4.2],
    [-4.2, 4.2],
    [-4.2, -4.2],
  ];

  for (const [px, pz] of crossingPierCoords) {
    const pier = createCistercianPier(8.4, 0.85, stoneRuin, trim);
    pier.position.set(px, 0, pz);
    ruinsBaseGroup.add(pier);
  }

  // Four soaring crossing pointed arches (arcos torales)
  const archSpan = 7.0;
  const archRise = 4.1;
  for (const xPos of [4.2, -4.2]) {
    const arch = createPointedArch(archSpan, archRise, 0.65, 1.05, trim, 18);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(xPos, 8.4, 0);
    ruinsBaseGroup.add(arch);
  }
  for (const zPos of [4.2, -4.2]) {
    const arch = createPointedArch(archSpan, archRise, 0.65, 1.05, trim, 18);
    arch.position.set(0, 8.4, zPos);
    ruinsBaseGroup.add(arch);
  }

  // Reconstructed crossing ribbed vault
  const crossingVault = createRibbedVault(8.4, 8.4, 4.3, vaultMat, trim);
  crossingVault.position.set(0, 8.5, 0);
  reconstructedGroup.add(crossingVault);

  // =========================================================================
  // C. LA CABECERA (EAST END) — Semi-hexagonal Central Apse + 2 Flat Lateral Apses
  // =========================================================================
  const APSE_WALL_H = 11.4;
  const APSE_RIDGE_RISE = 2.65;

  // Presbytery north & south side walls with pointed communication arches into lateral chapels
  for (const side of [-1, 1]) {
    const presbWall = createWallWithPointedOpening(
      6.0,
      APSE_WALL_H,
      0.92,
      3.4,
      4.4,
      2.2,
      stoneRuin,
      0
    );
    presbWall.position.set(7.2, 0, side * 4.2);
    ruinsBaseGroup.add(presbWall);

    const cornice = createCorbelCornice(6.2, trim);
    cornice.position.set(7.2, APSE_WALL_H - 0.15, side * 4.65);
    if (side === -1) cornice.rotation.y = Math.PI;
    ruinsBaseGroup.add(cornice);
  }

  // Polygonal (3-sided semi-hexagonal) central apse walls from X=10.2 to X=13.8
  const apseVerts: [number, number][] = [
    [10.2, -4.2],
    [13.8, -2.2],
    [13.8, 2.2],
    [10.2, 4.2],
  ];

  for (let i = 0; i < 3; i++) {
    const [x1, z1] = apseVerts[i];
    const [x2, z2] = apseVerts[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLen = Math.hypot(dx, dz);
    const angle = Math.atan2(dz, dx);

    // Anisotropic weathering (Gómez-Heras et al., Sensors 2024, PMC11086225):
    // i=0 (NE face) -> cooler mossy north stone; i=1 (East) -> standard ruin stone; i=2 (SE/South face) -> salt-weathered south stone!
    const faceMat = i === 0 ? stoneNorth : i === 2 ? stoneSouth : stoneRuin;

    const wall = createWallWithPointedOpening(
      segLen + 0.35,
      APSE_WALL_H,
      0.95,
      1.55,
      6.2,
      1.35,
      faceMat,
      2.8
    );
    wall.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    wall.rotation.y = -angle;
    ruinsBaseGroup.add(wall);

    // Splayed lancet window frame
    const frame = createPointedArch(1.55, 1.35, 0.22, 1.05, trim, 12);
    frame.position.set((x1 + x2) * 0.5, 6.2, (z1 + z2) * 0.5);
    frame.rotation.y = -angle;
    ruinsBaseGroup.add(frame);

    // Eaves cornice with corbels on each polygonal apse face
    const apseCornice = createCorbelCornice(segLen + 0.2, trim, 0.65);
    const nx = -dz / segLen;
    const nz = dx / segLen;
    apseCornice.position.set(
      (x1 + x2) * 0.5 + nx * 0.48,
      APSE_WALL_H - 0.15,
      (z1 + z2) * 0.5 + nz * 0.48
    );
    apseCornice.rotation.y = -angle;
    ruinsBaseGroup.add(apseCornice);

    // Leaded Cistercian glass in Reconstructed mode
    const glassPane = makeBox(1.48, 4.5, 0.08, (x1 + x2) * 0.5, 5.1, (z1 + z2) * 0.5, glassMat);
    glassPane.rotation.y = -angle;
    reconstructedGroup.add(glassPane);
  }

  // Heavy stepped buttresses at the 4 polygonal apse vertices
  for (let i = 0; i < apseVerts.length; i++) {
    const [vx, vz] = apseVerts[i];
    const outAngle = Math.atan2(vz, vx - 9.2);
    const buttress = createButtress(1.12, 10.6, 1.5, stoneRuin);
    buttress.position.set(vx, 0, vz);
    buttress.rotation.y = -outAngle + Math.PI / 2;
    ruinsBaseGroup.add(buttress);
  }

  // Presbytery sexpartite ribbed vault (bóveda sexpartita documentada en Bonaval!) + semi-hexagonal apse vault
  const presbVault = createRibbedVault(6.0, 8.4, 3.1, vaultMat, trim, true);
  presbVault.position.set(7.2, 8.3, 0);
  ruinsBaseGroup.add(presbVault);

  const apseVault = createPolygonalApseVault(
    apseVerts,
    8.3,
    10.4,
    11.15,
    vaultMat,
    trim
  );
  ruinsBaseGroup.add(apseVault);

  // Reconstructed presbytery gable roof (no east gable wall — joins seamlessly into polygonal apse roof!)
  const presbRoof = createGableRoof(
    6.0,
    9.0,
    APSE_RIDGE_RISE,
    0.38,
    roofMat,
    stoneNew,
    true,
    false
  );
  presbRoof.position.set(7.2, APSE_WALL_H, 0);
  reconstructedGroup.add(presbRoof);

  // Exact custom hipped polygonal apse roof meeting presbytery ridge at (10.2, 11.4 + 2.65, 0)
  const apseHippedRoof = createPolygonalApseRoof(
    apseVerts,
    APSE_WALL_H,
    10.2,
    APSE_WALL_H + APSE_RIDGE_RISE + 0.05,
    0.45,
    roofMat
  );
  reconstructedGroup.add(apseHippedRoof);

  // Stone high altar in central apse (reconstructed) + bronze cross & candelabras
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: '#6b5738',
    roughness: 0.35,
    metalness: 0.78,
  });
  reconstructedGroup.add(
    makeBox(1.8, 0.25, 3.2, 11.1, 0.45, 0, trim),
    makeBox(1.3, 1.05, 2.6, 11.1, 1.05, 0, trim),
    makeBox(1.5, 0.16, 2.9, 11.1, 1.62, 0, trim),
    // Simple Cistercian altar cross
    makeBox(0.08, 0.95, 0.08, 11.4, 2.18, 0, bronzeMat),
    makeBox(0.08, 0.08, 0.55, 11.4, 2.38, 0, bronzeMat)
  );
  // Two altar candelabras with soft warm flames
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
  for (const cz of [-1.05, 1.05]) {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.48, 8), bronzeMat);
    stand.position.set(11.3, 1.94, cz);
    const candle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.035, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: '#f3ebd8', roughness: 0.7 })
    );
    candle.position.set(11.3, 2.32, cz);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), flameMat);
    flame.position.set(11.3, 2.5, cz);
    reconstructedGroup.add(stand, candle, flame);
  }

  // Austere Cistercian wooden choir stalls (Sillería de coro) in eastern nave bays
  for (const side of [-1, 1]) {
    const stallZ = side * 3.15;
    // Backrest & bench along X = -6.0 to -14.0
    reconstructedGroup.add(makeBox(8.2, 1.95, 0.18, -10.0, 0.98, stallZ + side * 0.35, woodMat));
    reconstructedGroup.add(makeBox(8.2, 0.55, 0.65, -10.0, 0.28, stallZ, woodMat));
    // Lectern desk in front of choir stalls
    reconstructedGroup.add(makeBox(7.8, 0.92, 0.38, -10.0, 0.46, stallZ - side * 0.82, woodMat));
  }

  // Subtle warm interior architectural bounce lights so Gothic vaults, ribs & capitals stay rich & legible
  const interiorLights: [number, number, number, number, number][] = [
    [10.8, 5.8, 0, 12, 22],     // Capilla Mayor
    [0, 7.2, 0, 10, 26],        // Crucero & bóveda central
    [-11.5, 6.5, 0, 9, 26],     // Nave central y coro
    [-20.5, 6.0, 0, 7, 22],     // Pies de la iglesia
    [7.4, 3.8, -12.1, 8, 14],   // Sacristía norte
    [-14.1, 3.2, -12.8, 6, 16], // Galería sur del claustro
  ];
  for (const [lx, ly, lz, intensity, dist] of interiorLights) {
    const pt = new THREE.PointLight('#ffdca8', intensity, dist, 1.6);
    pt.position.set(lx, ly, lz);
    reconstructedGroup.add(pt);
  }

  // =========================================================================
  // D. LATERAL RECTANGULAR APSES (Capillas de Epístola y Evangelio)
  // =========================================================================
  for (const side of [-1, 1]) {
    const zCenter = side * 6.8;
    const zOuter = side * 9.4;

    ruinsBaseGroup.add(
      makeBox(6.4, 8.8, 0.9, 7.2, 4.4, zOuter, side === 1 ? stoneSouth : stoneNorth)
    );

    const latCornice = createCorbelCornice(6.4, trim);
    latCornice.position.set(7.2, 8.68, zOuter + side * 0.45);
    if (side === -1) latCornice.rotation.y = Math.PI;
    ruinsBaseGroup.add(latCornice);

    const eastWall = createWallWithPointedOpening(5.4, 8.8, 0.95, 1.2, 5.0, 1.1, stoneRuin, 2.4);
    eastWall.rotation.y = Math.PI / 2;
    eastWall.position.set(10.2, 0, zCenter);
    ruinsBaseGroup.add(eastWall);

    const bEast = createButtress(0.95, 8.2, 1.2, stoneRuin);
    bEast.position.set(10.3, 0, zOuter);
    bEast.rotation.y = Math.PI / 2;
    ruinsBaseGroup.add(bEast);

    const latVault = createPointedBarrelVault(5.0, 2.5, 6.0, 0.45, vaultMat);
    latVault.rotation.y = Math.PI / 2;
    latVault.position.set(7.2, 6.2, zCenter);
    ruinsBaseGroup.add(latVault);

    reconstructedGroup.add(makeBox(0.08, 3.6, 1.15, 10.2, 4.2, zCenter, glassMat));

    const latRoof = createGableRoof(6.2, 5.4, 1.85, 0.3, roofMat, stoneNew, false, true);
    latRoof.position.set(7.2, 8.8, zCenter);
    reconstructedGroup.add(latRoof);
  }

  // =========================================================================
  // E. LA SACRISTÍA (North of North Apse — Well-preserved barrel-vaulted space)
  // =========================================================================
  const sacX = 7.4;
  const sacZ = -12.1;
  const sacW = 6.2;
  const sacD = 5.4;

  ruinsBaseGroup.add(makeBox(sacW, 5.6, 0.85, sacX, 2.8, sacZ - sacD * 0.5, stoneNorth));
  const sacEast = createWallWithPointedOpening(sacD, 5.6, 0.85, 0.9, 3.2, 0.75, stoneRuin, 1.8);
  sacEast.rotation.y = Math.PI / 2;
  sacEast.position.set(sacX + sacW * 0.5, 0, sacZ);
  ruinsBaseGroup.add(sacEast);

  const sacWest = createWallWithPointedOpening(sacD, 5.6, 0.85, 1.6, 2.4, 0.8, stoneRuin, 0);
  sacWest.rotation.y = Math.PI / 2;
  sacWest.position.set(sacX - sacW * 0.5, 0, sacZ);
  ruinsBaseGroup.add(sacWest);

  const sacVault = createPointedBarrelVault(sacD - 0.5, 2.2, sacW, 0.45, vaultMat);
  sacVault.rotation.y = Math.PI / 2;
  sacVault.position.set(sacX, 5.2, sacZ);
  ruinsBaseGroup.add(sacVault);

  for (const bx of [sacX - 2.4, sacX + 2.4]) {
    const sb = createButtress(0.85, 5.2, 1.0, stoneRuin);
    sb.position.set(bx, 0, sacZ - sacD * 0.5);
    sb.rotation.y = Math.PI;
    ruinsBaseGroup.add(sb);
  }

  const sacRoof = createGableRoof(sacW, sacD + 0.4, 1.6, 0.3, roofMat, stoneNew, false, true);
  sacRoof.position.set(sacX, 7.3, sacZ);
  reconstructedGroup.add(sacRoof);

  // =========================================================================
  // F. TRANSEPT ARMS (CRUCERO SUR Y NORTE) + ICONIC PORTADA SUR & ROSETÓN
  // =========================================================================
  const southWallZ = 13.4;

  // --- SOUTH TRANSEPT (+Z: 4.2 to 13.4) ---
  // East & West side walls reaching full MAIN_EAVES_H (13.6) cleanly
  ruinsBaseGroup.add(makeBox(0.95, 12.2, 4.2, 4.2, 6.1, 11.4, stoneRuin));
  reconstructedGroup.add(makeBox(0.95, 1.45, 9.2, 4.2, 12.88, 8.8, stoneNew));

  const sApseArch = createPointedArch(4.4, 2.6, 0.55, 0.95, trim, 14);
  sApseArch.rotation.y = Math.PI / 2;
  sApseArch.position.set(4.2, 6.2, 6.8);
  ruinsBaseGroup.add(sApseArch);

  ruinsBaseGroup.add(makeBox(0.95, 12.2, 4.2, -4.2, 6.1, 11.4, stoneRuin));
  reconstructedGroup.add(makeBox(0.95, 1.45, 9.2, -4.2, 12.88, 8.8, stoneNew));

  const sAisleTranseptArch = createPointedArch(4.4, 2.6, 0.55, 0.95, trim, 14);
  sAisleTranseptArch.rotation.y = Math.PI / 2;
  sAisleTranseptArch.position.set(-4.2, 6.2, 6.8);
  ruinsBaseGroup.add(sAisleTranseptArch);

  // South Transept Facade Wall (Z = 13.4, height 13.6 matching eaves!)
  const southFacadeShape = new THREE.Shape();
  southFacadeShape.moveTo(-4.7, 0);
  southFacadeShape.lineTo(4.7, 0);
  southFacadeShape.lineTo(4.7, MAIN_EAVES_H);
  southFacadeShape.lineTo(-4.7, MAIN_EAVES_H);
  southFacadeShape.closePath();

  const portalHole = new THREE.Path();
  portalHole.moveTo(-1.85, 0);
  portalHole.lineTo(1.85, 0);
  portalHole.lineTo(1.85, 3.2);
  portalHole.lineTo(0, 5.2);
  portalHole.lineTo(-1.85, 3.2);
  portalHole.closePath();
  southFacadeShape.holes.push(portalHole);

  const roseHole = new THREE.Path();
  roseHole.absarc(0, 9.1, 1.68, 0, Math.PI * 2, true);
  southFacadeShape.holes.push(roseHole);

  const southFacadeGeo = new THREE.ExtrudeGeometry(southFacadeShape, {
    depth: 1.1,
    bevelEnabled: false,
  });
  southFacadeGeo.translate(0, 0, -0.55);
  const southFacade = new THREE.Mesh(southFacadeGeo, stoneSouth);
  southFacade.position.set(0, 0, southWallZ);
  southFacade.castShadow = true;
  southFacade.receiveShadow = true;
  ruinsBaseGroup.add(southFacade);

  // Horizontal stringcourse (imposta) separating portal zone from rose window
  ruinsBaseGroup.add(makeBox(9.6, 0.22, 1.32, 0, 6.45, southWallZ, trim));

  // Corner buttresses flanking the South Transept Facade
  for (const side of [-1, 1]) {
    const sb = createButtress(1.15, 12.2, 1.45, stoneRuin);
    sb.position.set(side * 4.35, 0, southWallZ + 0.45);
    ruinsBaseGroup.add(sb);
  }

  // Iconic Portada Sur stone archivolts (ONLY in ruinsBaseGroup — zero duplication!)
  const portadaSurBase = createSplayedPortal(4.3, 5.6, stoneRuin, trim);
  portadaSurBase.position.set(0, 0, southWallZ + 0.35);
  ruinsBaseGroup.add(portadaSurBase);

  // Oak monastic double doors with iron hinges (ONLY in reconstructedGroup!)
  const portadaSurDoors = createPortalDoors(4.3, 5.6, woodMat, ironMat);
  portadaSurDoors.position.set(0, 0, southWallZ + 0.35);
  reconstructedGroup.add(portadaSurDoors);

  // Monumental Rosetón / Óculo Sur
  const roseBase = createRoseWindow(1.72, trim, glassMat, false);
  roseBase.position.set(0, 9.1, southWallZ + 0.3);
  ruinsBaseGroup.add(roseBase);

  const roseGlass = new THREE.Mesh(new THREE.CircleGeometry(1.66, 28), glassMat);
  roseGlass.position.set(0, 9.1, southWallZ + 0.14);
  reconstructedGroup.add(roseGlass);

  // South Transept pointed barrel vault (reconstructed)
  const sTranseptVault = createPointedBarrelVault(7.6, 3.8, 9.0, 0.5, vaultMat);
  sTranseptVault.position.set(0, 8.6, 8.8);
  reconstructedGroup.add(sTranseptVault);

  // --- SPIRAL STAIR TURRET (TORRE Y ESCALERA DE CARACOL) ---
  // Cleanly nested in exterior re-entrant corner between South Transept (-4.2) & South Aisle (+9.2)
  const turretX = -5.55;
  const turretZ = 10.65;
  const turretR = 1.92;
  const turretBaseH = 12.2;

  const turretOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR, turretR + 0.1, turretBaseH, 16, 1, true),
    stoneRuin
  );
  turretOuter.position.set(turretX, turretBaseH * 0.5, turretZ);
  turretOuter.castShadow = true;
  turretOuter.receiveShadow = true;
  ruinsBaseGroup.add(turretOuter);

  const turretInnerMat = stoneRuin.clone();
  turretInnerMat.side = THREE.BackSide;
  const turretInner = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR - 0.42, turretR - 0.42, turretBaseH, 16, 1, true),
    turretInnerMat
  );
  turretInner.position.set(turretX, turretBaseH * 0.5, turretZ);
  ruinsBaseGroup.add(turretInner);

  // Recessed dark stone arrow-slits (saeteras)
  for (let i = 0; i < 4; i++) {
    const sy = 2.6 + i * 2.4;
    const angle = 0.75 + i * 0.85;
    const slit = makeBox(0.16, 0.9, 0.22, 0, sy, 0, ironMat);
    slit.position.set(
      turretX + Math.cos(angle) * (turretR - 0.02),
      sy,
      turretZ + Math.sin(angle) * (turretR - 0.02)
    );
    slit.rotation.y = -angle + Math.PI / 2;
    ruinsBaseGroup.add(slit);
  }

  // Helical stone spiral staircase inside turret + warm interior turret light
  const spiralStairs = createSpiralStaircase(turretBaseH - 0.3, turretR - 0.48, trim);
  spiralStairs.position.set(turretX, 0, turretZ);
  ruinsBaseGroup.add(spiralStairs);

  const turretLight = new THREE.PointLight('#ffd9a0', 9, 14, 1.5);
  turretLight.position.set(turretX, 5.6, turretZ);
  ruinsBaseGroup.add(turretLight);

  // Reconstructed upper turret drum, stone cornice ring & conical terracotta spire
  const turretUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR, turretR, 2.2, 16),
    stoneNew
  );
  turretUpper.position.set(turretX, turretBaseH + 1.1, turretZ);
  turretUpper.castShadow = true;
  turretUpper.receiveShadow = true;
  reconstructedGroup.add(turretUpper);

  const turretRing = new THREE.Mesh(
    new THREE.CylinderGeometry(turretR + 0.16, turretR + 0.05, 0.25, 16),
    trim
  );
  turretRing.position.set(turretX, turretBaseH + 2.25, turretZ);
  reconstructedGroup.add(turretRing);

  const turretRoof = new THREE.Mesh(new THREE.ConeGeometry(turretR + 0.42, 3.6, 16), roofMat);
  turretRoof.position.set(turretX, turretBaseH + 2.35 + 1.8, turretZ);
  turretRoof.castShadow = true;
  reconstructedGroup.add(turretRoof);

  // --- NORTH TRANSEPT (-Z: -4.2 to -13.4) ---
  // Jagged ruined walls ONLY in ruinsOnlyGroup so zero z-fighting in Reconstructed mode!
  const nTranseptEastRuins = createJaggedWall(4.2, 0.95, [7.2, 6.4, 5.8, 6.2], stoneRuin);
  nTranseptEastRuins.rotation.y = Math.PI / 2;
  nTranseptEastRuins.position.set(4.2, 0, -11.4);
  ruinsOnlyGroup.add(nTranseptEastRuins);

  const nTranseptNorthRuins = createJaggedWall(9.2, 1.0, [5.4, 4.8, 3.9, 4.5, 5.2, 6.1], stoneRuin);
  nTranseptNorthRuins.position.set(0, 0, -13.4);
  ruinsOnlyGroup.add(nTranseptNorthRuins);

  // Reconstructed full North Transept walls (height MAIN_EAVES_H = 13.6) & vault
  reconstructedGroup.add(makeBox(0.95, MAIN_EAVES_H, 9.2, 4.2, MAIN_EAVES_H * 0.5, -8.8, stoneNew));
  reconstructedGroup.add(makeBox(0.95, MAIN_EAVES_H, 9.2, -4.2, MAIN_EAVES_H * 0.5, -8.8, stoneNew));
  const nFacade = createWallWithPointedOpening(
    9.4,
    MAIN_EAVES_H,
    1.05,
    1.9,
    8.0,
    1.6,
    stoneNew,
    4.6
  );
  nFacade.position.set(0, 0, -13.4);
  reconstructedGroup.add(nFacade);
  reconstructedGroup.add(makeBox(1.8, 4.8, 0.08, 0, 7.0, -13.4, glassMat));

  const nTranseptVault = createPointedBarrelVault(7.6, 3.8, 9.0, 0.5, vaultMat);
  nTranseptVault.position.set(0, 8.6, -8.8);
  reconstructedGroup.add(nTranseptVault);

  // UNIFIED CONTINUOUS TRANSEPT GABLE ROOF across the entire N-S axis (Z = -13.4 to +13.4)
  // Intersects cleanly with the E-W Main Nave Roof at exact same eaves (13.6) & ridge (16.8)!
  const unifiedTranseptRoof = createGableRoof(
    26.8,
    9.2,
    MAIN_RIDGE_RISE,
    0.38,
    roofMat,
    stoneNew,
    true,
    true
  );
  unifiedTranseptRoof.rotation.y = Math.PI / 2;
  unifiedTranseptRoof.position.set(0, MAIN_EAVES_H, 0);
  reconstructedGroup.add(unifiedTranseptRoof);

  // =========================================================================
  // G. LAS NAVES (THREE-NAVE BODY, 4 BAYS WESTWARD: X = -4.2 to -25.0)
  // =========================================================================
  const bayLen = 5.2;
  const numBays = 4;
  const navePierX = [-9.4, -14.6, -19.8, -25.0];

  // Surviving 2 bays of South Arcade piers & pointed arches (in ruinsBaseGroup)
  for (let i = 0; i < 2; i++) {
    const px = navePierX[i];
    const pier = createCistercianPier(6.6, 0.65, stoneRuin, trim);
    pier.position.set(px, 0, 4.2);
    ruinsBaseGroup.add(pier);

    const prevX = i === 0 ? -4.2 : navePierX[i - 1];
    const midX = (px + prevX) * 0.5;
    const arc = createPointedArch(bayLen - 1.1, 2.35, 0.52, 0.85, trim, 14);
    arc.position.set(midX, 6.5, 4.2);
    ruinsBaseGroup.add(arc);
  }

  // Ruined jagged South Aisle, North Aisle & West walls ONLY in ruinsOnlyGroup (zero z-fighting!)
  const southAisleRuins = createJaggedWall(
    20.8,
    0.9,
    [7.8, 7.4, 6.8, 6.5, 5.2, 4.4, 3.6, 2.2, 1.8, 1.4],
    stoneRuin
  );
  southAisleRuins.position.set(-14.6, 0, 9.2);
  ruinsOnlyGroup.add(southAisleRuins);

  const northAisleRuins = createJaggedWall(
    20.8,
    0.9,
    [2.1, 1.4, 0.9, 1.2, 1.5, 0.8, 0.6, 1.1, 0.9, 0.7],
    rubble
  );
  northAisleRuins.position.set(-14.6, 0, -9.2);
  ruinsOnlyGroup.add(northAisleRuins);

  const westFoundationRuins = createJaggedWall(
    18.4,
    1.0,
    [1.3, 0.9, 0.7, 0.5, 0.4, 0.6, 1.1, 1.4],
    rubble
  );
  westFoundationRuins.rotation.y = Math.PI / 2;
  westFoundationRuins.position.set(-25.0, 0, 0);
  ruinsOnlyGroup.add(westFoundationRuins);

  // Column plinth stumps & scattered fallen ashlar blocks (ruins only)
  for (let i = 0; i < 3; i++) {
    const px = navePierX[i];
    ruinsOnlyGroup.add(
      makeBox(1.5, 0.9 + (i === 0 ? 1.2 : 0), 1.5, px, 0.45 + (i === 0 ? 0.6 : 0), -4.2, rubble)
    );
    if (i === 2) {
      ruinsOnlyGroup.add(makeBox(1.5, 1.4, 1.5, px, 0.7, 4.2, rubble));
    }
  }

  const fallenBlocks: [number, number, number, number][] = [
    [-12.2, -2.5, 0.8, 0.4],
    [-16.4, 1.2, 1.1, 1.2],
    [-18.5, -5.8, 0.7, 2.1],
    [-21.0, 3.4, 0.9, 0.8],
    [-10.8, -6.9, 0.85, 1.6],
    [-15.2, 6.2, 0.75, 0.2],
  ];
  for (const [fx, fz, fs, frot] of fallenBlocks) {
    const blk = makeBox(fs * 1.3, fs * 0.65, fs, fx, fs * 0.32, fz, stoneRuin);
    blk.rotation.y = frot;
    ruinsOnlyGroup.add(blk);
  }

  // --- Full Reconstructed 3-Nave Body (4 Bays) ---
  for (let i = 0; i < numBays; i++) {
    const xRight = -4.2 - i * bayLen;
    const xLeft = xRight - bayLen;
    const midX = (xRight + xLeft) * 0.5;

    if (i < numBays - 1) {
      const nPier = createCistercianPier(6.6, 0.65, stoneNew, trim);
      nPier.position.set(xLeft, 0, -4.2);
      reconstructedGroup.add(nPier);

      if (i >= 2) {
        const sPier = createCistercianPier(6.6, 0.65, stoneNew, trim);
        sPier.position.set(xLeft, 0, 4.2);
        reconstructedGroup.add(sPier);
      }
    }

    const nArc = createPointedArch(bayLen - 1.1, 2.35, 0.52, 0.85, trim, 14);
    nArc.position.set(midX, 6.5, -4.2);
    reconstructedGroup.add(nArc);

    if (i >= 2) {
      const sArc = createPointedArch(bayLen - 1.1, 2.35, 0.52, 0.85, trim, 14);
      sArc.position.set(midX, 6.5, 4.2);
      reconstructedGroup.add(sArc);
    }

    // Clerestory walls (Y = 8.7 to 13.6) with lancet windows & eaves cornice
    for (const side of [-1, 1]) {
      const clere = createWallWithPointedOpening(bayLen, 4.9, 0.82, 1.4, 2.3, 1.1, stoneNew, 0.7);
      clere.position.set(midX, 8.7, side * 4.2);
      reconstructedGroup.add(clere);

      reconstructedGroup.add(makeBox(1.32, 2.6, 0.08, midX, 10.7, side * 4.2, glassMat));

      const clereCornice = createCorbelCornice(bayLen, trim);
      clereCornice.position.set(midX, MAIN_EAVES_H - 0.15, side * 4.62);
      if (side === -1) clereCornice.rotation.y = Math.PI;
      reconstructedGroup.add(clereCornice);
    }

    // Central nave Gothic ribbed vault
    const navVault = createRibbedVault(bayLen, 8.4, 3.9, vaultMat, trim);
    navVault.position.set(midX, 8.8, 0);
    reconstructedGroup.add(navVault);

    if (i < numBays - 1) {
      const fajon = createPointedArch(7.4, 3.8, 0.45, 0.55, trim, 16);
      fajon.rotation.y = Math.PI / 2;
      fajon.position.set(xLeft, 8.7, 0);
      reconstructedGroup.add(fajon);
    }

    // Side aisle ribbed vaults & outer aisle walls (height 8.4m matching lean-to eaves!)
    for (const side of [-1, 1]) {
      const aisleVault = createRibbedVault(bayLen, 5.0, 2.1, vaultMat, trim);
      aisleVault.position.set(midX, 6.1, side * 6.7);
      reconstructedGroup.add(aisleVault);

      const aisleWall = createWallWithPointedOpening(
        bayLen,
        8.4,
        0.88,
        1.35,
        4.9,
        1.1,
        stoneNew,
        2.4
      );
      aisleWall.position.set(midX, 0, side * 9.2);
      reconstructedGroup.add(aisleWall);

      reconstructedGroup.add(makeBox(1.28, 3.5, 0.08, midX, 4.2, side * 9.2, glassMat));

      const aisleCornice = createCorbelCornice(bayLen, trim);
      aisleCornice.position.set(midX, 8.28, side * 9.64);
      if (side === -1) aisleCornice.rotation.y = Math.PI;
      reconstructedGroup.add(aisleCornice);

      const aisleButtress = createButtress(0.95, 7.8, 1.25, stoneNew);
      aisleButtress.position.set(xLeft, 0, side * 9.5);
      if (side === -1) aisleButtress.rotation.y = Math.PI;
      reconstructedGroup.add(aisleButtress);
    }
  }

  // Main Nave Terracotta Gable Roof (from X = -25.0 to X = +4.2 — NO internal gable at +4.2!)
  const mainNaveRoof = createGableRoof(
    29.2,
    9.2,
    MAIN_RIDGE_RISE,
    0.38,
    roofMat,
    stoneNew,
    false,
    true
  );
  mainNaveRoof.position.set(-10.4, MAIN_EAVES_H, 0);
  reconstructedGroup.add(mainNaveRoof);

  // Side Aisle Lean-to Terracotta Roofs sloping cleanly from Y=10.2 (at Z=±4.2) down to Y=8.35 (at Z=±9.6)
  for (const side of [-1, 1]) {
    const leanRun = 5.4;
    const leanDrop = 1.85;
    const leanSlope = Math.hypot(leanRun, leanDrop);
    const leanAngle = Math.atan2(leanDrop, leanRun);
    const aisleRoof = new THREE.Mesh(new THREE.BoxGeometry(21.2, 0.22, leanSlope), roofMat);
    aisleRoof.position.set(-14.6, 9.3, side * 6.9);
    aisleRoof.rotation.x = side * leanAngle;
    aisleRoof.castShadow = true;
    aisleRoof.receiveShadow = true;
    reconstructedGroup.add(aisleRoof);
  }

  // --- TRUE BASILICAN STEPPED WEST FACADE (X = -25.0) ---
  // Exact profile matches central nave gable (16.8m) & side aisle lean-to roofs (10.2m -> 8.4m)!
  const westFacade = createBasilicanWestFacade(
    4.6,
    9.65,
    8.4,
    10.25,
    MAIN_EAVES_H,
    MAIN_EAVES_H + MAIN_RIDGE_RISE,
    1.15,
    stoneNew
  );
  westFacade.rotation.y = -Math.PI / 2;
  westFacade.position.set(-25.0, 0, 0);
  reconstructedGroup.add(westFacade);

  // West Portal & Iron-hinged Oak Doors
  const westPortal = createSplayedPortal(3.4, 5.3, stoneNew, trim);
  westPortal.rotation.y = -Math.PI / 2;
  westPortal.position.set(-25.4, 0, 0);
  reconstructedGroup.add(westPortal);

  const westDoors = createPortalDoors(3.4, 5.3, woodMat, ironMat);
  westDoors.rotation.y = -Math.PI / 2;
  westDoors.position.set(-25.4, 0, 0);
  reconstructedGroup.add(westDoors);

  // Western Rose Window & flanking aisle lancet glass
  const westRose = createRoseWindow(1.5, trim, glassMat, true);
  westRose.rotation.y = -Math.PI / 2;
  westRose.position.set(-25.55, 9.5, 0);
  reconstructedGroup.add(westRose);

  for (const side of [-1, 1]) {
    reconstructedGroup.add(makeBox(0.08, 3.4, 1.05, -25.0, 4.3, side * 6.9, glassMat));
  }

  // West Facade Stepped Buttresses
  for (const bz of [-9.1, -4.35, 4.35, 9.1]) {
    const wb = createButtress(1.08, Math.abs(bz) > 5 ? 8.0 : 12.8, 1.4, stoneNew);
    wb.position.set(-25.4, 0, bz);
    wb.rotation.y = -Math.PI / 2;
    reconstructedGroup.add(wb);
  }

  // Austere Cistercian Stone Bell Gable (Espadaña / Campanil sobre el arco toral este)
  const espadana = new THREE.Group();
  espadana.position.set(4.2, MAIN_EAVES_H + MAIN_RIDGE_RISE - 0.2, 0);
  const espWall = createWallWithPointedOpening(3.8, 4.2, 0.72, 0.95, 2.2, 0.7, trim, 0.8);
  espWall.rotation.y = Math.PI / 2;
  espadana.add(espWall);
  // Bronze monastic bell inside the arch
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.34, 0.52, 12),
    new THREE.MeshStandardMaterial({ color: '#5c4d35', roughness: 0.4, metalness: 0.75 })
  );
  bell.position.set(0, 1.85, 0);
  espadana.add(bell);
  const espGable = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.45, 4), trim);
  espGable.rotation.y = Math.PI / 4;
  espGable.position.y = 4.92;
  espadana.add(espGable);
  enableShadows(espadana);
  reconstructedGroup.add(espadana);

  // =========================================================================
  // H. CLAUSTRO NORTE (HIPÓTESIS RECONSTRUCTIVA CISTERCIENSE) + TRAZAS EN RUINAS
  // =========================================================================
  ruinsOnlyGroup.add(
    makeBox(19.6, 0.45, 0.85, -14.2, 0.22, -26.8, rubble),
    makeBox(0.85, 0.45, 17.6, -24.0, 0.22, -18.0, rubble),
    makeBox(0.85, 0.45, 13.4, -4.4, 0.22, -20.1, rubble)
  );

  const cloisterGroup = new THREE.Group();
  cloisterGroup.name = 'Claustro_Norte_Hipotesis';

  // Stone cloister ambulatory floor
  cloisterGroup.add(makeBox(19.8, 0.44, 17.8, -14.1, -0.22, -18.0, floorMat));

  // Green central cloister garth (jardín central)
  const garthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4f6437'),
    roughness: 0.96,
  });
  cloisterGroup.add(makeBox(11.6, 0.48, 10.6, -14.1, -0.19, -18.0, garthMat));

  // Central octagonal stone fountain / lavabo
  const wellBasin = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.2, 0.88, 8), trim);
  wellBasin.position.set(-14.1, 0.44, -18.0);
  cloisterGroup.add(wellBasin);
  const wellWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 0.1, 8),
    new THREE.MeshStandardMaterial({ color: '#3b6672', roughness: 0.1, metalness: 0.25 })
  );
  wellWater.position.set(-14.1, 0.8, -18.0);
  cloisterGroup.add(wellWater);

  // 4 slender monastic cypresses framing the cloister garden
  const cypressMat = new THREE.MeshStandardMaterial({ color: '#2b4024', roughness: 0.92 });
  const cypOffsets: [number, number][] = [
    [-17.8, -14.8],
    [-10.4, -14.8],
    [-17.8, -21.2],
    [-10.4, -21.2],
  ];
  for (const [cx, cz] of cypOffsets) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 6), woodMat);
    trunk.position.set(cx, 0.6, cz);
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(0.68, 5.2, 8), cypressMat);
    foliage.position.set(cx, 3.6, cz);
    cloisterGroup.add(trunk, foliage);
  }

  // Cloister outer walls (North & West galleries)
  cloisterGroup.add(makeBox(19.8, 5.4, 0.8, -14.1, 2.7, -26.8, stoneNew));
  cloisterGroup.add(makeBox(0.8, 5.4, 17.8, -24.0, 2.7, -18.0, stoneNew));

  // Eastern Monastic Wing (Sala Capitular / Dormitorio) cleanly aligned with North Transept (X: -4.2..+4.2, Z: -27.0..-13.4)
  cloisterGroup.add(makeBox(8.4, 7.6, 13.6, 0.0, 3.8, -20.2, stoneNew));
  const chapterRoof = createGableRoof(13.6, 8.8, 2.35, 0.35, roofMat, stoneNew, true, false);
  chapterRoof.rotation.y = Math.PI / 2;
  chapterRoof.position.set(0.0, 7.6, -20.2);
  cloisterGroup.add(chapterRoof);

  // Cistercian tripartite Chapter House doorway facing the East Cloister Walk
  for (const dz of [-18.2, -20.2, -22.2]) {
    const chArch = createPointedArch(1.45, 1.15, 0.24, 0.35, trim, 12);
    chArch.rotation.y = Math.PI / 2;
    chArch.position.set(-4.25, 2.2, dz);
    cloisterGroup.add(chArch);
  }

  // Pointed cloister arcades surrounding the inner garth
  const buildCloisterArcade = (
    count: number,
    span: number,
    x: number,
    z: number,
    rotY: number
  ) => {
    const arcGroup = new THREE.Group();
    const totalLen = count * span;
    arcGroup.add(makeBox(totalLen, 0.9, 0.55, 0, 0.45, 0, trim));
    arcGroup.add(makeBox(totalLen, 0.9, 0.55, 0, 3.85, 0, stoneNew));

    for (let i = 0; i <= count; i++) {
      const lx = -totalLen * 0.5 + i * span;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.9, 10), trim);
      col.position.set(lx, 1.85, 0);
      arcGroup.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.55), trim);
      cap.position.set(lx, 2.82, 0);
      arcGroup.add(cap);

      if (i < count) {
        const arch = createPointedArch(span - 0.32, 0.85, 0.24, 0.52, trim, 10);
        arch.position.set(lx + span * 0.5, 2.85, 0);
        arcGroup.add(arch);
      }
    }

    arcGroup.position.set(x, 0, z);
    arcGroup.rotation.y = rotY;
    return arcGroup;
  };

  cloisterGroup.add(buildCloisterArcade(5, 2.32, -14.1, -12.7, 0));
  cloisterGroup.add(buildCloisterArcade(5, 2.32, -14.1, -23.3, Math.PI));
  cloisterGroup.add(buildCloisterArcade(5, 2.12, -8.3, -18.0, Math.PI / 2));
  cloisterGroup.add(buildCloisterArcade(5, 2.12, -19.9, -18.0, -Math.PI / 2));

  // Cleanly aligned Cloister gallery lean-to roofs
  const galRoofS = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.2, 3.9), roofMat);
  galRoofS.position.set(-14.1, 4.9, -11.0);
  galRoofS.rotation.x = -0.34;
  cloisterGroup.add(galRoofS);

  const galRoofN = new THREE.Mesh(new THREE.BoxGeometry(19.8, 0.2, 3.9), roofMat);
  galRoofN.position.set(-14.1, 4.9, -25.0);
  galRoofN.rotation.x = 0.34;
  cloisterGroup.add(galRoofN);

  const galRoofW = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.2, 17.6), roofMat);
  galRoofW.position.set(-22.0, 4.9, -18.0);
  galRoofW.rotation.z = -0.34;
  cloisterGroup.add(galRoofW);

  const galRoofE = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.2, 17.6), roofMat);
  galRoofE.position.set(-6.3, 4.9, -18.0);
  galRoofE.rotation.z = 0.34;
  cloisterGroup.add(galRoofE);

  enableShadows(cloisterGroup);
  reconstructedGroup.add(cloisterGroup);

  // Discreet JCCM 2018 heritage trail lectern / signpost near the south approach path (2018 consolidation only)
  const lecternGroup = new THREE.Group();
  lecternGroup.position.set(5.4, 0, 19.2);
  lecternGroup.rotation.y = -0.35;
  lecternGroup.add(makeBox(0.1, 1.15, 0.1, -0.42, 0.57, 0, woodMat));
  lecternGroup.add(makeBox(0.1, 1.15, 0.1, 0.42, 0.57, 0, woodMat));
  const lecternPanel = makeBox(1.15, 0.06, 0.68, 0, 1.15, 0, ironMat);
  lecternPanel.rotation.x = 0.45;
  lecternGroup.add(lecternPanel);
  const plaque = makeBox(1.02, 0.02, 0.56, 0, 1.18, 0.01, trim);
  plaque.rotation.x = 0.45;
  lecternGroup.add(plaque);
  enableShadows(lecternGroup);
  consolidation2018Group.add(lecternGroup);

  // Medieval timber scaffolding & wooden crane (cabria) for c. 1164-1220 Foundational Construction Era
  const scaffXCoords = [-6.5, -11.5, -16.5];
  for (const sx of scaffXCoords) {
    for (const sz of [-5.8, 5.8]) {
      foundationalGroup.add(makeBox(0.18, 9.2, 0.18, sx, 4.6, sz, woodMat));
      foundationalGroup.add(makeBox(0.18, 9.2, 0.18, sx - 2.6, 4.6, sz, woodMat));
      foundationalGroup.add(makeBox(3.2, 0.14, 1.35, sx - 1.3, 3.6, sz, woodMat));
      foundationalGroup.add(makeBox(3.2, 0.14, 1.35, sx - 1.3, 7.0, sz, woodMat));
    }
  }
  // Rising freshly-cut limestone ashlar courses along the west nave foundations + wooden jib crane
  foundationalGroup.add(makeBox(16.0, 2.6, 0.9, -12.5, 1.3, -9.2, stoneNew));
  foundationalGroup.add(makeBox(16.0, 4.2, 0.9, -12.5, 2.1, 9.2, stoneNew));
  const craneMast = makeBox(0.32, 6.2, 0.32, -4.2, 11.4, -3.2, woodMat);
  const craneBoom = makeBox(5.2, 0.24, 0.24, -6.2, 13.8, -3.2, woodMat);
  craneBoom.rotation.z = -0.32;
  foundationalGroup.add(craneMast, craneBoom);
  for (let b = 0; b < 5; b++) {
    foundationalGroup.add(makeBox(1.1, 0.55, 0.65, -14.0 + b * 1.3, 0.28, -1.8, stoneNew));
  }
  enableShadows(foundationalGroup);

  // =========================================================================
  // MODE SWITCHING, SCIENTIFIC MSI OVERLAY & COMPARISON FADE LOGIC
  // =========================================================================
  const reconClonedMaterials: THREE.Material[] = [];
  const matCache = new Map<THREE.Material, THREE.Material>();

  reconstructedGroup.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const orig = child.material as THREE.Material;
      let cloned = matCache.get(orig);
      if (!cloned) {
        cloned = orig.clone();
        matCache.set(orig, cloned);
        reconClonedMaterials.push(cloned);
      }
      child.material = cloned;
    }
  });

  const setMode = (mode: ViewMode, compareRatio = 0.5) => {
    foundationalGroup.visible = false;
    if (mode === 'ruins') {
      ruinsBaseGroup.visible = true;
      ruinsOnlyGroup.visible = true;
      consolidation2018Group.visible = true;
      reconstructedGroup.visible = false;
    } else if (mode === 'reconstructed') {
      ruinsBaseGroup.visible = true;
      ruinsOnlyGroup.visible = false;
      consolidation2018Group.visible = false;
      reconstructedGroup.visible = true;
      for (const m of reconClonedMaterials) {
        const std = m as THREE.MeshStandardMaterial;
        const isGlass = m.name.includes('Vidriera');
        std.transparent = isGlass;
        std.opacity = isGlass ? 0.76 : 1.0;
        std.depthWrite = !isGlass;
        std.needsUpdate = true;
      }
    } else {
      ruinsBaseGroup.visible = true;
      ruinsOnlyGroup.visible = compareRatio < 0.35;
      consolidation2018Group.visible = compareRatio < 0.35;
      reconstructedGroup.visible = compareRatio > 0.02;
      const alpha = Math.max(0.05, Math.min(1, compareRatio));
      for (const m of reconClonedMaterials) {
        const std = m as THREE.MeshStandardMaterial;
        const isGlass = m.name.includes('Vidriera');
        const targetOpacity = isGlass ? 0.76 * alpha : alpha;
        std.transparent = targetOpacity < 0.99;
        std.opacity = targetOpacity;
        std.depthWrite = targetOpacity > 0.75 && !isGlass;
        std.needsUpdate = true;
      }
    }
  };

  /**
   * Switches between the 4 documented historical construction & conservation eras (Issue #6):
   * - '1164': Foundational construction (eastern cabecera + crossing + medieval timber scaffolding)
   * - '1300': Cistercian monastic peak (full reconstructed church, roofs & northern cloister)
   * - '1821': Post-disentailment abandonment & collapse (ruins without 2018 JCCM consolidation)
   * - '2018': Present-day consolidated BIC ruins (JCCM 2018 visitor consolidation)
   */
  const setTimelineEra = (era: TimelineEra) => {
    if (era === '1164') {
      ruinsBaseGroup.visible = true;
      ruinsOnlyGroup.visible = false;
      consolidation2018Group.visible = false;
      reconstructedGroup.visible = false;
      foundationalGroup.visible = true;
    } else if (era === '1300') {
      setMode('reconstructed');
    } else if (era === '1821') {
      setMode('ruins');
      consolidation2018Group.visible = false;
    } else {
      setMode('ruins');
      consolidation2018Group.visible = true;
    }
  };

  // Scientific MSI overlay material backup & toggle (PMC11086225)
  const originalMeshMaterials = new Map<THREE.Mesh, THREE.Material>();
  let scientificActive = false;

  const setScientificOverlay = (enabled: boolean) => {
    if (scientificActive === enabled) return;
    scientificActive = enabled;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (enabled) {
          originalMeshMaterials.set(obj, obj.material as THREE.Material);
          obj.material = materials.msiScientific;
        } else {
          const orig = originalMeshMaterials.get(obj);
          if (orig) obj.material = orig;
        }
      }
    });
  };

  setMode('reconstructed');

  return {
    root,
    ruinsBaseGroup,
    ruinsOnlyGroup,
    reconstructedGroup,
    setMode,
    setTimelineEra,
    setScientificOverlay,
  };
}
