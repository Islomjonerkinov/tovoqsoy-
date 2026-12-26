import * as THREE from 'three';

export const RESIDENCE_LEVELS = Object.freeze({
  groundFloor: 0.9,
  firstFloorHeight: 3.3,
  firstToSecondStep: 3.6,
  typicalStep: 3.3,
  floorBases: Object.freeze([0.9, 4.5, 7.8, 11.1, 14.4]),
  roof: 16.8,
});

const FACADE_BANDS = [4.2, 7.8, 11.1, 14.4];
const CAR_COLORS = ['carRed', 'carPearl', 'carSilver', 'carGreen', 'carBlue'];
const transform = new THREE.Object3D();

export function createModelResources() {
  const materials = {
    walls: new THREE.MeshStandardMaterial({ color: '#c8c8c8', roughness: 0.82 }),
    frame: new THREE.MeshStandardMaterial({ color: '#eeeDE6', roughness: 0.68 }),
    dark: new THREE.MeshStandardMaterial({ color: '#383e42', roughness: 0.72, metalness: 0.08 }),
    sill: new THREE.MeshStandardMaterial({ color: '#5e2129', roughness: 0.7 }),
    roofTrim: new THREE.MeshStandardMaterial({ color: '#006f3d', roughness: 0.58, metalness: 0.12 }),
    glass: new THREE.MeshStandardMaterial({ color: '#7895a6', roughness: 0.2, metalness: 0.58 }),
    roof: new THREE.MeshStandardMaterial({ color: '#414a51', roughness: 0.76, flatShading: true }),
    railing: new THREE.MeshStandardMaterial({ color: '#252b2e', roughness: 0.5, metalness: 0.5 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#b8b7af', roughness: 0.94 }),
    paving: new THREE.MeshStandardMaterial({ color: '#d2cfc3', roughness: 0.95 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#3f464a', roughness: 0.96 }),
    roadLine: new THREE.MeshStandardMaterial({ color: '#e7e4d8', roughness: 0.9 }),
    grass: new THREE.MeshStandardMaterial({ color: '#668452', roughness: 1 }),
    lawn: new THREE.MeshStandardMaterial({ color: '#78975e', roughness: 1 }),
    earth: new THREE.MeshStandardMaterial({ color: '#8b8878', roughness: 1 }),
    context: new THREE.MeshStandardMaterial({ color: '#aaa9a1', roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ color: '#765338', roughness: 0.88 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#62503b', roughness: 1 }),
    leaves: new THREE.MeshStandardMaterial({ color: '#526f45', roughness: 1, flatShading: true }),
    leavesLight: new THREE.MeshStandardMaterial({ color: '#708955', roughness: 1, flatShading: true }),
    rubberRed: new THREE.MeshStandardMaterial({ color: '#a95648', roughness: 0.94 }),
    rubberBlue: new THREE.MeshStandardMaterial({ color: '#568b96', roughness: 0.94 }),
    playYellow: new THREE.MeshStandardMaterial({ color: '#d5a73d', roughness: 0.72 }),
    tire: new THREE.MeshStandardMaterial({ color: '#1d2021', roughness: 0.9 }),
    carRed: new THREE.MeshStandardMaterial({ color: '#943f3b', roughness: 0.36, metalness: 0.36 }),
    carPearl: new THREE.MeshStandardMaterial({ color: '#e4e2d9', roughness: 0.32, metalness: 0.3 }),
    carSilver: new THREE.MeshStandardMaterial({ color: '#929a9d', roughness: 0.3, metalness: 0.55 }),
    carGreen: new THREE.MeshStandardMaterial({ color: '#526e57', roughness: 0.36, metalness: 0.35 }),
    carBlue: new THREE.MeshStandardMaterial({ color: '#405c70', roughness: 0.34, metalness: 0.4 }),
  };

  return {
    materials,
    box: new THREE.BoxGeometry(1, 1, 1),
    label: new THREE.PlaneGeometry(3.8, 1.15),
    treeTrunk: new THREE.CylinderGeometry(0.5, 0.68, 1, 7),
    treeCrown: new THREE.IcosahedronGeometry(1, 1),
    gazeboRoof: new THREE.ConeGeometry(1, 1, 4),
    carWheel: new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12).rotateZ(Math.PI / 2),
  };
}

export class BoxBatch {
  constructor(group, resources) {
    this.group = group;
    this.resources = resources;
    this.items = new Map();
  }

  add(material, x, y, z, width, height, depth, rotation = 0) {
    if (width <= 0 || height <= 0 || depth <= 0) return;
    if (!this.items.has(material)) this.items.set(material, []);
    if (typeof rotation === 'number') transform.rotation.set(0, rotation, 0);
    else transform.rotation.set(rotation[0] || 0, rotation[1] || 0, rotation[2] || 0);
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    this.items.get(material).push(transform.matrix.clone());
  }

  flush(prefix, blockId) {
    const meshes = [];
    for (const [materialKey, matrices] of this.items) {
      if (!matrices.length) continue;
      const material = this.resources.materials[materialKey];
      if (!material) throw new Error(`Unknown model material: ${materialKey}`);
      const mesh = new THREE.InstancedMesh(this.resources.box, material, matrices.length);
      mesh.name = `${prefix}-${materialKey}`;
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
      mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = !['glass', 'roadLine', 'asphalt', 'grass', 'lawn', 'earth'].includes(materialKey);
      mesh.receiveShadow = true;
      mesh.userData.type = blockId ? 'building-part' : 'site-part';
      if (blockId) {
        mesh.userData.blockId = blockId;
        mesh.userData.selectable = true;
      }
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      this.group.add(mesh);
      meshes.push(mesh);
    }
    this.items.clear();
    return meshes;
  }
}

export function createFootprint(width, depth, mirrored = false) {
  const w = width / 2;
  const d = depth / 2;
  const wing = Math.max(4.4, width * 0.18);
  const points = [
    [-w, -d], [w, -d], [w, d - 4.6], [w - wing, d - 4.6],
    [w - wing, d], [w - wing - 4.5, d], [w - wing - 4.5, d - 2.8],
    [-w + wing, d - 2.8], [-w + wing, d], [-w, d],
    [-w, d - 5.8], [-w + 2.2, d - 5.8], [-w + 2.2, -d + 4.2],
    [-w, -d + 4.2],
  ];
  const result = mirrored ? points.map(([x, z]) => [-x, z]).reverse() : points;
  result.userData = 'CAD vertexlari berilmagan: notch konturlari AR gabaritlar ichidagi vizual interpretatsiya.';
  return result;
}

function prismGeometry(points, height) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], index) => {
    if (index === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    steps: 1,
    bevelEnabled: false,
    curveSegments: 1,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

function edgeData(start, end) {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const length = Math.hypot(dx, dz);
  const tx = dx / length;
  const tz = dz / length;
  return {
    start,
    length,
    tx,
    tz,
    nx: tz,
    nz: -tx,
    rotation: Math.atan2(-tz, tx),
  };
}

function eachEdge(points, callback) {
  points.forEach((point, index) => {
    const edge = edgeData(point, points[(index + 1) % points.length]);
    if (edge.length > 0.01) callback(edge, index);
  });
}

function edgePoint(edge, along, outward, y) {
  return new THREE.Vector3(
    edge.start[0] + edge.tx * along + edge.nx * outward,
    y,
    edge.start[1] + edge.tz * along + edge.nz * outward,
  );
}

function facadeBox(batch, material, edge, along, y, outward, width, height, depth) {
  const point = edgePoint(edge, along, outward, y);
  batch.add(material, point.x, point.y, point.z, width, height, depth, edge.rotation);
}

function addBalcony(batch, edge, along, floorY, bayWidth) {
  const width = Math.min(2.7, bayWidth * 0.88);
  const projection = 1.05;
  facadeBox(batch, 'concrete', edge, along, floorY + 0.12, projection / 2, width, 0.18, projection + 0.16);
  facadeBox(batch, 'railing', edge, along, floorY + 1.18, projection, width, 0.06, 0.06);
  facadeBox(batch, 'railing', edge, along, floorY + 0.37, projection, width, 0.045, 0.045);
  for (let bar = 0; bar < 8; bar += 1) {
    const offset = along - width / 2 + (bar / 7) * width;
    facadeBox(batch, 'railing', edge, offset, floorY + 0.76, projection, 0.035, 0.84, 0.035);
  }
  for (const side of [-1, 1]) {
    const point = edgePoint(edge, along + side * width / 2, projection / 2, floorY + 1.18);
    batch.add('railing', point.x, point.y, point.z, 0.05, 0.055, projection, edge.rotation);
    facadeBox(batch, 'railing', edge, along + side * width / 2, floorY + 0.76, projection, 0.045, 0.84, 0.045);
  }
}

function addWindow(batch, edge, along, centerY, height, bayWidth, balcony) {
  const width = Math.min(1.28, bayWidth * 0.53);
  facadeBox(batch, 'frame', edge, along, centerY, 0.13, width + 0.38, height + 0.34, 0.18);
  facadeBox(batch, 'dark', edge, along, centerY, 0.235, width + 0.13, height + 0.12, 0.08);
  facadeBox(batch, 'glass', edge, along, centerY, 0.29, width, height, 0.045);
  facadeBox(batch, 'frame', edge, along, centerY, 0.325, 0.055, height, 0.04);
  facadeBox(batch, 'dark', edge, along, centerY + height * 0.17, 0.325, width, 0.04, 0.035);
  facadeBox(batch, 'sill', edge, along, centerY - height / 2 - 0.14, 0.19, width + 0.46, 0.1, 0.38);
  if (balcony) addBalcony(batch, edge, along, centerY - height / 2 - 0.34, bayWidth);
}

function hipRoofGeometry(width, depth, height) {
  const w = width / 2;
  const d = depth / 2;
  const ridge = Math.max(0.4, width - depth) / 2;
  const positions = new Float32Array([
    -w, 0, -d, w, 0, -d, w, 0, d, -w, 0, d,
    -ridge, height, 0, ridge, height, 0,
  ]);
  const indices = [
    0, 4, 5, 0, 5, 1,
    1, 5, 2,
    3, 2, 5, 3, 5, 4,
    0, 3, 4,
    0, 1, 2, 0, 2, 3,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function addRoof(group, batch, resources, block) {
  const overhangWidth = block.width + 0.9;
  const overhangDepth = block.depth + 0.9;
  const roofHeight = block.roofHeight ?? (block.id === '2' || block.id === '4' ? 2.8 : 2.55);
  const roof = new THREE.Mesh(
    hipRoofGeometry(overhangWidth, overhangDepth, roofHeight),
    resources.materials.roof,
  );
  roof.name = `building-${block.id}-hip-roof`;
  roof.position.y = RESIDENCE_LEVELS.roof + 0.05;
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData = { type: 'building-part', blockId: block.id, selectable: true, roofType: 'visual-hip' };
  group.add(roof);

  const y = RESIDENCE_LEVELS.roof + 0.06;
  batch.add('roofTrim', 0, y, -overhangDepth / 2, overhangWidth, 0.12, 0.12);
  batch.add('roofTrim', 0, y, overhangDepth / 2, overhangWidth, 0.12, 0.12);
  batch.add('roofTrim', -overhangWidth / 2, y, 0, 0.12, 0.12, overhangDepth);
  batch.add('roofTrim', overhangWidth / 2, y, 0, 0.12, 0.12, overhangDepth);
  batch.add('roof', 0, RESIDENCE_LEVELS.roof + roofHeight + 0.07, 0, Math.max(0.4, block.width - block.depth), 0.12, 0.16);
}

function addEntrance(batch, edge) {
  const middle = edge.length / 2;
  facadeBox(batch, 'frame', edge, middle, 2.22, 0.18, 2.35, 2.75, 0.22);
  facadeBox(batch, 'glass', edge, middle, 2.17, 0.32, 2.02, 2.5, 0.08);
  facadeBox(batch, 'dark', edge, middle, 2.17, 0.38, 0.07, 2.5, 0.05);
  facadeBox(batch, 'dark', edge, middle, 3.65, 0.82, 3.4, 0.16, 1.65);
  for (let step = 0; step < 5; step += 1) {
    const height = (step + 1) * 0.18;
    facadeBox(batch, 'concrete', edge, middle, height / 2, 1.55 - step * 0.29, 4.1, height, 0.62);
  }
}

function addBlockLabel(group, resources, block, frontEdge) {
  const canvas = globalThis.document?.createElement?.('canvas');
  if (!canvas) return;
  canvas.width = 512;
  canvas.height = 160;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'rgba(31, 43, 43, 0.94)';
  context.fillRect(4, 4, 504, 152);
  context.strokeStyle = '#c9b887';
  context.lineWidth = 4;
  context.strokeRect(8, 8, 496, 144);
  context.fillStyle = '#f4f0e4';
  context.font = '600 62px Arial, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(`${block.id}-BLOK`, 256, 82);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const label = new THREE.Mesh(resources.label, material);
  label.name = `building-${block.id}-label`;
  const point = edgePoint(frontEdge, frontEdge.length / 2, 0.48, 14.9);
  label.position.copy(point);
  label.rotation.y = Math.atan2(frontEdge.nx, frontEdge.nz);
  label.userData = { type: 'building-label', blockId: block.id };
  group.add(label);
}

export function buildBuilding(block, resources) {
  const group = new THREE.Group();
  group.name = `building-${block.id}`;
  group.position.fromArray(block.position);
  group.rotation.y = block.rotation;
  group.userData = {
    type: 'building',
    blockId: block.id,
    selectable: true,
    units: 'meters',
    width: block.width,
    depth: block.depth,
    floors: block.floors,
    unitsPerFloor: block.unitsPerFloor,
    floorBases: [...RESIDENCE_LEVELS.floorBases],
    roofElevation: RESIDENCE_LEVELS.roof,
    footprintAccuracy: 'visual-interpretation-no-cad-vertices',
    dimensionsSource: block.dimensionsSource,
    widthDepthAccuracy: block.dimensionsSource === 'AR' ? 'AR-width-depth' : 'visual-interpretation-not-AR',
    brFootprintAreaM2: block.brFootprintAreaM2,
    brFootprintAreaDisplayM2: block.brFootprintAreaDisplayM2,
    visualVariantOf: block.visualVariantOf,
    clusterId: block.clusterId,
    connectedTo: block.connectedTo,
    attachment: block.attach,
    planBounds: block.planBounds,
    brTableFloorCount: block.brTableFloorCount,
    floorCountConfirmed: block.floorCountConfirmed,
    visualFloorCount: block.visualFloorCount,
    documentSource: block.dimensionsSource === 'AR' ? 'block-AR' : 'shared-BR-fallback',
    pdf: block.pdf,
    drawings: block.drawings,
  };

  const points = createFootprint(block.width, block.depth, block.mirrored);
  const plinth = new THREE.Mesh(prismGeometry(points, RESIDENCE_LEVELS.groundFloor), resources.materials.dark);
  plinth.name = `building-${block.id}-plinth`;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const walls = new THREE.Mesh(
    prismGeometry(points, RESIDENCE_LEVELS.roof - RESIDENCE_LEVELS.groundFloor),
    resources.materials.walls,
  );
  walls.name = `building-${block.id}-walls`;
  walls.position.y = RESIDENCE_LEVELS.groundFloor;
  walls.castShadow = true;
  walls.receiveShadow = true;
  group.add(walls);
  for (const mesh of [plinth, walls]) {
    mesh.userData = { type: 'building-part', blockId: block.id, selectable: true };
  }

  const batch = new BoxBatch(group, resources);
  let entranceEdge;
  eachEdge(points, (edge) => {
    if (edge.nz > 0.9 && (!entranceEdge || edge.length > entranceEdge.length)) entranceEdge = edge;
  });

  eachEdge(points, (edge, edgeIndex) => {
    for (const level of FACADE_BANDS) {
      facadeBox(batch, 'frame', edge, edge.length / 2, level, 0.07, edge.length + 0.025, 0.105, 0.14);
    }
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.47, 0.11, edge.length + 0.08, 0.16, 0.23);
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.64, 0.16, edge.length + 0.14, 0.15, 0.34);
    facadeBox(batch, 'dark', edge, edge.length / 2, 16.78, 0.13, edge.length + 0.12, 0.1, 0.28);

    const columns = Math.max(1, Math.floor((edge.length - 0.35) / 2.65));
    const bayWidth = edge.length / columns;
    for (let column = 0; column < columns; column += 1) {
      const along = (column + 0.5) * bayWidth;
      const hasDarkCladding = (column + edgeIndex) % 3 === 1 && bayWidth > 2;
      if (hasDarkCladding) {
        facadeBox(batch, 'dark', edge, along, 8.69, 0.055, Math.min(2.05, bayWidth * 0.72), 15.25, 0.11);
        for (const side of [-1, 1]) {
          facadeBox(batch, 'frame', edge, along + side * Math.min(1.14, bayWidth * 0.4), 8.69, 0.145, 0.18, 15.45, 0.18);
        }
      }
      RESIDENCE_LEVELS.floorBases.forEach((floorBase, floorIndex) => {
        const isEntrance = edge === entranceEdge && floorIndex === 0 && Math.abs(along - edge.length / 2) < 1.55;
        if (isEntrance) return;
        const height = floorIndex === 4 ? 1.8 : 2.35;
        const centerY = floorBase + (floorIndex === 4 ? 1.05 : 1.53);
        const hasBalcony = floorIndex > 0 && edge.nz > 0.55 && bayWidth > 2.15 && column % 2 === 0;
        addWindow(batch, edge, along, centerY, height, bayWidth, hasBalcony);
      });
    }
    if (edge.length > 1.4) {
      facadeBox(batch, 'frame', edge, 0.06, 8.82, 0.15, 0.28, 15.95, 0.28);
      facadeBox(batch, 'frame', edge, edge.length - 0.06, 8.82, 0.15, 0.28, 15.95, 0.28);
    }
  });

  if (entranceEdge) {
    addEntrance(batch, entranceEdge);
    addBlockLabel(group, resources, block, entranceEdge);
  }
  addRoof(group, batch, resources, block);
  batch.flush(`building-${block.id}`, block.id);
  return group;
}

function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function addGazebo(batch, x, z) {
  batch.add('paving', x, 0.18, z, 3.7, 0.22, 3.7);
  for (const px of [-1.35, 1.35]) {
    for (const pz of [-1.35, 1.35]) {
      batch.add('wood', x + px, 1.55, z + pz, 0.16, 2.75, 0.16);
    }
  }
  for (const side of [-1, 1]) {
    batch.add('wood', x, 2.85, z + side * 1.35, 3.05, 0.18, 0.16);
    batch.add('wood', x + side * 1.35, 2.85, z, 0.16, 0.18, 3.05);
    batch.add('wood', x, 0.88, z + side * 1.35, 2.7, 0.09, 0.09);
    batch.add('wood', x + side * 1.35, 0.88, z, 0.09, 0.09, 2.7);
  }
  batch.add('wood', x, 0.58, z, 2.35, 0.16, 0.52);
}

function addPlayground(batch, x, z, variant) {
  batch.add(variant === 0 ? 'rubberRed' : 'rubberBlue', x, 0.17, z, 7.1, 0.16, 6.2);
  if (variant === 0) {
    for (const side of [-1, 1]) {
      batch.add('playYellow', x - 1.6 + side * 0.85, 1.35, z - 0.8, 0.12, 2.55, 0.12, [0, 0, side * -0.16]);
      batch.add('dark', x - 1.6 + side * 0.42, 1.68, z - 0.8, 0.025, 1.55, 0.025);
    }
    batch.add('playYellow', x - 1.6, 2.56, z - 0.8, 2.05, 0.13, 0.13);
    batch.add('wood', x - 1.6, 0.88, z - 0.8, 0.75, 0.09, 0.32);
    batch.add('rubberBlue', x + 1.35, 1.05, z + 0.35, 0.85, 0.12, 2.65, [-0.48, 0, 0]);
    batch.add('playYellow', x + 1.35, 1.65, z - 0.85, 1.05, 0.13, 1.0);
    for (const side of [-1, 1]) {
      batch.add('playYellow', x + 1.35 + side * 0.43, 1.25, z - 0.85, 0.08, 2.1, 0.08);
    }
  } else {
    batch.add('playYellow', x, 0.72, z, 0.32, 1.0, 0.32);
    batch.add('rubberRed', x, 1.18, z, 4.25, 0.16, 0.38, [0, 0, -0.09]);
    for (const side of [-1, 1]) {
      batch.add('dark', x + side * 1.65, 1.42, z, 0.09, 0.52, 0.09);
      batch.add('playYellow', x + side * 2.6, 1.05, z + 1.6, 0.13, 1.75, 0.13);
      batch.add('playYellow', x + side * 2.6, 1.05, z - 1.6, 0.13, 1.75, 0.13);
    }
    for (let rung = 0; rung < 4; rung += 1) {
      batch.add('rubberRed', x, 0.5 + rung * 0.42, z + 1.6, 5.25, 0.09, 0.09);
    }
  }
}

function addCars(batch, group, resources, carPositions) {
  const wheelMatrices = [];
  carPositions.forEach(({ x, z, rotation, color }, index) => {
    const carColor = color || CAR_COLORS[index % CAR_COLORS.length];
    batch.add('tire', x, 0.34, z, 1.62, 0.25, 3.45, rotation);
    batch.add(carColor, x, 0.62, z, 1.78, 0.55, 4.05, rotation);
    batch.add('glass', x, 1.04, z - 0.12, 1.53, 0.55, 2.1, rotation);
    batch.add(carColor, x, 1.35, z - 0.12, 1.48, 0.09, 1.82, rotation);
    batch.add('frame', x, 0.64, z + 2.04, 1.25, 0.13, 0.045, rotation);
    for (const wx of [-0.91, 0.91]) {
      for (const wz of [-1.32, 1.32]) {
        const rotatedX = wx * Math.cos(rotation) + wz * Math.sin(rotation);
        const rotatedZ = -wx * Math.sin(rotation) + wz * Math.cos(rotation);
        transform.position.set(x + rotatedX, 0.39, z + rotatedZ);
        transform.rotation.set(0, rotation, 0);
        transform.scale.set(1, 1, 1);
        transform.updateMatrix();
        wheelMatrices.push(transform.matrix.clone());
      }
    }
  });
  const wheels = new THREE.InstancedMesh(resources.carWheel, resources.materials.tire, wheelMatrices.length);
  wheels.name = 'site-car-wheels';
  wheelMatrices.forEach((matrix, index) => wheels.setMatrixAt(index, matrix));
  wheels.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  wheels.instanceMatrix.needsUpdate = true;
  wheels.castShadow = true;
  wheels.computeBoundingBox();
  wheels.computeBoundingSphere();
  group.add(wheels);
}

function addTrees(group, resources, site, clusters) {
  const positions = [];
  for (let z = site.minZ + 15; z <= site.maxZ - 15; z += 10) {
    positions.push([site.minX + 11, z], [site.maxX - 11, z]);
  }
  for (let x = site.minX + 14; x <= site.maxX - 14; x += 11) {
    if (Math.abs(x) > 10) positions.push([x, site.minZ + 12]);
  }
  positions.push([-7.4, site.minZ + 17], [7.4, site.minZ + 17]);
  clusters.forEach(({ courtyard }) => {
    for (const side of [-1, 1]) {
      positions.push([
        courtyard.x + side * (courtyard.width / 2 - 1.2),
        courtyard.minZ + 4.2,
      ]);
    }
  });

  const random = seededRandom(1701);
  const trunk = new THREE.InstancedMesh(resources.treeTrunk, resources.materials.trunk, positions.length);
  const lowerCrown = new THREE.InstancedMesh(resources.treeCrown, resources.materials.leaves, positions.length);
  const upperCrown = new THREE.InstancedMesh(resources.treeCrown, resources.materials.leavesLight, positions.length);
  positions.forEach(([x, z], index) => {
    const scale = 0.82 + random() * 0.38;
    const angle = random() * Math.PI;
    transform.position.set(x, 1.55 * scale, z);
    transform.rotation.set(0, angle, 0);
    transform.scale.set(0.38 * scale, 3.1 * scale, 0.38 * scale);
    transform.updateMatrix();
    trunk.setMatrixAt(index, transform.matrix);
    transform.position.set(x, 4.05 * scale, z);
    transform.scale.set(1.75 * scale, 2.25 * scale, 1.65 * scale);
    transform.updateMatrix();
    lowerCrown.setMatrixAt(index, transform.matrix);
    transform.position.set(x + 0.35 * scale, 5.65 * scale, z - 0.18 * scale);
    transform.scale.set(1.3 * scale, 1.65 * scale, 1.25 * scale);
    transform.updateMatrix();
    upperCrown.setMatrixAt(index, transform.matrix);
  });
  for (const [name, mesh] of [['trunks', trunk], ['lower-crowns', lowerCrown], ['upper-crowns', upperCrown]]) {
    mesh.name = `site-trees-${name}`;
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}

function addPerimeter(batch, site) {
  const minX = site.minX + 1;
  const maxX = site.maxX - 1;
  const minZ = site.minZ + 1;
  const maxZ = site.maxZ - 1;
  const centerZ = (minZ + maxZ) / 2;
  const depth = maxZ - minZ;
  for (const x of [minX, maxX]) {
    batch.add('concrete', x, 0.43, centerZ, 0.28, 0.85, depth);
    batch.add('railing', x, 1.02, centerZ, 0.08, 0.08, depth);
  }
  for (const z of [minZ, maxZ]) {
    for (const [start, end] of [[minX, -5.8], [5.8, maxX]]) {
      batch.add('concrete', (start + end) / 2, 0.43, z, end - start, 0.85, 0.28);
      batch.add('railing', (start + end) / 2, 1.02, z, end - start, 0.08, 0.08);
    }
    for (const x of [-5.8, 5.8]) batch.add('dark', x, 0.9, z, 0.55, 1.8, 0.55);
  }
  for (let z = minZ + 3; z <= maxZ - 3; z += 8) {
    for (const x of [minX, maxX]) batch.add('dark', x, 0.75, z, 0.46, 1.5, 0.46);
  }
}

function buildCentralRoad(resources, layout) {
  const { centralRoad, site } = layout;
  const group = new THREE.Group();
  group.name = 'central-access-road';
  group.userData = {
    type: 'road',
    role: 'central-road-between-connected-clusters',
    units: 'meters',
    width: centralRoad.width,
    carriagewayBounds: centralRoad,
    surface: 'asphalt',
    dashedLaneMarkings: true,
    kerb: true,
    entrances: centralRoad.entrances,
  };
  const batch = new BoxBatch(group, resources);
  const centerZ = (centralRoad.minZ + centralRoad.maxZ) / 2;
  const length = centralRoad.maxZ - centralRoad.minZ;
  batch.add('asphalt', 0, 0.035, centerZ, centralRoad.width, 0.13, length);
  for (let z = centralRoad.minZ + 3; z <= centralRoad.maxZ - 3; z += 6) {
    batch.add('roadLine', 0, 0.115, z, 0.12, 0.025, 2.8);
  }
  const kerbMinZ = site.minZ + 10;
  const kerbMaxZ = site.maxZ - 10;
  const kerbLength = kerbMaxZ - kerbMinZ;
  const kerbCenterZ = (kerbMinZ + kerbMaxZ) / 2;
  for (const side of [-1, 1]) {
    batch.add('concrete', side * 5.15, 0.17, kerbCenterZ, 0.3, 0.3, kerbLength);
    batch.add('paving', side * 6.45, 0.09, kerbCenterZ, 2.2, 0.16, kerbLength);
    batch.add('roadLine', side * 4.55, 0.115, kerbCenterZ, 0.08, 0.025, kerbLength);
  }
  batch.flush('central-road');
  return group;
}

function addParkingLot(batch, carPositions, x, z, colorOffset) {
  const columns = 8;
  const spacing = 2.7;
  const width = columns * spacing + 0.6;
  const left = x - columns * spacing / 2;
  batch.add('asphalt', x, 0.08, z, width, 0.12, 6.4);
  for (let column = 0; column <= columns; column += 1) {
    batch.add('roadLine', left + column * spacing, 0.16, z, 0.065, 0.025, 5.5);
  }
  batch.add('roadLine', x, 0.16, z + 2.75, columns * spacing, 0.025, 0.065);
  for (let column = 0; column < columns; column += 1) {
    carPositions.push({
      x: left + (column + 0.5) * spacing,
      z,
      rotation: Math.PI,
      color: CAR_COLORS[(column + colorOffset) % CAR_COLORS.length],
    });
  }
}

function addCourtyards(batch, group, resources, clusters) {
  const gazeboPositions = [];
  clusters.forEach(({ courtyard }, index) => {
    const { x, z, width, depth, minZ, maxZ } = courtyard;
    batch.add('lawn', x, 0.12, z, width, 0.16, depth);
    for (const side of [-1, 1]) {
      batch.add('paving', x + side * width / 2, 0.18, z, 1.0, 0.16, depth + 1);
      batch.add('paving', x, 0.18, z + side * depth / 2, width + 1, 0.16, 1.0);
    }
    batch.add('paving', x, 0.2, z, 1.35, 0.16, depth);
    batch.add('paving', x, 0.2, z, width, 0.16, 1.35);
    addPlayground(batch, x, minZ + 4.5, index);
    for (const side of [-1, 1]) {
      const gazeboX = x + side * (width / 2 - 3);
      const gazeboZ = maxZ - 4;
      addGazebo(batch, gazeboX, gazeboZ);
      gazeboPositions.push([gazeboX, gazeboZ]);
      batch.add('wood', x + side * (width / 2 - 1.8), 0.58, z, 0.52, 0.16, 2.35);
    }
  });
  const gazeboRoofs = new THREE.InstancedMesh(resources.gazeboRoof, resources.materials.roof, gazeboPositions.length);
  gazeboPositions.forEach(([x, z], index) => {
    transform.position.set(x, 3.42, z);
    transform.rotation.set(0, Math.PI / 4, 0);
    transform.scale.set(2.35, 1.05, 2.35);
    transform.updateMatrix();
    gazeboRoofs.setMatrixAt(index, transform.matrix);
  });
  gazeboRoofs.name = 'site-courtyard-gazebo-hip-roofs';
  gazeboRoofs.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  gazeboRoofs.instanceMatrix.needsUpdate = true;
  gazeboRoofs.castShadow = true;
  gazeboRoofs.computeBoundingBox();
  gazeboRoofs.computeBoundingSphere();
  group.add(gazeboRoofs);
}

export function buildSite(resources, layout) {
  const { site, clusters, centralRoad } = layout;
  const group = new THREE.Group();
  group.name = 'residence-site';
  group.userData = {
    type: 'site',
    units: 'meters',
    layoutAccuracy: 'D3 aerial kompozitsiyasiga yaqin vizual interpretatsiya; AR joylashuv chizmasi emas.',
    connectedClusterIds: clusters.map((cluster) => cluster.id),
    centralRoad: centralRoad,
    playgrounds: 2,
    gazebos: 4,
    parkingSpaces: clusters.length * 8,
  };
  const batch = new BoxBatch(group, resources);
  const centerX = (site.minX + site.maxX) / 2;
  const centerZ = (site.minZ + site.maxZ) / 2;
  const siteWidth = site.maxX - site.minX;
  const siteDepth = site.maxZ - site.minZ;
  batch.add('earth', centerX, -0.24, centerZ, siteWidth + 36, 0.3, siteDepth + 36);
  batch.add('grass', centerX, -0.07, centerZ, siteWidth, 0.2, siteDepth);

  const horizontalRoadWidth = siteWidth - 10;
  const verticalRoadDepth = siteDepth - 10;
  for (const z of [site.minZ + 5, site.maxZ - 5]) {
    batch.add('asphalt', centerX, 0.015, z, horizontalRoadWidth, 0.12, 6.5);
    for (let x = site.minX + 12; x <= site.maxX - 12; x += 7) {
      if (Math.abs(x) > 7) batch.add('roadLine', x, 0.09, z, 2.5, 0.025, 0.09);
    }
  }
  for (const x of [site.minX + 5, site.maxX - 5]) {
    batch.add('asphalt', x, 0.015, centerZ, 6.5, 0.12, verticalRoadDepth);
    for (let z = site.minZ + 12; z <= site.maxZ - 12; z += 7) {
      batch.add('roadLine', x, 0.09, z, 0.09, 0.025, 2.5);
    }
  }
  for (const z of [site.minZ + 8.55, site.maxZ - 8.55]) {
    for (const [start, end] of [[site.minX + 9, -5.6], [5.6, site.maxX - 9]]) {
      batch.add('concrete', (start + end) / 2, 0.13, z, end - start, 0.24, 0.25);
    }
  }
  for (const x of [site.minX + 8.55, site.maxX - 8.55]) {
    batch.add('concrete', x, 0.13, centerZ, 0.25, 0.24, siteDepth - 20);
  }

  group.add(buildCentralRoad(resources, layout));
  addCourtyards(batch, group, resources, clusters);
  const carPositions = [];
  clusters.forEach((cluster, index) => {
    const parkingX = (cluster.bounds.minX + cluster.bounds.maxX) / 2;
    addParkingLot(batch, carPositions, parkingX, site.maxZ - 13, index * 2);
  });
  addCars(batch, group, resources, carPositions);
  addPerimeter(batch, site);

  for (const [x, z, width, depth, height] of [
    [site.minX - 12, centerZ - 24, 12, 24, 6],
    [site.minX - 13, centerZ + 16, 14, 22, 4.5],
    [site.maxX + 12, centerZ - 18, 13, 27, 7],
    [site.maxX + 13, centerZ + 23, 16, 20, 5],
    [centerX - 34, site.minZ - 12, 23, 10, 5.5],
    [centerX + 31, site.minZ - 12, 25, 11, 4],
  ]) {
    batch.add('context', x, height / 2 - 0.05, z, width, height, depth);
    batch.add('roof', x, height + 0.08, z, width + 0.35, 0.18, depth + 0.35);
  }
  batch.flush('site');
  addTrees(group, resources, site, clusters);
  return group;
}
