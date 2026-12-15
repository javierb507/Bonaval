import * as THREE from 'three';

/**
 * Enable shadow casting & receiving recursively on a group or mesh.
 */
export function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

/**
 * Computes points along a Gothic pointed arch (ogival profile).
 * Span is along X from -span/2 to +span/2, springing at y=0, apex at y=rise.
 */
export function getPointedArchPoints(span: number, rise: number, segments = 20): THREE.Vector2[] {
  const half = span * 0.5;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = (t * Math.PI) / 2;
    const x = -half * Math.cos(angle);
    const y = rise * Math.pow(Math.sin(angle), 0.82);
    pts.push(new THREE.Vector2(x, y));
  }
  for (let i = 1; i <= segments; i++) {
    const t = i / segments;
    const angle = ((1 - t) * Math.PI) / 2;
    const x = half * Math.cos(angle);
    const y = rise * Math.pow(Math.sin(angle), 0.82);
    pts.push(new THREE.Vector2(x, y));
  }
  return pts;
}

/**
 * Creates a standalone 3D Gothic pointed arch ring (voussoir arch).
 */
export function createPointedArch(
  innerSpan: number,
  innerRise: number,
  ringThickness: number,
  depth: number,
  material: THREE.Material,
  segments = 16
): THREE.Mesh {
  const outerSpan = innerSpan + ringThickness * 2;
  const outerRise = innerRise + ringThickness * 1.15;

  const outerPts = getPointedArchPoints(outerSpan, outerRise, segments);
  const innerPts = getPointedArchPoints(innerSpan, innerRise, segments).reverse();

  const shape = new THREE.Shape();
  shape.moveTo(outerPts[0].x, outerPts[0].y);
  for (let i = 1; i < outerPts.length; i++) {
    shape.lineTo(outerPts[i].x, outerPts[i].y);
  }
  for (let i = 0; i < innerPts.length; i++) {
    shape.lineTo(innerPts[i].x, innerPts[i].y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a rectangular wall segment with a pointed-arch opening cut out.
 */
export function createWallWithPointedOpening(
  wallWidth: number,
  wallHeight: number,
  thickness: number,
  openingWidth: number,
  openingSpringY: number,
  openingArchRise: number,
  material: THREE.Material,
  sillHeight = 0
): THREE.Mesh {
  const halfW = wallWidth * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, wallHeight);
  shape.lineTo(-halfW, wallHeight);
  shape.closePath();

  const hole = new THREE.Path();
  const halfOpen = openingWidth * 0.5;
  hole.moveTo(-halfOpen, sillHeight);
  hole.lineTo(halfOpen, sillHeight);
  hole.lineTo(halfOpen, openingSpringY);

  const archPts = getPointedArchPoints(openingWidth, openingArchRise, 14).reverse();
  for (let i = 1; i < archPts.length; i++) {
    hole.lineTo(archPts[i].x, openingSpringY + archPts[i].y);
  }
  hole.lineTo(-halfOpen, sillHeight);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -thickness * 0.5);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Creates a Romanesque-Gothic stone eaves cornice with carved corbels (canecillos).
 * Runs along X centered at 0, projecting toward +Z.
 */
export function createCorbelCornice(
  length: number,
  material: THREE.Material,
  spacing = 0.72
): THREE.Group {
  const group = new THREE.Group();

  // Projecting chamfered cornice slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(length, 0.22, 0.42), material);
  slab.position.set(0, 0.11, 0.14);
  group.add(slab);

  // Carved corbels (canecillos) underneath
  const count = Math.max(2, Math.floor(length / spacing));
  const step = length / count;
  const corbelGeo = new THREE.BoxGeometry(0.16, 0.26, 0.3);
  for (let i = 0; i < count; i++) {
    const x = -length * 0.5 + step * (i + 0.5);
    const corbel = new THREE.Mesh(corbelGeo, material);
    corbel.position.set(x, -0.11, 0.08);
    group.add(corbel);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a stepped medieval stone buttress (contrafuerte escalonado con talud).
 * Base centered at X=0, Y=0, Z=0, projecting toward +Z.
 */
export function createButtress(
  width: number,
  height: number,
  projection: number,
  material: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const stages = 3;
  const stageH = height / stages;

  for (let i = 0; i < stages; i++) {
    const p = projection * (1 - i * 0.23);
    const w = width * (1 - i * 0.05);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, stageH, p), material);
    body.position.set(0, i * stageH + stageH * 0.5, p * 0.5);
    group.add(body);

    // Beveled weather-cap (talud inclinado)
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.14, p + 0.08), material);
    cap.position.set(0, (i + 1) * stageH + 0.04, p * 0.5);
    cap.rotation.x = 0.14;
    group.add(cap);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates an octagonal/cruciform Cistercian pier with molded plinth, base, attached half-columns, and capitals.
 */
export function createCistercianPier(
  height: number,
  radius: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.5, 0.55, radius * 2.5), trimMat);
  plinth.position.y = 0.275;
  group.add(plinth);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.08, radius * 1.28, 0.42, 8),
    trimMat
  );
  base.position.y = 0.76;
  group.add(base);

  const shaftH = Math.max(0.5, height - 1.55);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, shaftH, 8), stoneMat);
  shaft.position.y = 0.97 + shaftH * 0.5;
  group.add(shaft);

  const colR = radius * 0.34;
  const offsets: [number, number][] = [
    [radius * 0.92, 0],
    [-radius * 0.92, 0],
    [0, radius * 0.92],
    [0, -radius * 0.92],
  ];
  for (const [ox, oz] of offsets) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(colR, colR, shaftH, 10), trimMat);
    col.position.set(ox, 0.97 + shaftH * 0.5, oz);
    group.add(col);
  }

  const capital = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.38, radius * 1.02, 0.44, 8),
    trimMat
  );
  capital.position.y = height - 0.36;
  group.add(capital);

  const abacus = new THREE.Mesh(new THREE.BoxGeometry(radius * 2.55, 0.18, radius * 2.55), trimMat);
  abacus.position.y = height - 0.09;
  group.add(abacus);

  enableShadows(group);
  return group;
}

