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
    walls: new THREE.MeshStandardMaterial({ color: '#deded9', roughness: 0.84 }),
    frame: new THREE.MeshStandardMaterial({ color: '#f4f3ed', roughness: 0.7 }),
    dark: new THREE.MeshStandardMaterial({ color: '#343b41', roughness: 0.78, metalness: 0.05 }),
    plinth: new THREE.MeshStandardMaterial({ color: '#292f33', roughness: 0.94 }),
    stoneJoint: new THREE.MeshStandardMaterial({ color: '#50565a', roughness: 0.96 }),
    sill: new THREE.MeshStandardMaterial({ color: '#f0efe9', roughness: 0.76 }),
    roofTrim: new THREE.MeshStandardMaterial({ color: '#d9dad6', roughness: 0.72, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({ color: '#344b59', roughness: 0.22, metalness: 0.42 }),
    roof: new THREE.MeshStandardMaterial({ color: '#515861', roughness: 0.8, flatShading: true }),
    dormer: new THREE.MeshStandardMaterial({ color: '#202830', roughness: 0.6, metalness: 0.16 }),
    railing: new THREE.MeshStandardMaterial({ color: '#252b2e', roughness: 0.5, metalness: 0.5 }),
    concrete: new THREE.MeshStandardMaterial({ color: '#b9bbb7', roughness: 0.94 }),
    paving: new THREE.MeshStandardMaterial({ color: '#c9c8c1', roughness: 0.95 }),
    siteBase: new THREE.MeshStandardMaterial({ color: '#f7f8f6', roughness: 1 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#171b1e', roughness: 0.97 }),
    roadLine: new THREE.MeshStandardMaterial({ color: '#eceee9', roughness: 0.9 }),
    grass: new THREE.MeshStandardMaterial({ color: '#47643a', roughness: 1 }),
    lawn: new THREE.MeshStandardMaterial({ color: '#587744', roughness: 1 }),
    wood: new THREE.MeshStandardMaterial({ color: '#765338', roughness: 0.88 }),
    trunk: new THREE.MeshStandardMaterial({ color: '#62503b', roughness: 1 }),
    leaves: new THREE.MeshStandardMaterial({ color: '#42643b', roughness: 1, flatShading: true }),
    leavesLight: new THREE.MeshStandardMaterial({ color: '#65814c', roughness: 1, flatShading: true }),
    rubberRed: new THREE.MeshStandardMaterial({ color: '#a94e43', roughness: 0.94 }),
    rubberBlue: new THREE.MeshStandardMaterial({ color: '#398399', roughness: 0.94 }),
    playYellow: new THREE.MeshStandardMaterial({ color: '#d5a73d', roughness: 0.72 }),
    tire: new THREE.MeshStandardMaterial({ color: '#15191b', roughness: 0.9 }),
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
      mesh.castShadow = !['glass', 'roadLine', 'asphalt', 'grass', 'lawn', 'siteBase'].includes(materialKey);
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
  const points = [[-w, -d], [w, -d], [w, d], [-w, d]];
  const result = mirrored ? [...points].reverse() : points;
  result.userData = 'Gabaritlar saqlangan to‘g‘ri burchakli vizual kontur; bino ichki reja vertexlari BIM emas.';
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
  if (depth > width) {
    const geometry = hipRoofGeometry(depth, width, height);
    geometry.rotateY(Math.PI / 2);
    return geometry;
  }
  const w = width / 2;
  const d = depth / 2;
  const ridge = Math.max(0.16, width - depth) / 2;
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

function addRoofSkylights(batch, module) {
  const endRun = Math.min(module.width, module.depth) / 2;
  const slope = Math.atan2(module.height, endRun);
  const panelWidth = Math.min(2.15, module.width * 0.27);
  const panelDepth = Math.min(1.85, endRun * 0.52);
  const offset = endRun * 0.52;
  const sides = module.width > 12 ? [-1, 1] : [1];
  sides.forEach((side) => {
    const z = module.z + side * (module.depth / 2 - offset);
    const y = RESIDENCE_LEVELS.roof + 0.1 + module.height * 0.52;
    batch.add(
      'dormer',
      module.x,
      y,
      z,
      panelWidth,
      0.11,
      panelDepth,
      [side * slope, 0, 0],
    );
  });
  return sides.length;
}

function addRoof(group, batch, resources, block) {
  const columns = 2;
  const rows = 2;
  const roofBase = RESIDENCE_LEVELS.roof + 0.08;
  const modules = [];
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const width = block.width / columns - 0.18;
      const depth = block.depth / rows - 0.18;
      const height = Math.min(block.roofHeight ?? 2.15, Math.min(width, depth) * 0.2, 2.2);
      const module = {
        index: row * columns + column,
        x: -block.width / 2 + (column + 0.5) * (block.width / columns),
        z: -block.depth / 2 + (row + 0.5) * (block.depth / rows),
        width,
        depth,
        height,
      };
      const roof = new THREE.Mesh(
        hipRoofGeometry(width, depth, height),
        resources.materials.roof,
      );
      roof.name = `building-${block.id}-hip-roof-module-${module.index + 1}`;
      roof.position.set(module.x, roofBase, module.z);
      roof.castShadow = true;
      roof.receiveShadow = true;
      roof.userData = {
        type: 'building-part',
        blockId: block.id,
        selectable: true,
        roofType: 'small-hip-module',
        roofModuleIndex: module.index + 1,
        roofModuleCount: columns * rows,
        width,
        depth,
        height,
      };
      group.add(roof);

      const y = roofBase + 0.015;
      batch.add('roofTrim', module.x, y, module.z - depth / 2, width, 0.12, 0.11);
      batch.add('roofTrim', module.x, y, module.z + depth / 2, width, 0.12, 0.11);
      batch.add('roofTrim', module.x - width / 2, y, module.z, 0.11, 0.12, depth);
      batch.add('roofTrim', module.x + width / 2, y, module.z, 0.11, 0.12, depth);
      const ridgeLength = Math.max(0.16, Math.abs(width - depth) - 0.08);
      batch.add(
        'roof',
        module.x,
        roofBase + height + 0.025,
        module.z,
        width >= depth ? ridgeLength : 0.12,
        0.08,
        depth > width ? ridgeLength : 0.12,
      );
      const skylightCount = addRoofSkylights(batch, module);
      roof.userData.skylightCount = skylightCount;
      modules.push({ ...module, skylightCount });
    }
  }
  return modules;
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
    groupId: block.groupId,
    roadSide: block.roadSide,
    rowIndex: block.rowIndex,
    rowAxis: 'Z',
    oppositeBlockId: block.oppositeBlockId,
    pairId: block.pairId,
    pairIndex: block.pairIndex,
    pairCenterZ: block.pairCenterZ,
    pairColumnDepth: block.pairColumnDepth,
    pairColumnBounds: block.pairColumnBounds,
    connectedTo: block.connectedTo,
    planBounds: block.planBounds,
    brTableFloorCount: block.brTableFloorCount,
    floorCountConfirmed: block.floorCountConfirmed,
    visualFloorCount: block.visualFloorCount,
    documentSource: block.dimensionsSource === 'AR' ? 'block-AR' : 'shared-BR-fallback',
    pdf: block.pdf,
    drawings: block.drawings,
  };

  const points = createFootprint(block.width, block.depth, block.mirrored);
  const plinth = new THREE.Mesh(prismGeometry(points, RESIDENCE_LEVELS.groundFloor), resources.materials.plinth);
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
    const facesRoad = block.roadSide === 'left'
      ? edge.nx > 0.9
      : block.roadSide === 'right' ? edge.nx < -0.9 : edge.nz > 0.9;
    if (facesRoad && (!entranceEdge || edge.length > entranceEdge.length)) entranceEdge = edge;
  });

  eachEdge(points, (edge) => {
    for (const level of FACADE_BANDS) {
      facadeBox(batch, 'frame', edge, edge.length / 2, level, 0.07, edge.length + 0.025, 0.095, 0.14);
    }
    for (const level of [0.3, 0.6, 0.86]) {
      facadeBox(batch, 'stoneJoint', edge, edge.length / 2, level, 0.045, edge.length, 0.026, 0.07);
    }
    for (let along = 1.65; along < edge.length; along += 1.8) {
      facadeBox(batch, 'stoneJoint', edge, along, 0.45, 0.05, 0.026, 0.79, 0.075);
    }
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.47, 0.11, edge.length + 0.08, 0.16, 0.23);
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.64, 0.16, edge.length + 0.14, 0.15, 0.34);
    facadeBox(batch, 'dark', edge, edge.length / 2, 16.78, 0.13, edge.length + 0.12, 0.1, 0.28);

    const columns = Math.max(1, Math.round((edge.length - 0.35) / 2.8));
    const bayWidth = edge.length / columns;
    for (let column = 0; column < columns; column += 1) {
      const along = (column + 0.5) * bayWidth;
      const claddingWidth = Math.min(1.92, bayWidth * 0.68);
      facadeBox(batch, 'dark', edge, along, 8.7, 0.055, claddingWidth, 14.85, 0.11);
      for (const side of [-1, 1]) {
        facadeBox(
          batch,
          'frame',
          edge,
          along + side * (claddingWidth / 2 + 0.11),
          8.7,
          0.145,
          0.18,
          15.15,
          0.18,
        );
      }
      RESIDENCE_LEVELS.floorBases.forEach((floorBase, floorIndex) => {
        const isEntrance = edge === entranceEdge && floorIndex === 0 && Math.abs(along - edge.length / 2) < 1.55;
        if (isEntrance) return;
        const height = floorIndex === 4 ? 1.8 : 2.35;
        const centerY = floorBase + (floorIndex === 4 ? 1.05 : 1.53);
        const facesCourtyard = block.roadSide === 'left'
          ? edge.nx < -0.55
          : block.roadSide === 'right' ? edge.nx > 0.55 : edge.nz > 0.55;
        const hasBalcony = floorIndex > 0 && facesCourtyard && bayWidth > 2.15 && column % 2 === 0;
        addWindow(batch, edge, along, centerY, height, bayWidth, hasBalcony);
      });
    }
    if (edge.length > 1.4) {
      facadeBox(batch, 'frame', edge, 0.06, 8.82, 0.15, 0.32, 15.95, 0.28);
      facadeBox(batch, 'frame', edge, edge.length - 0.06, 8.82, 0.15, 0.32, 15.95, 0.28);
    }
  });

  if (entranceEdge) {
    addEntrance(batch, entranceEdge);
    addBlockLabel(group, resources, block, entranceEdge);
  }
  const roofModules = addRoof(group, batch, resources, block);
  group.userData.roofType = 'repeated-small-hip-modules';
  group.userData.roofModuleCount = roofModules.length;
  group.userData.roofModules = roofModules.map((module) => ({
    index: module.index + 1,
    width: module.width,
    depth: module.depth,
    height: module.height,
    skylightCount: module.skylightCount,
  }));
  group.userData.skylightCount = roofModules.reduce((total, module) => total + module.skylightCount, 0);
  batch.flush(`building-${block.id}`, block.id);
  return group;
}