/**
 * Creates a Gothic ribbed vault bay (bóveda de crucería ojival) covering spanX x spanZ.
 * When sexpartite=true, adds the intermediate transverse rib (bóveda sexpartita, as documented in Bonaval's presbytery!).
 */
export function createRibbedVault(
  spanX: number,
  spanZ: number,
  rise: number,
  vaultMat: THREE.Material,
  ribMat: THREE.Material,
  sexpartite = false
): THREE.Group {
  const group = new THREE.Group();
  const segs = 12;
  const geo = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segs; iz++) {
    const vz = iz / segs;
    const z = (vz - 0.5) * spanZ;
    const nz = Math.abs(vz - 0.5) * 2;

    for (let ix = 0; ix <= segs; ix++) {
      const vx = ix / segs;
      const x = (vx - 0.5) * spanX;
      const nx = Math.abs(vx - 0.5) * 2;

      const archX = Math.cos((nx * Math.PI) / 2);
      const archZ = Math.cos((nz * Math.PI) / 2);
      const y = rise * (0.56 * Math.max(archX, archZ) + 0.44 * archX * archZ);

      vertices.push(x, y, z);
      uvs.push(vx * 2, vz * 2);
    }
  }

  for (let iz = 0; iz < segs; iz++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iz * (segs + 1) + ix;
      const b = a + 1;
      const c = a + (segs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const webMesh = new THREE.Mesh(geo, vaultMat);
  webMesh.castShadow = true;
  webMesh.receiveShadow = true;
  group.add(webMesh);

  // Diagonal ribs (nervios cruceros)
  const diagSpan = Math.hypot(spanX, spanZ);
  const diagAngle = Math.atan2(spanZ, spanX);
  for (const sign of [-1, 1]) {
    const rib = createPointedArch(diagSpan - 0.35, rise - 0.05, 0.24, 0.24, ribMat, 14);
    rib.rotation.y = sign * diagAngle;
    group.add(rib);
  }

  // Optional intermediate transverse rib for authentic 6-part sexpartite vault (bóveda sexpartita)
  if (sexpartite) {
    const midRib = createPointedArch(spanZ - 0.3, rise - 0.04, 0.22, 0.22, ribMat, 14);
    midRib.rotation.y = Math.PI / 2;
    group.add(midRib);
  }

  // Carved keystone boss (clave)
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.26, 8), ribMat);
  boss.position.y = rise - 0.04;
  group.add(boss);

  enableShadows(group);
  return group;
}

/**
 * Creates a true ribbed semi-hexagonal apse vault converging from the 4 apse vertices to the keystone.
 */
export function createPolygonalApseVault(
  verts: [number, number][],
  springY: number,
  apexX: number,
  apexY: number,
  vaultMat: THREE.Material,
  ribMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  // Build 3 curved triangular vault webs converging to (apexX, apexY, 0)
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vIdx = 0;

  const apex = new THREE.Vector3(apexX, apexY, 0);
  const segs = 6;

  for (let f = 0; f < verts.length - 1; f++) {
    const p1 = new THREE.Vector3(verts[f][0], springY, verts[f][1]);
    const p2 = new THREE.Vector3(verts[f + 1][0], springY, verts[f + 1][1]);

    const grid: number[][] = [];
    for (let r = 0; r <= segs; r++) {
      const row: number[] = [];
      const vr = r / segs; // 0 = base edge, 1 = apex
      for (let c = 0; c <= segs - r; c++) {
        const vc = segs - r === 0 ? 0 : c / (segs - r);
        const basePt = new THREE.Vector3().lerpVectors(p1, p2, vc);
        const pt = new THREE.Vector3().lerpVectors(basePt, apex, vr);
        // Gentle upward dome curve along the rib profile
        pt.y += Math.sin(vr * Math.PI) * 0.85;
        positions.push(pt.x, pt.y, pt.z);
        uvs.push(vc * 2, vr * 2);
        row.push(vIdx++);
      }
      grid.push(row);
    }

    for (let r = 0; r < segs; r++) {
      const cur = grid[r];
      const nxt = grid[r + 1];
      for (let c = 0; c < nxt.length; c++) {
        indices.push(cur[c], cur[c + 1], nxt[c]);
        if (c < nxt.length - 1) {
          indices.push(cur[c + 1], nxt[c + 1], nxt[c]);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const web = new THREE.Mesh(geo, vaultMat);
  group.add(web);

  // 4 radiating stone ribs from each apse corner up to the keystone
  for (const [vx, vz] of verts) {
    const start = new THREE.Vector3(vx, springY, vz);
    const mid = new THREE.Vector3().lerpVectors(start, apex, 0.5);
    mid.y += 0.92;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, apex);
    const tubeGeo = new THREE.TubeGeometry(curve, 14, 0.16, 6, false);
    const rib = new THREE.Mesh(tubeGeo, ribMat);
    group.add(rib);
  }

  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.28, 8), ribMat);
  boss.position.copy(apex);
  group.add(boss);

  enableShadows(group);
  return group;
}

/**
 * Creates an exact hipped 3-sided polygonal terracotta roof over the semi-hexagonal apse
 * that meets the presbytery ridge seamlessly with zero overlap.
 */
export function createPolygonalApseRoof(
  verts: [number, number][],
  eavesY: number,
  apexX: number,
  apexY: number,
  overhang: number,
  roofMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const center = new THREE.Vector2(apexX, 0);

  // Expand outer vertices slightly by overhang
  const outerVerts = verts.map(([vx, vz], idx) => {
    if (idx === 0 || idx === verts.length - 1) {
      return new THREE.Vector3(vx, eavesY, vz + Math.sign(vz) * overhang);
    }
    const dir = new THREE.Vector2(vx - center.x, vz - center.y).normalize();
    return new THREE.Vector3(vx + dir.x * overhang, eavesY, vz + dir.y * overhang);
  });

  const apex = new THREE.Vector3(apexX, apexY, 0);
  const positions: number[] = [];
  const uvs: number[] = [];

  for (let i = 0; i < outerVerts.length - 1; i++) {
    const a = outerVerts[i];
    const b = outerVerts[i + 1];
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, apex.x, apex.y, apex.z);
    uvs.push(0, 0, 2, 0, 1, 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();

  const roofMesh = new THREE.Mesh(geo, roofMat);
  group.add(roofMesh);

  // Hip ridge tiles along the 2 polygonal hip edges
  for (let i = 1; i < outerVerts.length - 1; i++) {
    const p = outerVerts[i];
    const dir = new THREE.Vector3().subVectors(apex, p);
    const len = dir.length();
    const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, len, 6), roofMat);
    hip.position.copy(p).addScaledVector(dir, 0.5);
    hip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    group.add(hip);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a pointed barrel vault (bóveda de cañón apuntado) along Z axis.
 */
export function createPointedBarrelVault(
  spanX: number,
  rise: number,
  lengthZ: number,
  thickness: number,
  material: THREE.Material
): THREE.Mesh {
  return createPointedArch(spanX, rise, thickness, lengthZ, material, 18);
}

/**
 * Creates the iconic splayed South Portal stone archivolts & jamb colonnettes (NO doors — doors are added separately to prevent z-fighting!).
 */
export function createSplayedPortal(
  width: number,
  height: number,
  stoneMat: THREE.Material,
  trimMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const orders = 4;
  const springY = height * 0.56;
  const baseRise = height - springY;

  for (let i = 0; i < orders; i++) {
    const step = i * 0.36;
    const zOffset = -0.52 + i * 0.34;
    const span = width - step * 1.45;
    const rise = baseRise - step * 0.72;
    const ringThick = 0.26;

    const archivolt = createPointedArch(
      span,
      rise,
      ringThick,
      0.34,
      i % 2 === 0 ? trimMat : stoneMat,
      16
    );
    archivolt.position.set(0, springY, zOffset);
    group.add(archivolt);

    for (const side of [-1, 1]) {
      const xPos = side * (span * 0.5 + 0.14);
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, springY - 0.55, 10),
        trimMat
      );
      col.position.set(xPos, (springY - 0.55) * 0.5 + 0.3, zOffset);
      group.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.11, 0.3, 8), trimMat);
      cap.position.set(xPos, springY - 0.15, zOffset);
      group.add(cap);

      // Sculpted Cistercian vegetal volute buds (capiteles vegetales labrados)
      for (let b = 0; b < 4; b++) {
        const ba = (b / 4) * Math.PI * 2 + Math.PI / 4;
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), trimMat);
        leaf.scale.set(0.8, 1.35, 0.8);
        leaf.position.set(
          xPos + Math.cos(ba) * 0.15,
          springY - 0.1,
          zOffset + Math.sin(ba) * 0.15
        );
        group.add(leaf);
      }

      // Astragal ring collar below capital
      const astragal = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.025, 6, 12), trimMat);
      astragal.rotation.x = Math.PI / 2;
      astragal.position.set(xPos, springY - 0.3, zOffset);
      group.add(astragal);

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.34), trimMat);
      base.position.set(xPos, 0.16, zOffset);
      group.add(base);
    }
  }

  // Outer protective hood mold (guardapolvo)
  const hood = createPointedArch(width + 0.52, baseRise + 0.32, 0.16, 0.22, trimMat, 18);
  hood.position.set(0, springY, 0.65);
  group.add(hood);

  // Sculpted 3D diamond-point bosses (puntas de diamante) along the outer archivolt of Bonaval!
  const diamondPts = getPointedArchPoints(width + 0.34, baseRise + 0.22, 11);
  const diamondGeo = new THREE.ConeGeometry(0.11, 0.13, 4);
  diamondGeo.rotateX(Math.PI / 2);
  for (let i = 1; i < diamondPts.length - 1; i++) {
    const pt = diamondPts[i];
    const boss = new THREE.Mesh(diamondGeo, trimMat);
    boss.position.set(pt.x, springY + pt.y, 0.72);
    boss.rotation.z = Math.PI / 4;
    group.add(boss);
  }

  enableShadows(group);
  return group;
}