function buildRowConnections(resources, rowConnections) {
  const group = new THREE.Group();
  group.name = 'parallel-row-infill-connections';
  group.userData = {
    type: 'row-connections',
    connection: 'continuous-zero-gap-row-with-shared-infill-links',
    linkCount: rowConnections.length,
    links: rowConnections,
    platformId: 'residence-continuous-platform',
  };
  const batch = new BoxBatch(group, resources);
  rowConnections.forEach((link) => {
    batch.add(
      'plinth',
      link.x,
      RESIDENCE_LEVELS.groundFloor / 2,
      link.z,
      link.width,
      RESIDENCE_LEVELS.groundFloor,
      link.depth,
    );
    batch.add(
      'walls',
      link.x,
      (RESIDENCE_LEVELS.roof + RESIDENCE_LEVELS.groundFloor) / 2,
      link.z,
      link.width,
      RESIDENCE_LEVELS.roof - RESIDENCE_LEVELS.groundFloor,
      link.depth,
    );
    for (const side of [-1, 1]) {
      const facadeX = link.x + side * link.width / 2;
      for (const level of FACADE_BANDS) {
        batch.add('frame', facadeX + side * 0.07, level, link.z, 0.14, 0.095, link.depth + 0.025);
      }
      batch.add('dark', facadeX + side * 0.055, 8.7, link.z, 0.11, 14.85, Math.min(1.92, link.depth * 0.68));
      RESIDENCE_LEVELS.floorBases.forEach((floorBase, floorIndex) => {
        const height = floorIndex === 4 ? 1.8 : 2.35;
        const centerY = floorBase + (floorIndex === 4 ? 1.05 : 1.53);
        const windowWidth = Math.min(1.28, link.depth * 0.53);
        batch.add('frame', facadeX + side * 0.13, centerY, link.z, 0.18, height + 0.34, windowWidth + 0.3);
        batch.add('glass', facadeX + side * 0.235, centerY, link.z, 0.045, height, windowWidth);
        batch.add('sill', facadeX + side * 0.19, centerY - height / 2 - 0.14, link.z, 0.38, 0.1, windowWidth + 0.4);
      });
    }
    const roofBase = RESIDENCE_LEVELS.roof + 0.08;
    const roofHeight = Math.min(1.4, Math.min(link.width, link.depth) * 0.2, 2.2);
    const roof = new THREE.Mesh(
      hipRoofGeometry(link.width, link.depth, roofHeight),
      resources.materials.roof,
    );
    roof.name = `${link.id}-hip-roof`;
    roof.position.set(link.x, roofBase, link.z);
    roof.castShadow = true;
    roof.receiveShadow = true;
    roof.userData = {
      type: 'row-connection-roof',
      roofType: 'small-hip-module',
      groupId: link.groupId,
      blockIds: link.blockIds,
    };
    group.add(roof);
    batch.add('roofTrim', link.x, roofBase + 0.015, link.z - link.depth / 2, link.width, 0.12, 0.11);
    batch.add('roofTrim', link.x, roofBase + 0.015, link.z + link.depth / 2, link.width, 0.12, 0.11);
    batch.add('roofTrim', link.x - link.width / 2, roofBase + 0.015, link.z, 0.11, 0.12, link.depth);
    batch.add('roofTrim', link.x + link.width / 2, roofBase + 0.015, link.z, 0.11, 0.12, link.depth);
  });
  batch.flush('parallel-row-infill');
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
    const cabinX = x - Math.sin(rotation) * 0.12;
    const cabinZ = z - Math.cos(rotation) * 0.12;
    const frontX = x + Math.sin(rotation) * 2.04;
    const frontZ = z + Math.cos(rotation) * 2.04;
    batch.add('tire', x, 0.34, z, 1.62, 0.25, 3.45, rotation);
    batch.add(carColor, x, 0.62, z, 1.78, 0.55, 4.05, rotation);
    batch.add('glass', cabinX, 1.04, cabinZ, 1.53, 0.55, 2.1, rotation);
    batch.add(carColor, cabinX, 1.35, cabinZ, 1.48, 0.09, 1.82, rotation);
    batch.add('frame', frontX, 0.64, frontZ, 1.25, 0.13, 0.045, rotation);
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

function addTrees(group, resources, site, clusters, crossings) {
  const positions = [];
  for (let z = site.minZ + 10; z <= site.maxZ - 9; z += 11) {
    positions.push([site.minX + 2.1, z], [site.maxX - 2.1, z]);
    const crossingClear = crossings.every((crossing) => Math.abs(z - crossing.z) > 3.4);
    if (crossingClear) positions.push([-7.35, z], [7.35, z]);
  }
  clusters.forEach(({ courtyard }) => {
    positions.push(
      [courtyard.x - 2.25, courtyard.minZ + 10.2],
      [courtyard.x + 2.25, courtyard.minZ + 11.6],
    );
  });

  const random = seededRandom(1701);
  const trunk = new THREE.InstancedMesh(resources.treeTrunk, resources.materials.trunk, positions.length);
  const lowerCrown = new THREE.InstancedMesh(resources.treeCrown, resources.materials.leaves, positions.length);
  const upperCrown = new THREE.InstancedMesh(resources.treeCrown, resources.materials.leavesLight, positions.length);
  positions.forEach(([x, z], index) => {
    const scale = 0.76 + random() * 0.34;
    const angle = random() * Math.PI;
    transform.position.set(x, 1.55 * scale, z);
    transform.rotation.set(0, angle, 0);
    transform.scale.set(0.34 * scale, 3.1 * scale, 0.34 * scale);
    transform.updateMatrix();
    trunk.setMatrixAt(index, transform.matrix);
    transform.position.set(x, 3.9 * scale, z);
    transform.scale.set(1.55 * scale, 2.15 * scale, 1.48 * scale);
    transform.updateMatrix();
    lowerCrown.setMatrixAt(index, transform.matrix);
    transform.position.set(x + 0.28 * scale, 5.35 * scale, z - 0.15 * scale);
    transform.scale.set(1.18 * scale, 1.55 * scale, 1.14 * scale);
    transform.updateMatrix();
    upperCrown.setMatrixAt(index, transform.matrix);
  });
  for (const [name, mesh] of [['trunks', trunk], ['lower-crowns', lowerCrown], ['upper-crowns', upperCrown]]) {
    mesh.name = `site-trees-${name}`;
    mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { type: 'site-part', role: 'landscape-tree' };
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
}

function addShrubs(group, resources, clusters) {
  const positions = [];
  clusters.forEach(({ courtyard }) => {
    const spineWidth = Math.min(7.2, courtyard.width * 0.44);
    for (const side of [-1, 1]) {
      for (let z = courtyard.minZ + 8.6; z <= courtyard.maxZ - 6.4; z += 1.65) {
        positions.push([courtyard.x + side * (spineWidth / 2 - 0.42), z]);
      }
    }
  });
  const shrubs = new THREE.InstancedMesh(resources.treeCrown, resources.materials.leaves, positions.length);
  const random = seededRandom(811);
  positions.forEach(([x, z], index) => {
    const scale = 0.44 + random() * 0.16;
    transform.position.set(x, scale * 0.72 + 0.18, z);
    transform.rotation.set(0, random() * Math.PI, 0);
    transform.scale.set(scale, scale * 0.78, scale);
    transform.updateMatrix();
    shrubs.setMatrixAt(index, transform.matrix);
  });
  shrubs.name = 'site-pedestrian-spine-shrubs';
  shrubs.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  shrubs.instanceMatrix.needsUpdate = true;
  shrubs.castShadow = true;
  shrubs.receiveShadow = true;
  shrubs.userData = { type: 'site-part', role: 'landscape-shrub' };
  shrubs.computeBoundingBox();
  shrubs.computeBoundingSphere();
  group.add(shrubs);
}

function buildSharedPerimeter(resources, site) {
  const group = new THREE.Group();
  group.name = 'continuous-platform-shared-perimeter';
  group.userData = {
    type: 'shared-perimeter',
    platformId: 'residence-continuous-platform',
    platformCount: 1,
    sharedPerimeter: true,
  };
  const batch = new BoxBatch(group, resources);
  const minX = site.minX + 0.45;
  const maxX = site.maxX - 0.45;
  const minZ = site.minZ + 0.45;
  const maxZ = site.maxZ - 0.45;
  const centerZ = (minZ + maxZ) / 2;
  const depth = maxZ - minZ;
  for (const x of [minX, maxX]) {
    batch.add('concrete', x, 0.13, centerZ, 0.22, 0.25, depth);
  }
  for (const z of [minZ, maxZ]) {
    for (const [start, end] of [[minX, -5.55], [5.55, maxX]]) {
      batch.add('concrete', (start + end) / 2, 0.13, z, end - start, 0.25, 0.22);
    }
    for (const x of [-5.65, 5.65]) batch.add('dark', x, 0.6, z, 0.34, 1.2, 0.34);
  }
  batch.flush('continuous-platform-perimeter');
  return group;
}

function buildCentralRoad(resources, layout) {
  const { centralRoad, site } = layout;
  const group = new THREE.Group();
  group.name = 'central-access-road';
  group.userData = {
    type: 'road',
    role: 'central-road-between-parallel-rows',
    units: 'meters',
    axis: 'Z',
    leftRowId: centralRoad.leftRowId,
    rightRowId: centralRoad.rightRowId,
    width: centralRoad.width,
    clearWidth: centralRoad.width,
    carriagewayBounds: centralRoad,
    surface: 'continuous-platform-asphalt',
    surfaceElevation: 0.06,
    separateSurface: false,
    flushWithPlatform: true,
    platformId: 'residence-continuous-platform',
    dashedLaneMarkings: true,
    kerb: false,
    entrances: centralRoad.entrances,
  };
  const batch = new BoxBatch(group, resources);
  const markingMinZ = site.minZ + 1;
  const markingMaxZ = site.maxZ - 1;
  const markingLength = markingMaxZ - markingMinZ;
  const markingCenterZ = (markingMinZ + markingMaxZ) / 2;
  for (let z = markingMinZ + 2; z <= markingMaxZ - 2; z += 6) {
    batch.add('roadLine', 0, 0.085, z, 0.12, 0.025, 2.8);
  }
  for (const side of [-1, 1]) {
    batch.add('roadLine', side * 4.55, 0.085, markingCenterZ, 0.08, 0.025, markingLength);
  }
  batch.flush('central-road-markings');
  return group;
}

function addPlatformConnections(batch, layout) {
  const { blocks, centralRoad, site } = layout;
  const minBuildingZ = Math.min(...blocks.map((block) => block.planBounds.minZ));
  const maxBuildingZ = Math.max(...blocks.map((block) => block.planBounds.maxZ));
  const rearCrossingZ = minBuildingZ - 2.1;
  const middleCrossingZ = 4;
  const frontCrossingZ = maxBuildingZ + 1.55;
  const crossingDepth = 3.5;
  const sharedWalkways = [];
  const crossings = [];
  const addWalkway = (role, x, z, width, depth) => {
    batch.add('paving', x, 0.075, z, width, 0.09, depth);
    sharedWalkways.push({
      role,
      platformId: 'residence-continuous-platform',
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - depth / 2,
      maxZ: z + depth / 2,
      surfaceElevation: 0.12,
    });
  };
  const addCrossing = (role, z) => {
    for (let offset = -1.4; offset <= 1.41; offset += 0.7) {
      batch.add('roadLine', 0, 0.085, z + offset, centralRoad.width + 1.1, 0.025, 0.38);
    }
    crossings.push({
      role,
      platformId: 'residence-continuous-platform',
      crossesRoad: true,
      minX: centralRoad.minX - 0.55,
      maxX: centralRoad.maxX + 0.55,
      minZ: z - crossingDepth / 2,
      maxZ: z + crossingDepth / 2,
      z,
    });
  };

  for (const side of [-1, 1]) {
    addWalkway(
      'tree-lined-shared-roadside-walkway',
      side * 7.25,
      (site.minZ + site.maxZ) / 2,
      1.5,
      site.maxZ - site.minZ - 2,
    );
    addWalkway('middle-crossing-connector', side * 6.7, middleCrossingZ, 2.5, 3.2);
  }
  addWalkway(
    'rear-cross-site-shared-walkway',
    (site.minX + site.maxX) / 2,
    rearCrossingZ,
    site.maxX - site.minX - 4,
    2.8,
  );
  addWalkway(
    'front-cross-site-shared-walkway',
    (site.minX + site.maxX) / 2,
    frontCrossingZ,
    site.maxX - site.minX - 4,
    2.4,
  );
  addCrossing('rear-zebra-pedestrian-crossing', rearCrossingZ);
  addCrossing('middle-zebra-pedestrian-crossing', middleCrossingZ);
  addCrossing('front-zebra-pedestrian-crossing', frontCrossingZ);
  return { crossings, sharedWalkways };
}

function addParkingLot(batch, carPositions, x, z, colorOffset, columns = 8) {
  const spacing = 2.7;
  const left = x - columns * spacing / 2;
  for (let column = 0; column <= columns; column += 1) {
    batch.add('roadLine', left + column * spacing, 0.085, z, 0.065, 0.025, 5.5);
  }
  for (const side of [-1, 1]) {
    batch.add('roadLine', x, 0.085, z + side * 2.75, columns * spacing, 0.025, 0.065);
  }
  for (let column = 0; column < columns; column += 1) {
    if ((column + colorOffset) % 3 === 1) continue;
    carPositions.push({
      x: left + (column + 0.5) * spacing,
      z,
      rotation: Math.PI,
      color: CAR_COLORS[(column + colorOffset) % CAR_COLORS.length],
    });
  }
  return columns;
}

function addCourtyardParkingRow(batch, carPositions, courtyard, side, colorOffset) {
  const spineWidth = Math.min(7.2, courtyard.width * 0.44);
  const bayWidth = Math.min(5.5, (courtyard.width - spineWidth) / 2);
  const x = courtyard.x + side * (spineWidth / 2 + bayWidth / 2);
  const slots = Math.max(4, Math.floor((courtyard.depth - 1.4) / 2.65));
  const spacing = (courtyard.depth - 1.4) / slots;
  const startZ = courtyard.minZ + 0.7;
  for (let slot = 0; slot <= slots; slot += 1) {
    batch.add('roadLine', x, 0.085, startZ + slot * spacing, bayWidth - 0.2, 0.025, 0.065);
  }
  batch.add('roadLine', x + side * (bayWidth / 2 - 0.1), 0.085, courtyard.z, 0.065, 0.025, courtyard.depth - 1.4);
  for (let slot = 0; slot < slots; slot += 1) {
    if ((slot + colorOffset + (side > 0 ? 1 : 0)) % 3 === 1) continue;
    carPositions.push({
      x,
      z: startZ + (slot + 0.5) * spacing,
      rotation: side * Math.PI / 2,
      color: CAR_COLORS[(slot + colorOffset) % CAR_COLORS.length],
    });
  }
  return slots;
}

function addCourtyards(batch, group, resources, clusters, carPositions) {
  const gazeboPositions = [];
  const landscapeSpines = [];
  let parkingSpaces = 0;
  clusters.forEach(({ courtyard }, index) => {
    const { x, z, width, depth, minZ, maxZ } = courtyard;
    const spineWidth = Math.min(7.2, width * 0.44);
    batch.add('lawn', x, 0.12, z, spineWidth, 0.18, depth);
    for (const side of [-1, 1]) {
      batch.add('paving', x + side * spineWidth / 2, 0.17, z, 0.72, 0.16, depth + 0.4);
      parkingSpaces += addCourtyardParkingRow(batch, carPositions, courtyard, side, index * 2);
    }
    for (const side of [-1, 1]) {
      batch.add('paving', x, 0.17, z + side * depth / 2, spineWidth + 0.8, 0.16, 0.72);
    }
    batch.add('paving', x, 0.18, z, 1.15, 0.16, depth);
    batch.add('paving', x, 0.18, minZ + 10.4, spineWidth, 0.16, 1.05);
    addPlayground(batch, x, minZ + 4.5, index);
    const gazeboZ = maxZ - 3.3;
    addGazebo(batch, x, gazeboZ);
    gazeboPositions.push([x, gazeboZ]);
    for (const side of [-1, 1]) {
      batch.add('wood', x + side * 2.55, 0.58, minZ + 10.4, 0.48, 0.16, 2.1);
      batch.add('dark', x + side * 2.55, 0.35, minZ + 9.65, 0.32, 0.55, 0.12);
      batch.add('dark', x + side * 2.55, 0.35, minZ + 11.15, 0.32, 0.55, 0.12);
    }
    landscapeSpines.push({ x, z, width: spineWidth, depth, role: 'central-landscaped-pedestrian-spine' });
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
  gazeboRoofs.userData = { type: 'site-part', role: 'gazebo-roof' };
  gazeboRoofs.computeBoundingBox();
  gazeboRoofs.computeBoundingSphere();
  group.add(gazeboRoofs);
  return { parkingSpaces, gazeboCount: gazeboPositions.length, landscapeSpines };
}

export function buildSite(resources, layout) {
  const { site, clusters, centralRoad, blocks, pairColumns, rowConnections } = layout;
  const group = new THREE.Group();
  group.name = 'residence-site';
  group.userData = {
    type: 'site',
    units: 'meters',
    layoutAccuracy: 'Rasm 3 tom/fasad uslubidagi ikki parallel qatorli vizual interpretatsiya; AR joylashuv chizmasi emas.',
    connectedClusterIds: clusters.map((cluster) => cluster.id),
    connectedRowIds: clusters.map((cluster) => cluster.id),
    oppositePairs: pairColumns,
    rowConnections,
    centralRoad,
    platformId: 'residence-continuous-platform',
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    surfaceColor: '#171b1e',
    baseColor: '#f7f8f6',
    contextSlabs: 0,
    clusterSlabs: 0,
    playgrounds: clusters.length,
  };
  const batch = new BoxBatch(group, resources);
  const centerX = (site.minX + site.maxX) / 2;
  const centerZ = (site.minZ + site.maxZ) / 2;
  const siteWidth = site.maxX - site.minX;
  const siteDepth = site.maxZ - site.minZ;
  const foundation = new THREE.Mesh(resources.box, resources.materials.siteBase);
  foundation.name = 'continuous-platform-foundation';
  foundation.position.set(centerX, -0.18, centerZ);
  foundation.scale.set(siteWidth, 0.3, siteDepth);
  foundation.receiveShadow = true;
  foundation.userData = {
    type: 'platform',
    platformId: 'residence-continuous-platform',
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
  };
  const surface = new THREE.Mesh(resources.box, resources.materials.asphalt);
  surface.name = 'continuous-platform-asphalt';
  surface.position.set(centerX, 0, centerZ);
  surface.scale.set(siteWidth - 0.8, 0.12, siteDepth - 0.8);
  surface.receiveShadow = true;
  surface.userData = {
    type: 'platform-surface',
    platformId: 'residence-continuous-platform',
    surfaceElevation: 0.06,
    continuous: true,
  };
  group.add(foundation, surface, buildRowConnections(resources, rowConnections));
  group.userData.platform = {
    id: 'residence-continuous-platform',
    foundation: foundation.name,
    surface: surface.name,
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    bounds: { minX: site.minX, maxX: site.maxX, minZ: site.minZ, maxZ: site.maxZ },
    surfaceElevation: 0.06,
  };

  blocks.forEach(({ planBounds }) => {
    const x = (planBounds.minX + planBounds.maxX) / 2;
    const z = (planBounds.minZ + planBounds.maxZ) / 2;
    const width = planBounds.maxX - planBounds.minX;
    const depth = planBounds.maxZ - planBounds.minZ;
    for (const side of [-1, 1]) {
      batch.add('paving', x + side * (width / 2 + 0.55), 0.075, z, 1.1, 0.09, depth + 2.2);
      batch.add('paving', x, 0.075, z + side * (depth / 2 + 0.55), width + 2.2, 0.09, 1.1);
    }
  });

  for (const z of [site.minZ + 9.2, site.maxZ - 9.2]) {
    for (let x = site.minX + 11; x <= site.maxX - 11; x += 7) {
      if (Math.abs(x) > 7) batch.add('roadLine', x, 0.085, z, 2.5, 0.025, 0.09);
    }
  }
  for (const x of [site.minX + 5, site.maxX - 5]) {
    for (let z = site.minZ + 12; z <= site.maxZ - 12; z += 7) {
      batch.add('roadLine', x, 0.085, z, 0.09, 0.025, 2.5);
    }
  }

  group.add(buildCentralRoad(resources, layout));
  const platformConnections = addPlatformConnections(batch, layout);
  const carPositions = [];
  const courtyardDetails = addCourtyards(batch, group, resources, clusters, carPositions);
  let parkingSpaces = courtyardDetails.parkingSpaces;
  clusters.forEach((cluster, index) => {
    const parkingX = (cluster.bounds.minX + cluster.bounds.maxX) / 2;
    parkingSpaces += addParkingLot(batch, carPositions, parkingX, site.minZ + 4.7, index * 2);
    parkingSpaces += addParkingLot(batch, carPositions, parkingX, site.maxZ - 4.7, index * 2 + 1);
  });
  addCars(batch, group, resources, carPositions);
  group.add(buildSharedPerimeter(resources, site));
  batch.flush('site');
  addTrees(group, resources, site, clusters, platformConnections.crossings);
  addShrubs(group, resources, clusters);
  group.userData.gazebos = courtyardDetails.gazeboCount;
  group.userData.parkingSpaces = parkingSpaces;
  group.userData.parkedCars = carPositions.length;
  group.userData.landscapeSpines = courtyardDetails.landscapeSpines;
  group.userData.pedestrianCrossings = platformConnections.crossings;
  group.userData.sharedWalkways = platformConnections.sharedWalkways;
  return group;
}