/**
 * Standalone heavy oak monastic double doors with wrought-iron strap hinges (used in Reconstructed mode without duplicating stone archivolts).
 */
export function createPortalDoors(
  width: number,
  height: number,
  woodMat: THREE.Material,
  ironMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const orders = 4;
  const springY = height * 0.56;
  const baseRise = height - springY;
  const innerSpan = width - (orders - 1) * 0.36 * 1.45;
  const innerRise = baseRise - (orders - 1) * 0.26;

  const doorShape = new THREE.Shape();
  doorShape.moveTo(-innerSpan * 0.5, 0);
  doorShape.lineTo(innerSpan * 0.5, 0);
  doorShape.lineTo(innerSpan * 0.5, springY);
  const pts = getPointedArchPoints(innerSpan, innerRise, 12).reverse();
  for (let i = 1; i < pts.length; i++) {
    doorShape.lineTo(pts[i].x, springY + pts[i].y);
  }
  doorShape.closePath();

  const doorGeo = new THREE.ExtrudeGeometry(doorShape, { depth: 0.18, bevelEnabled: false });
  doorGeo.translate(0, 0, -0.72);
  const door = new THREE.Mesh(doorGeo, woodMat);
  group.add(door);

  // Center vertical door seam & wrought-iron horizontal strap hinges
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.06, springY + innerRise - 0.1, 0.06), ironMat);
  seam.position.set(0, (springY + innerRise) * 0.5, -0.53);
  group.add(seam);

  for (const hy of [0.75, 1.85, 2.85]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(innerSpan * 0.88, 0.08, 0.05), ironMat);
    strap.position.set(0, hy, -0.52);
    group.add(strap);
  }

  // Iron pull rings
  for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), ironMat);
    ring.position.set(side * 0.28, 1.35, -0.5);
    group.add(ring);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates the monumental splayed oculus / rose window above the South Transept Portal.
 */
export function createRoseWindow(
  radius: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  includeGlass: boolean
): THREE.Group {
  const group = new THREE.Group();

  const ringRadii = [radius + 0.32, radius + 0.12, radius - 0.08];
  ringRadii.forEach((r, idx) => {
    const torus = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.14 - idx * 0.02, 10, 32),
      trimMat
    );
    torus.position.z = 0.22 - idx * 0.2;
    group.add(torus);
  });

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.32, 0.08, 8, 20), trimMat);
  group.add(innerRing);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const spoke = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, radius * 1.9, 8),
      trimMat
    );
    spoke.rotation.z = angle;
    group.add(spoke);
  }

  // Geometric sculpted hood-mold billets (guardapolvo geométrico del rosetón)
  const billetCount = 24;
  const billetGeo = new THREE.BoxGeometry(0.16, 0.12, 0.14);
  for (let i = 0; i < billetCount; i++) {
    const a = (i / billetCount) * Math.PI * 2;
    const billet = new THREE.Mesh(billetGeo, trimMat);
    billet.position.set(Math.cos(a) * (radius + 0.45), Math.sin(a) * (radius + 0.45), 0.28);
    billet.rotation.z = a;
    group.add(billet);
  }

  if (includeGlass) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius - 0.05, 28), glassMat);
    disc.position.z = -0.15;
    group.add(disc);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a realistic jagged/ruined masonry wall segment along X (bottom at Y=0).
 */
export function createJaggedWall(
  length: number,
  thickness: number,
  heights: number[],
  material: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const segCount = heights.length;
  const segLen = length / segCount;

  for (let i = 0; i < segCount; i++) {
    const h = heights[i];
    if (h <= 0.15) continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.04, h, thickness), material);
    mesh.position.set(-length * 0.5 + segLen * (i + 0.5), h * 0.5, 0);
    group.add(mesh);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a 3D helical stone spiral staircase (escalera de caracol) around a central newel column.
 */
export function createSpiralStaircase(
  height: number,
  radius: number,
  material: THREE.Material
): THREE.Group {
  const group = new THREE.Group();

  const newel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, height, 12), material);
  newel.position.y = height * 0.5;
  group.add(newel);

  const stepHeight = 0.24;
  const numSteps = Math.floor(height / stepHeight);
  const angleStep = 0.34;

  for (let i = 0; i < numSteps; i++) {
    const y = i * stepHeight + stepHeight * 0.5;
    const angle = i * angleStep;

    const tread = new THREE.Mesh(new THREE.BoxGeometry(radius - 0.18, 0.14, 0.38), material);
    tread.position.set(
      Math.cos(angle) * (radius * 0.5 + 0.06),
      y,
      Math.sin(angle) * (radius * 0.5 + 0.06)
    );
    tread.rotation.y = -angle;
    group.add(tread);
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a pitched two-slope Castilian terracotta roof (cubierta a dos aguas).
 * Ridge runs along X, width spans Z, eaves at Y=0.
 * Use includeGableNegX / includeGablePosX to place triangular stone gables ONLY on exterior ends!
 */
export function createGableRoof(
  lengthX: number,
  spanZ: number,
  ridgeHeight: number,
  overhang: number,
  roofMat: THREE.Material,
  gableStoneMat?: THREE.Material,
  includeGableNegX = true,
  includeGablePosX = true
): THREE.Group {
  const group = new THREE.Group();
  const halfZ = spanZ * 0.5 + overhang;
  const slopeLen = Math.hypot(halfZ, ridgeHeight);
  const slopeAngle = Math.atan2(ridgeHeight, halfZ);
  const totalLenX = lengthX + overhang * 2;

  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(totalLenX, 0.22, slopeLen), roofMat);
    panel.position.set(0, ridgeHeight * 0.5, side * (halfZ * 0.5));
    panel.rotation.x = side * slopeAngle;
    group.add(panel);
  }

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, totalLenX, 8), roofMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = ridgeHeight + 0.05;
  group.add(ridge);

  if (gableStoneMat && (includeGableNegX || includeGablePosX)) {
    const tri = new THREE.Shape();
    tri.moveTo(-spanZ * 0.5, 0);
    tri.lineTo(spanZ * 0.5, 0);
    tri.lineTo(0, ridgeHeight);
    tri.closePath();

    const triGeo = new THREE.ExtrudeGeometry(tri, { depth: 0.7, bevelEnabled: false });
    triGeo.rotateY(Math.PI / 2);
    triGeo.translate(-0.35, 0, 0);

    if (includeGableNegX) {
      const gNeg = new THREE.Mesh(triGeo, gableStoneMat);
      gNeg.position.x = -lengthX * 0.5 + 0.35;
      group.add(gNeg);
    }
    if (includeGablePosX) {
      const gPos = new THREE.Mesh(triGeo, gableStoneMat);
      gPos.position.x = lengthX * 0.5 - 0.35;
      group.add(gPos);
    }
  }

  enableShadows(group);
  return group;
}

/**
 * Creates a true basilican stepped West Facade wall (matching the central nave height + gable
 * and stepping down along the exact lean-to roof slope of the side aisles — zero protruding walls!).
 */
export function createBasilicanWestFacade(
  centralHalfW: number,
  totalHalfW: number,
  aisleOuterH: number,
  aisleInnerH: number,
  naveEavesH: number,
  naveRidgeH: number,
  thickness: number,
  material: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(-totalHalfW, 0);
  shape.lineTo(totalHalfW, 0);
  shape.lineTo(totalHalfW, aisleOuterH);
  shape.lineTo(centralHalfW, aisleInnerH);
  shape.lineTo(centralHalfW, naveEavesH);
  shape.lineTo(0, naveRidgeH);
  shape.lineTo(-centralHalfW, naveEavesH);
  shape.lineTo(-centralHalfW, aisleInnerH);
  shape.lineTo(-totalHalfW, aisleOuterH);
  shape.closePath();

  // Central west portal opening
  const portalHole = new THREE.Path();
  portalHole.moveTo(-1.45, 0);
  portalHole.lineTo(1.45, 0);
  portalHole.lineTo(1.45, 3.2);
  portalHole.lineTo(0, 4.9);
  portalHole.lineTo(-1.45, 3.2);
  portalHole.closePath();
  shape.holes.push(portalHole);

  // Western rose window cutout
  const roseHole = new THREE.Path();
  roseHole.absarc(0, 9.5, 1.5, 0, Math.PI * 2, true);
  shape.holes.push(roseHole);

  // Flanking side-aisle lancet windows
  for (const side of [-1, 1]) {
    const cx = side * 6.9;
    const h = new THREE.Path();
    h.moveTo(cx - 0.55, 2.6);
    h.lineTo(cx + 0.55, 2.6);
    h.lineTo(cx + 0.55, 5.1);
    h.lineTo(cx, 6.0);
    h.lineTo(cx - 0.55, 5.1);
    h.closePath();
    shape.holes.push(h);
  }

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geo.translate(0, 0, -thickness * 0.5);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
