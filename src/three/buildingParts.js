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
const UP = new THREE.Vector3(0, 1, 0);

const SURFACE_PALETTES = {
  travertine: [220, 216, 205],
  cladding: [112, 119, 124],
  plinth: [49, 55, 58],
  roof: [87, 96, 106],
  asphalt: [43, 48, 54],
  paving: [185, 183, 173],
  lawn: [75, 103, 57],
};

function createSurfaceTextures(kind, size, seed) {
  const canvas = globalThis.document?.createElement?.('canvas');
  if (!canvas) return { map: null, bumpMap: null };
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return { map: null, bumpMap: null };
  const random = seededRandom(seed);
  const base = SURFACE_PALETTES[kind];
  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const index = (y * size + x) * 4;
      const broad = Math.sin(x * 0.027 + Math.sin(y * 0.019) * 2.4) * 2.1
        + Math.sin(y * 0.061 + x * 0.006) * 1.5;
      const grain = (random() - 0.5) * (kind === 'asphalt' ? 19 : 11);
      const sediment = kind === 'travertine'
        ? Math.sin(y * 0.19 + Math.sin(x * 0.015) * 2.8) * 3.4
        : 0;
      for (let channel = 0; channel < 3; channel += 1) {
        image.data[index + channel] = THREE.MathUtils.clamp(
          base[channel] + broad + grain + sediment,
          0,
          255,
        );
      }
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  if (kind === 'travertine' || kind === 'cladding') {
    for (let line = 0; line < size / 5; line += 1) {
      const y = random() * size;
      context.strokeStyle = kind === 'travertine'
        ? `rgba(103, 96, 82, ${0.025 + random() * 0.06})`
        : `rgba(225, 230, 232, ${0.018 + random() * 0.035})`;
      context.lineWidth = 0.35 + random() * 1.25;
      context.beginPath();
      context.moveTo(0, y);
      for (let x = 0; x <= size; x += 24) {
        context.lineTo(x, y + Math.sin(x * 0.024 + line) * (1.2 + random() * 2.2));
      }
      context.stroke();
    }
    for (let pore = 0; pore < size * 1.7; pore += 1) {
      context.fillStyle = `rgba(54, 52, 47, ${0.035 + random() * 0.1})`;
      context.fillRect(random() * size, random() * size, 0.5 + random() * 2.4, 0.35 + random() * 0.8);
    }
  }

  if (kind === 'plinth' || kind === 'paving') {
    const rowHeight = kind === 'plinth' ? size / 4 : size / 8;
    const cellWidth = kind === 'plinth' ? size / 3 : size / 4;
    context.lineWidth = kind === 'plinth' ? 4 : 2;
    for (let row = 0; row <= size / rowHeight; row += 1) {
      const y = row * rowHeight;
      context.strokeStyle = kind === 'plinth' ? 'rgba(15,20,22,0.65)' : 'rgba(82,84,80,0.52)';
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y);
      context.stroke();
      const offset = row % 2 ? cellWidth / 2 : 0;
      for (let x = offset; x < size; x += cellWidth) {
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + rowHeight);
        context.stroke();
      }
    }
    context.strokeStyle = 'rgba(255,255,255,0.13)';
    context.lineWidth = 1;
    for (let row = 0; row < size / rowHeight; row += 1) {
      context.beginPath();
      context.moveTo(0, row * rowHeight + 3);
      context.lineTo(size, row * rowHeight + 3);
      context.stroke();
    }
  }

  if (kind === 'roof') {
    const tileWidth = size / 16;
    const tileHeight = size / 12;
    for (let row = 0; row < 12; row += 1) {
      const y = row * tileHeight;
      context.strokeStyle = 'rgba(19,25,31,0.5)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(size, y);
      context.stroke();
      context.strokeStyle = 'rgba(215,222,227,0.19)';
      context.lineWidth = 1;
      for (let column = 0; column <= 16; column += 1) {
        const x = column * tileWidth + (row % 2) * tileWidth / 2;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x, y + tileHeight);
        context.stroke();
      }
    }
  }

  if (kind === 'asphalt') {
    for (let aggregate = 0; aggregate < size * 7; aggregate += 1) {
      const light = random() > 0.54;
      context.fillStyle = light ? 'rgba(190,198,201,0.12)' : 'rgba(3,7,10,0.2)';
      const radius = 0.25 + random() * 1.1;
      context.fillRect(random() * size, random() * size, radius, radius);
    }
  }

  if (kind === 'lawn') {
    context.lineWidth = 0.65;
    for (let blade = 0; blade < size * 6; blade += 1) {
      const x = random() * size;
      const y = random() * size;
      context.strokeStyle = random() > 0.5 ? 'rgba(182,193,116,0.18)' : 'rgba(20,52,24,0.24)';
      context.beginPath();
      context.moveTo(x, y + 2);
      context.lineTo(x + (random() - 0.5) * 2, y - 2 - random() * 3);
      context.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  const bumpMap = map.clone();
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.needsUpdate = true;
  return { map, bumpMap };
}

function applySurfaceMapping(material, surface, scale) {
  if (!surface.map) return material;
  material.map = surface.map;
  material.bumpMap = surface.bumpMap;
  material.userData.surfaceScale = scale;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceScale = { value: scale };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
varying vec3 vSurfaceWorldPosition;
varying vec3 vSurfaceWorldNormal;`)
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
vSurfaceWorldNormal = inverseTransformDirection(transformedNormal, viewMatrix);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 surfacePosition = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
surfacePosition = instanceMatrix * surfacePosition;
#endif
vSurfaceWorldPosition = (modelMatrix * surfacePosition).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vSurfaceWorldPosition;
varying vec3 vSurfaceWorldNormal;
uniform float surfaceScale;
vec4 sampleSurfaceTexture(sampler2D surfaceTexture, vec3 worldPosition) {
vec3 weights = pow(abs(normalize(vSurfaceWorldNormal)), vec3(6.0));
weights /= max(weights.x + weights.y + weights.z, 0.0001);
return texture2D(surfaceTexture, worldPosition.zy * surfaceScale) * weights.x
+ texture2D(surfaceTexture, worldPosition.xz * surfaceScale) * weights.y
+ texture2D(surfaceTexture, worldPosition.xy * surfaceScale) * weights.z;
}`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
vec4 sampledDiffuseColor = sampleSurfaceTexture(map, vSurfaceWorldPosition);
diffuseColor *= sampledDiffuseColor;
#endif`)
      .replace('#include <bumpmap_pars_fragment>', `#ifdef USE_BUMPMAP
uniform sampler2D bumpMap;
uniform float bumpScale;
vec2 dHdxy_fwd() {
vec3 surfaceDx = dFdx(vSurfaceWorldPosition);
vec3 surfaceDy = dFdy(vSurfaceWorldPosition);
float height = bumpScale * sampleSurfaceTexture(bumpMap, vSurfaceWorldPosition).x;
float heightX = bumpScale * sampleSurfaceTexture(bumpMap, vSurfaceWorldPosition + surfaceDx).x;
float heightY = bumpScale * sampleSurfaceTexture(bumpMap, vSurfaceWorldPosition + surfaceDy).x;
return vec2(heightX - height, heightY - height);
}
vec3 perturbNormalArb(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection) {
vec3 sigmaX = normalize(dFdx(surf_pos.xyz));
vec3 sigmaY = normalize(dFdy(surf_pos.xyz));
vec3 r1 = cross(sigmaY, surf_norm);
vec3 r2 = cross(surf_norm, sigmaX);
float determinant = dot(sigmaX, r1) * faceDirection;
vec3 gradient = sign(determinant) * (dHdxy.x * r1 + dHdxy.y * r2);
return normalize(abs(determinant) * surf_norm - gradient);
}
#endif`);
  };
  material.customProgramCacheKey = () => 'tovoqsoy-world-surface-v1';
  return material;
}

export function createModelResources() {
  const surfaces = {
    walls: createSurfaceTextures('travertine', 1024, 101),
    cladding: createSurfaceTextures('cladding', 512, 203),
    plinth: createSurfaceTextures('plinth', 512, 307),
    roof: createSurfaceTextures('roof', 1024, 409),
    asphalt: createSurfaceTextures('asphalt', 1024, 503),
    paving: createSurfaceTextures('paving', 1024, 607),
    lawn: createSurfaceTextures('lawn', 512, 709),
  };
  const standard = (options, surface, scale) => applySurfaceMapping(
    new THREE.MeshStandardMaterial(options),
    surface || {},
    scale || 1,
  );
  const physical = (options) => new THREE.MeshPhysicalMaterial(options);
  const materials = {
    walls: standard({ color: '#ffffff', roughness: 0.76, bumpScale: 0.055 }, surfaces.walls, 0.2),
    frame: standard({ color: '#f3f1e9', roughness: 0.52, metalness: 0.04 }),
    cladding: standard({ color: '#ffffff', roughness: 0.8, bumpScale: 0.045 }, surfaces.cladding, 0.24),
    dark: standard({ color: '#283139', roughness: 0.66, metalness: 0.16 }),
    plinth: standard({ color: '#ffffff', roughness: 0.9, bumpScale: 0.11 }, surfaces.plinth, 0.24),
    stoneJoint: standard({ color: '#444b4f', roughness: 0.94 }),
    sill: standard({ color: '#eeeae0', roughness: 0.57 }),
    roofTrim: standard({ color: '#d8d9d5', roughness: 0.52, metalness: 0.14 }),
    roofSeam: standard({ color: '#76818b', roughness: 0.45, metalness: 0.4 }),
    glass: physical({
      color: '#607f93', roughness: 0.13, metalness: 0.16, clearcoat: 1,
      clearcoatRoughness: 0.08, ior: 1.48, reflectivity: 0.72,
      specularIntensity: 1, specularColor: '#d8edff', envMapIntensity: 0.85,
    }),
    skylight: physical({
      color: '#1c3446', roughness: 0.1, metalness: 0.22, clearcoat: 1,
      clearcoatRoughness: 0.06, ior: 1.5, reflectivity: 0.78,
    }),
    roof: standard({ color: '#ffffff', roughness: 0.67, metalness: 0.16, bumpScale: 0.085 }, surfaces.roof, 0.22),
    dormer: standard({ color: '#202a33', roughness: 0.5, metalness: 0.22 }),
    railing: standard({ color: '#293137', roughness: 0.3, metalness: 0.74 }),
    metal: standard({ color: '#9aa3a8', roughness: 0.28, metalness: 0.82 }),
    brass: standard({ color: '#b9a476', roughness: 0.32, metalness: 0.72 }),
    warmLight: standard({ color: '#ffe2ae', emissive: '#ffc878', emissiveIntensity: 1.5, roughness: 0.35 }),
    tailLight: standard({ color: '#a62f2a', emissive: '#6f0906', emissiveIntensity: 0.55, roughness: 0.28 }),
    concrete: standard({ color: '#b6b7b2', roughness: 0.9 }),
    paving: standard({ color: '#ffffff', roughness: 0.86, bumpScale: 0.09 }, surfaces.paving, 0.25),
    siteBase: standard({ color: '#f3f4f1', roughness: 1 }),
    asphalt: standard({ color: '#ffffff', roughness: 0.96, bumpScale: 0.055 }, surfaces.asphalt, 0.13),
    roadLine: standard({ color: '#e6e6df', roughness: 0.86 }),
    grass: standard({ color: '#405f35', roughness: 1 }),
    lawn: standard({ color: '#ffffff', roughness: 0.96, bumpScale: 0.07 }, surfaces.lawn, 0.32),
    soil: standard({ color: '#332c25', roughness: 1 }),
    wood: standard({ color: '#765338', roughness: 0.76 }),
    trunk: standard({ color: '#62503b', roughness: 1 }),
    leaves: standard({ color: '#355b37', roughness: 0.92 }),
    leavesLight: standard({ color: '#66824a', roughness: 0.9 }),
    flowers: standard({ color: '#d5cfb2', roughness: 0.9 }),
    rubberRed: standard({ color: '#a94e43', roughness: 0.9 }),
    rubberBlue: standard({ color: '#398399', roughness: 0.88 }),
    playYellow: standard({ color: '#d5a73d', roughness: 0.62, metalness: 0.08 }),
    tire: standard({ color: '#15191b', roughness: 0.9 }),
    carRed: physical({ color: '#943f3b', roughness: 0.25, metalness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.13 }),
    carPearl: physical({ color: '#e4e2d9', roughness: 0.23, metalness: 0.3, clearcoat: 0.95, clearcoatRoughness: 0.12 }),
    carSilver: physical({ color: '#929a9d', roughness: 0.22, metalness: 0.58, clearcoat: 0.85, clearcoatRoughness: 0.12 }),
    carGreen: physical({ color: '#526e57', roughness: 0.26, metalness: 0.35, clearcoat: 0.9, clearcoatRoughness: 0.14 }),
    carBlue: physical({ color: '#405c70', roughness: 0.24, metalness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
  };

  return {
    materials,
    box: new THREE.BoxGeometry(1, 1, 1),
    label: new THREE.PlaneGeometry(3.8, 1.15),
    treeTrunk: new THREE.CylinderGeometry(0.5, 0.68, 1, 8),
    treeBranch: new THREE.CylinderGeometry(0.34, 0.5, 1, 7),
    treeCrown: new THREE.IcosahedronGeometry(1, 2),
    shrubCrown: new THREE.IcosahedronGeometry(1, 1),
    planter: new THREE.CylinderGeometry(1, 0.86, 1, 16),
    planterFill: new THREE.CylinderGeometry(1, 1, 1, 16),
    gazeboRoof: new THREE.ConeGeometry(1, 1, 4),
    carWheel: new THREE.CylinderGeometry(0.34, 0.34, 0.22, 16).rotateZ(Math.PI / 2),
    carRim: new THREE.CylinderGeometry(0.19, 0.19, 0.225, 12).rotateZ(Math.PI / 2),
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

  addBetween(material, start, end, width, depth = width) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const length = direction.length();
    if (length <= 0.0001 || width <= 0 || depth <= 0) return;
    if (!this.items.has(material)) this.items.set(material, []);
    transform.position.copy(start).add(end).multiplyScalar(0.5);
    transform.quaternion.setFromUnitVectors(UP, direction.multiplyScalar(1 / length));
    transform.scale.set(width, length, depth);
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

function facadeBeam(batch, material, edge, start, end, width, depth = width) {
  batch.addBetween(
    material,
    edgePoint(edge, start[0], start[1], start[2]),
    edgePoint(edge, end[0], end[1], end[2]),
    width,
    depth,
  );
}

function addBalcony(batch, edge, along, floorY, bayWidth) {
  const width = Math.min(2.85, bayWidth * 0.9);
  const projection = 1.02;
  facadeBox(batch, 'sill', edge, along, floorY + 0.1, projection / 2, width, 0.16, projection + 0.14);
  facadeBox(batch, 'railing', edge, along, floorY + 1.12, projection, width, 0.045, 0.045);
  facadeBox(batch, 'railing', edge, along, floorY + 0.3, projection, width, 0.032, 0.032);
  for (let bar = 0; bar < 10; bar += 1) {
    const offset = along - width / 2 + (bar / 9) * width;
    facadeBox(batch, 'railing', edge, offset, floorY + 0.7, projection, 0.024, 0.84, 0.024);
  }
  for (const side of [-1, 1]) {
    const x = along + side * width / 2;
    facadeBeam(batch, 'railing', edge, [x, 0.08, floorY + 1.12], [x, projection, floorY + 1.12], 0.042);
    facadeBox(batch, 'railing', edge, x, floorY + 0.7, projection, 0.032, 0.84, 0.032);
  }
}

function addWindow(batch, edge, along, centerY, height, bayWidth, balcony) {
  const width = Math.min(1.42, bayWidth * 0.55);
  facadeBox(batch, 'frame', edge, along, centerY, 0.13, width + 0.34, height + 0.3, 0.17);
  facadeBox(batch, 'dark', edge, along, centerY, 0.225, width + 0.1, height + 0.09, 0.07);
  facadeBox(batch, 'glass', edge, along, centerY, 0.278, width, height, 0.038);
  facadeBox(batch, 'frame', edge, along, centerY, 0.315, 0.042, height, 0.035);
  facadeBox(batch, 'dark', edge, along, centerY + height * 0.18, 0.313, width, 0.032, 0.032);
  facadeBox(batch, 'sill', edge, along, centerY - height / 2 - 0.12, 0.19, width + 0.42, 0.085, 0.34);
  facadeBox(batch, 'cladding', edge, along, centerY - height / 2 - 0.38, 0.09, width + 0.22, 0.35, 0.1);
  if (balcony) addBalcony(batch, edge, along, centerY - height / 2 - 0.3, bayWidth);
}

function addStorefront(batch, edge, along, bayWidth) {
  const width = Math.min(2.18, bayWidth * 0.8);
  const centerY = 2.37;
  const height = 2.72;
  facadeBox(batch, 'dark', edge, along, centerY, 0.13, width + 0.24, height + 0.2, 0.2);
  facadeBox(batch, 'glass', edge, along, centerY, 0.255, width, height, 0.055);
  for (const offset of [-width / 6, width / 6]) {
    facadeBox(batch, 'frame', edge, along + offset, centerY, 0.3, 0.052, height, 0.045);
  }
  facadeBox(batch, 'frame', edge, along, 3.78, 0.3, width + 0.12, 0.08, 0.08);
  facadeBox(batch, 'dark', edge, along, 1.0, 0.29, width, 0.14, 0.065);
  for (const side of [-1, 1]) {
    facadeBox(batch, 'metal', edge, along + side * 0.08, 2.05, 0.35, 0.025, 0.48, 0.04);
  }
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

function addRoofSkylights(batch, module, roofBase) {
  const endRun = Math.min(module.width, module.depth) / 2;
  const slope = Math.atan2(module.height, endRun);
  const panelWidth = Math.min(2.15, module.width * 0.27);
  const panelDepth = Math.min(1.85, endRun * 0.52);
  const offset = endRun * 0.52;
  const sides = module.width > 9 ? [-1, 1] : [1];
  sides.forEach((side) => {
    const z = module.z + side * (module.depth / 2 - offset);
    const y = roofBase + 0.1 + module.height * 0.52;
    const rotation = [side * slope, 0, 0];
    batch.add('roofSeam', module.x, y, z, panelWidth + 0.18, 0.12, panelDepth + 0.18, rotation);
    batch.add('skylight', module.x, y + 0.065, z, panelWidth, 0.065, panelDepth, rotation);
    batch.add('dark', module.x, y + 0.105, z, 0.045, 0.035, panelDepth, rotation);
  });
  return sides.length;
}

function addRoofSeams(batch, module, roofBase) {
  const w = module.width / 2;
  const d = module.depth / 2;
  const alongX = module.width >= module.depth;
  const ridge = Math.abs(module.width - module.depth) / 2;
  const y0 = roofBase + 0.025;
  const y1 = roofBase + module.height + 0.035;
  const xSteps = Math.max(5, Math.round(module.width / 0.92));
  for (let step = 1; step < xSteps; step += 1) {
    const x = -w + step * module.width / xSteps;
    for (const side of [-1, 1]) {
      const topX = alongX ? THREE.MathUtils.clamp(x, -ridge, ridge) : 0;
      const topZ = alongX ? 0 : side * ridge;
      batch.addBetween(
        'roofSeam',
        new THREE.Vector3(module.x + x, y0, module.z + side * d),
        new THREE.Vector3(module.x + topX, y1, module.z + topZ),
        0.022,
        0.028,
      );
    }
  }
  const zSteps = Math.max(5, Math.round(module.depth / 0.92));
  for (let step = 1; step < zSteps; step += 1) {
    const z = -d + step * module.depth / zSteps;
    for (const side of [-1, 1]) {
      const topX = alongX ? side * ridge : 0;
      const topZ = alongX ? 0 : THREE.MathUtils.clamp(z, -ridge, ridge);
      batch.addBetween(
        'roofSeam',
        new THREE.Vector3(module.x + side * w, y0, module.z + z),
        new THREE.Vector3(module.x + topX, y1, module.z + topZ),
        0.022,
        0.028,
      );
    }
  }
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

      batch.add('roofTrim', module.x, roofBase - 0.035, module.z, width + 0.16, 0.12, depth + 0.16);
      const y = roofBase + 0.015;
      batch.add('roofTrim', module.x, y, module.z - depth / 2, width, 0.12, 0.11);
      batch.add('roofTrim', module.x, y, module.z + depth / 2, width, 0.12, 0.11);
      batch.add('roofTrim', module.x - width / 2, y, module.z, 0.11, 0.12, depth);
      batch.add('roofTrim', module.x + width / 2, y, module.z, 0.11, 0.12, depth);
      for (const side of [-1, 1]) {
        batch.add('dormer', module.x, roofBase - 0.065, module.z + side * (depth / 2 + 0.06), width + 0.08, 0.075, 0.07);
        batch.add('dormer', module.x + side * (width / 2 + 0.06), roofBase - 0.065, module.z, 0.07, 0.075, depth + 0.08);
      }
      const ridgeLength = Math.max(0.16, Math.abs(width - depth) - 0.08);
      batch.add(
        'roofSeam',
        module.x,
        roofBase + height + 0.035,
        module.z,
        width >= depth ? ridgeLength : 0.12,
        0.075,
        depth > width ? ridgeLength : 0.12,
      );
      addRoofSeams(batch, module, roofBase);
      const skylightCount = addRoofSkylights(batch, module, roofBase);
      roof.userData.skylightCount = skylightCount;
      modules.push({ ...module, skylightCount });
    }
  }
  return modules;
}

function addEntrance(batch, edge) {
  const middle = edge.length / 2;
  facadeBox(batch, 'frame', edge, middle, 2.35, 0.2, 2.85, 3.05, 0.28);
  facadeBox(batch, 'dark', edge, middle, 2.29, 0.36, 2.48, 2.78, 0.12);
  facadeBox(batch, 'glass', edge, middle, 2.27, 0.435, 2.28, 2.65, 0.055);
  facadeBox(batch, 'frame', edge, middle, 2.27, 0.475, 0.065, 2.65, 0.045);
  facadeBox(batch, 'frame', edge, middle, 3.64, 0.47, 2.4, 0.075, 0.055);
  for (const side of [-1, 1]) {
    facadeBox(batch, 'brass', edge, middle + side * 0.11, 2.12, 0.51, 0.026, 0.52, 0.035);
    facadeBox(batch, 'warmLight', edge, middle + side * 1.62, 3.22, 0.34, 0.16, 0.42, 0.18);
    facadeBox(batch, 'dark', edge, middle + side * 1.62, 3.22, 0.26, 0.24, 0.52, 0.12);
  }
  facadeBox(batch, 'roofTrim', edge, middle, 3.96, 0.82, 3.55, 0.14, 1.72);
  facadeBox(batch, 'dark', edge, middle, 3.875, 0.83, 3.28, 0.045, 1.5);
  facadeBox(batch, 'brass', edge, middle, 4.08, 0.4, 1.05, 0.22, 0.055);
  for (let step = 0; step < 5; step += 1) {
    const height = (step + 1) * 0.18;
    facadeBox(batch, 'concrete', edge, middle, height / 2, 1.55 - step * 0.29, 4.1, height, 0.62);
    facadeBox(batch, 'sill', edge, middle, height + 0.012, 1.55 - step * 0.29, 4.12, 0.024, 0.63);
  }
  for (const side of [-1, 1]) {
    const along = middle + side * 1.82;
    facadeBeam(batch, 'railing', edge, [along, 1.72, 0.82], [along, 0.3, 1.74], 0.038);
    for (const [outward, baseY] of [[1.6, 0.18], [0.4, 0.9]]) {
      facadeBox(batch, 'railing', edge, along, baseY + 0.42, outward, 0.035, 0.84, 0.035);
    }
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
    composition: 'composition3pairsCentralCourtyard',
    clusterId: block.clusterId,
    groupId: block.groupId,
    massId: block.massId,
    massShape: block.massShape,
    roadSide: block.roadSide,
    pairId: block.pairId,
    pairBlockIds: block.pairBlockIds,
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
      facadeBox(batch, 'frame', edge, edge.length / 2, level, 0.07, edge.length + 0.025, 0.075, 0.14);
    }
    for (const level of [0.3, 0.6, 0.86]) {
      facadeBox(batch, 'stoneJoint', edge, edge.length / 2, level, 0.045, edge.length, 0.022, 0.07);
    }
    for (let along = 1.65; along < edge.length; along += 1.8) {
      facadeBox(batch, 'stoneJoint', edge, along, 0.45, 0.05, 0.022, 0.79, 0.075);
    }
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.4, 0.11, edge.length + 0.08, 0.14, 0.23);
    facadeBox(batch, 'sill', edge, edge.length / 2, 16.55, 0.16, edge.length + 0.18, 0.13, 0.35);
    facadeBox(batch, 'frame', edge, edge.length / 2, 16.68, 0.18, edge.length + 0.22, 0.12, 0.4);
    facadeBox(batch, 'dark', edge, edge.length / 2, 16.79, 0.13, edge.length + 0.12, 0.075, 0.28);

    const columns = Math.max(1, Math.round((edge.length - 0.35) / 2.75));
    const bayWidth = edge.length / columns;
    const facesCourtyard = block.roadSide === 'left'
      ? edge.nx > 0.55
      : block.roadSide === 'right' ? edge.nx < -0.55 : edge.nz > 0.55;
    for (let column = 0; column < columns; column += 1) {
      const along = (column + 0.5) * bayWidth;
      const claddingWidth = Math.min(1.86, bayWidth * 0.68);
      facadeBox(batch, 'cladding', edge, along, 10.27, 0.065, claddingWidth, 12.15, 0.11);
      RESIDENCE_LEVELS.floorBases.forEach((floorBase, floorIndex) => {
        const isEntrance = edge === entranceEdge && floorIndex === 0 && Math.abs(along - edge.length / 2) < 1.55;
        if (isEntrance) return;
        if (floorIndex === 0) {
          addStorefront(batch, edge, along, bayWidth);
          return;
        }
        const height = floorIndex === 4 ? 1.85 : 2.35;
        const centerY = floorBase + (floorIndex === 4 ? 1.05 : 1.53);
        const hasBalcony = facesCourtyard && bayWidth > 2.15 && column % 2 === 0;
        addWindow(batch, edge, along, centerY, height, bayWidth, hasBalcony);
      });
    }
    for (let column = 0; column <= columns; column += 1) {
      const along = column * bayWidth;
      const corner = column === 0 || column === columns;
      const width = corner ? 0.34 : 0.24;
      facadeBox(batch, 'frame', edge, along, 8.76, 0.19, width, 15.78, 0.3);
      facadeBox(batch, 'sill', edge, along, 16.15, 0.21, width + 0.12, 0.22, 0.35);
      facadeBox(batch, 'plinth', edge, along, 0.48, 0.2, width + 0.08, 0.82, 0.34);
      if (column > 0 && column < columns && column % 3 === 0) {
        facadeBox(batch, 'dormer', edge, along + 0.18, 8.65, 0.34, 0.052, 15.35, 0.07);
      }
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

function seededRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function matrixBetween(start, end, width, depth = width) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  transform.position.copy(start).add(end).multiplyScalar(0.5);
  transform.quaternion.setFromUnitVectors(UP, direction.normalize());
  transform.scale.set(width, length, depth);
  transform.updateMatrix();
  return transform.matrix.clone();
}

function addInstances(group, name, geometry, material, matrices, userData = {}) {
  if (!matrices.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  mesh.name = name;
  matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = { type: 'site-part', ...userData };
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  group.add(mesh);
  return mesh;
}

function addBench(batch, x, z, backSide) {
  for (let slat = -2; slat <= 2; slat += 1) {
    batch.add('wood', x + slat * 0.095, 0.58, z, 0.075, 0.075, 2.05);
  }
  for (const y of [0.83, 1.02]) {
    batch.add('wood', x + backSide * 0.26, y, z, 0.075, 0.12, 2.05);
  }
  for (const dz of [-0.78, 0.78]) {
    batch.add('dark', x, 0.36, z + dz, 0.38, 0.56, 0.09);
    batch.add('dark', x + backSide * 0.26, 0.77, z + dz, 0.07, 0.82, 0.07);
  }
}

function addCourtyardLamps(batch, layout) {
  const { pedestrianSpine, foregroundLawn } = layout;
  for (const side of [-1, 1]) {
    const x = pedestrianSpine.x + side * (pedestrianSpine.width / 2 + 0.45);
    for (let z = pedestrianSpine.minZ + 2.5; z < foregroundLawn.maxZ - 2; z += 11.5) {
      batch.add('concrete', x, 0.19, z, 0.32, 0.3, 0.32);
      batch.add('dark', x, 1.95, z, 0.085, 3.55, 0.085);
      batch.add('warmLight', x, 3.68, z, 0.3, 0.38, 0.3);
      batch.add('dark', x, 3.91, z, 0.44, 0.09, 0.44);
      batch.add('metal', x, 3.45, z, 0.34, 0.055, 0.34);
    }
  }
}

function addCourtyardPlanters(group, resources, layout) {
  const { pedestrianSpine, foregroundLawn } = layout;
  const positions = [];
  for (const z of [pedestrianSpine.minZ + 1.8, pedestrianSpine.minZ + 18, foregroundLawn.minZ + 10, foregroundLawn.maxZ - 3]) {
    for (const side of [-1, 1]) positions.push([pedestrianSpine.x + side * 3.25, z]);
  }
  const pots = [];
  const fills = [];
  const shrubs = [];
  const random = seededRandom(1229);
  positions.forEach(([x, z], index) => {
    transform.position.set(x, 0.4, z);
    transform.rotation.set(0, index * 0.37, 0);
    transform.scale.set(0.58, 0.6, 0.58);
    transform.updateMatrix();
    pots.push(transform.matrix.clone());
    transform.position.set(x, 0.705, z);
    transform.scale.set(0.5, 0.045, 0.5);
    transform.updateMatrix();
    fills.push(transform.matrix.clone());
    for (let lobe = 0; lobe < 3; lobe += 1) {
      const angle = lobe * Math.PI * 2 / 3 + index;
      const scale = 0.38 + random() * 0.12;
      transform.position.set(x + Math.cos(angle) * 0.22, 1.0 + lobe * 0.08, z + Math.sin(angle) * 0.22);
      transform.rotation.set(0, angle, 0);
      transform.scale.set(scale, scale * 1.15, scale);
      transform.updateMatrix();
      shrubs.push(transform.matrix.clone());
    }
  });
  addInstances(group, 'site-courtyard-planters', resources.planter, resources.materials.concrete, pots, { role: 'courtyard-planter' });
  addInstances(group, 'site-courtyard-planter-soil', resources.planterFill, resources.materials.soil, fills, { role: 'planter-soil' });
  addInstances(group, 'site-courtyard-planter-shrubs', resources.shrubCrown, resources.materials.leavesLight, shrubs, { role: 'planter-shrub', planterCount: positions.length });
  return positions.length;
}

function addGazebo(batch, x, z) {
  batch.add('paving', x, 0.18, z, 3.7, 0.22, 3.7);
  for (const px of [-1.35, 1.35]) {
    for (const pz of [-1.35, 1.35]) {
      batch.add('wood', x + px, 1.55, z + pz, 0.16, 2.75, 0.16);
      const sx = Math.sign(px);
      const sz = Math.sign(pz);
      batch.addBetween(
        'wood',
        new THREE.Vector3(x + px, 2.18, z + pz),
        new THREE.Vector3(x + px - sx * 0.48, 2.82, z + pz),
        0.085,
      );
      batch.addBetween(
        'wood',
        new THREE.Vector3(x + px, 2.18, z + pz),
        new THREE.Vector3(x + px, 2.82, z + pz - sz * 0.48),
        0.085,
      );
    }
  }
  for (const side of [-1, 1]) {
    batch.add('wood', x, 2.85, z + side * 1.35, 3.05, 0.18, 0.16);
    batch.add('wood', x + side * 1.35, 2.85, z, 0.16, 0.18, 3.05);
    batch.add('wood', x, 0.88, z + side * 1.35, 2.7, 0.075, 0.075);
    batch.add('wood', x + side * 1.35, 0.88, z, 0.075, 0.075, 2.7);
    for (let bar = 0; bar < 7; bar += 1) {
      const offset = -1.14 + bar * 0.38;
      if (!(side === 1 && (bar === 3 || bar === 4))) {
        batch.add('wood', x + offset, 0.58, z + side * 1.35, 0.04, 0.62, 0.04);
      }
      batch.add('wood', x + side * 1.35, 0.58, z + offset, 0.04, 0.62, 0.04);
    }
  }
  for (let slat = -2; slat <= 2; slat += 1) {
    batch.add('wood', x, 0.58, z + slat * 0.1, 2.35, 0.075, 0.075);
  }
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
    const rearX = x - Math.sin(rotation) * 2.04;
    const rearZ = z - Math.cos(rotation) * 2.04;
    batch.add('tire', x, 0.34, z, 1.62, 0.25, 3.45, rotation);
    batch.add(carColor, x, 0.62, z, 1.78, 0.55, 4.05, rotation);
    batch.add('glass', cabinX, 1.04, cabinZ, 1.53, 0.55, 2.1, rotation);
    batch.add(carColor, cabinX, 1.35, cabinZ, 1.48, 0.09, 1.82, rotation);
    batch.add('warmLight', frontX, 0.67, frontZ, 1.25, 0.13, 0.045, rotation);
    batch.add('tailLight', rearX, 0.68, rearZ, 1.3, 0.13, 0.045, rotation);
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
  addInstances(group, 'site-car-wheels', resources.carWheel, resources.materials.tire, wheelMatrices, { role: 'parked-car-wheel' });
  addInstances(group, 'site-car-wheel-rims', resources.carRim, resources.materials.metal, wheelMatrices, { role: 'parked-car-wheel-rim' });
}

function pointInsideRect(x, z, rect, padding = 0) {
  return x >= rect.minX - padding && x <= rect.maxX + padding
    && z >= rect.minZ - padding && z <= rect.maxZ + padding;
}

function addTrees(group, resources, layout) {
  const { site, blocks, centralCourtyard, foregroundLawn, pedestrianSpine, parkingRows, accessRoads } = layout;
  const candidates = [];
  for (let x = site.minX + 4; x <= site.maxX - 4; x += 11) {
    candidates.push([x, site.minZ + 2.2], [x, site.maxZ - 2.2]);
  }
  for (let z = site.minZ + 8; z <= site.maxZ - 8; z += 11) {
    candidates.push([site.minX + 2.2, z], [site.maxX - 2.2, z]);
  }
  for (const z of [pedestrianSpine.minZ + 1.5, pedestrianSpine.minZ + 14, pedestrianSpine.minZ + 26]) {
    candidates.push(
      [pedestrianSpine.x - pedestrianSpine.width * 0.32, z],
      [pedestrianSpine.x + pedestrianSpine.width * 0.32, z + 2.2],
    );
  }
  for (const x of [
    foregroundLawn.minX + 4,
    foregroundLawn.x - 7.5,
    foregroundLawn.x + 7.5,
    foregroundLawn.maxX - 4,
  ]) {
    candidates.push([x, foregroundLawn.minZ + 4.5], [x, foregroundLawn.maxZ - 4.5]);
  }
  candidates.push(
    [centralCourtyard.minX + 1.5, foregroundLawn.minZ - 2],
    [centralCourtyard.maxX - 1.5, foregroundLawn.minZ - 2],
  );

  const positions = candidates.filter(([x, z]) => (
    blocks.every((block) => !pointInsideRect(x, z, block.planBounds, 2.2))
    && accessRoads.every((road) => !pointInsideRect(x, z, road, 1.1))
    && parkingRows.every((row) => !pointInsideRect(x, z, {
      minX: row.x - row.bayWidth / 2,
      maxX: row.x + row.bayWidth / 2,
      minZ: row.minZ,
      maxZ: row.maxZ,
    }, 1.2))
  ));
  const random = seededRandom(1701);
  const trunks = [];
  const branches = [];
  const lowerCrowns = [];
  const upperCrowns = [];
  positions.forEach(([x, z], index) => {
    const onForegroundLawn = pointInsideRect(x, z, foregroundLawn);
    const scale = (onForegroundLawn ? 0.94 : 0.78) + random() * 0.32;
    const angle = random() * Math.PI * 2;
    transform.position.set(x, 1.8 * scale, z);
    transform.rotation.set(0, angle, 0);
    transform.scale.set(0.34 * scale, 3.6 * scale, 0.34 * scale);
    transform.updateMatrix();
    trunks.push(transform.matrix.clone());

    transform.position.set(x, 4.15 * scale, z);
    transform.scale.set(1.38 * scale, 1.7 * scale, 1.34 * scale);
    transform.updateMatrix();
    lowerCrowns.push(transform.matrix.clone());

    for (let crown = 0; crown < 5; crown += 1) {
      const crownAngle = angle + crown * Math.PI * 2 / 5;
      const radius = (0.72 + random() * 0.32) * scale;
      const crownScale = 0.9 + random() * 0.3;
      transform.position.set(
        x + Math.cos(crownAngle) * radius,
        (4.25 + (crown % 3) * 0.47 + random() * 0.25) * scale,
        z + Math.sin(crownAngle) * radius,
      );
      transform.rotation.set(random() * 0.16, crownAngle, random() * 0.12);
      transform.scale.set(
        1.08 * crownScale * scale,
        1.38 * crownScale * scale,
        1.06 * crownScale * scale,
      );
      transform.updateMatrix();
      (crown % 3 === 0 ? lowerCrowns : upperCrowns).push(transform.matrix.clone());
      if (crown % 2 === 0) {
        branches.push(matrixBetween(
          new THREE.Vector3(x, 2.45 * scale, z),
          new THREE.Vector3(
            x + Math.cos(crownAngle) * radius * 0.82,
            4.35 * scale,
            z + Math.sin(crownAngle) * radius * 0.82,
          ),
          0.18 * scale,
        ));
      }
    }
    transform.position.set(x + 0.18 * scale, 5.95 * scale, z - 0.1 * scale);
    transform.rotation.set(0, angle + index, 0);
    transform.scale.set(1.02 * scale, 1.35 * scale, 1.0 * scale);
    transform.updateMatrix();
    upperCrowns.push(transform.matrix.clone());
  });
  addInstances(group, 'site-trees-trunks', resources.treeTrunk, resources.materials.trunk, trunks, {
    role: 'landscape-tree', treeCount: positions.length,
  });
  addInstances(group, 'site-trees-branches', resources.treeBranch, resources.materials.trunk, branches, {
    role: 'landscape-tree-branch', treeCount: positions.length,
  });
  addInstances(group, 'site-trees-lower-crowns', resources.treeCrown, resources.materials.leaves, lowerCrowns, {
    role: 'landscape-tree', treeCount: positions.length, crownCount: lowerCrowns.length,
  });
  addInstances(group, 'site-trees-upper-crowns', resources.treeCrown, resources.materials.leavesLight, upperCrowns, {
    role: 'landscape-tree', treeCount: positions.length, crownCount: upperCrowns.length,
  });
}

function addShrubs(group, resources, layout) {
  const { foregroundLawn, pedestrianSpine } = layout;
  const positions = [];
  for (const side of [-1, 1]) {
    const x = pedestrianSpine.x + side * (pedestrianSpine.width / 2 - 0.38);
    for (let z = pedestrianSpine.minZ + 0.8; z <= foregroundLawn.minZ - 1; z += 1.65) {
      positions.push([x, z]);
    }
    const lawnEdgeX = side < 0 ? foregroundLawn.minX + 0.5 : foregroundLawn.maxX - 0.5;
    for (let z = foregroundLawn.minZ + 1; z <= foregroundLawn.maxZ - 1; z += 2.1) {
      positions.push([lawnEdgeX, z]);
    }
  }
  const shrubs = [];
  const lightShrubs = [];
  const flowers = [];
  const random = seededRandom(811);
  positions.forEach(([x, z], index) => {
    const scale = 0.38 + random() * 0.17;
    const angle = random() * Math.PI * 2;
    for (let lobe = 0; lobe < 3; lobe += 1) {
      const lobeAngle = angle + lobe * Math.PI * 2 / 3;
      const lobeScale = scale * (0.82 + random() * 0.25);
      transform.position.set(
        x + Math.cos(lobeAngle) * scale * 0.42,
        0.2 + lobeScale * (0.64 + lobe * 0.08),
        z + Math.sin(lobeAngle) * scale * 0.42,
      );
      transform.rotation.set(0, lobeAngle, 0);
      transform.scale.set(lobeScale, lobeScale * 0.88, lobeScale);
      transform.updateMatrix();
      (lobe === 1 ? lightShrubs : shrubs).push(transform.matrix.clone());
    }
    if (index % 5 === 0) {
      transform.position.set(x, 0.65 + scale * 0.3, z);
      transform.rotation.set(0, angle, 0);
      transform.scale.set(0.11, 0.08, 0.11);
      transform.updateMatrix();
      flowers.push(transform.matrix.clone());
    }
  });
  addInstances(group, 'site-pedestrian-spine-shrubs', resources.shrubCrown, resources.materials.leaves, shrubs, {
    role: 'landscape-shrub', shrubCount: positions.length,
  });
  addInstances(group, 'site-pedestrian-spine-shrub-highlights', resources.shrubCrown, resources.materials.leavesLight, lightShrubs, {
    role: 'landscape-shrub', shrubCount: positions.length,
  });
  addInstances(group, 'site-pedestrian-spine-flowers', resources.shrubCrown, resources.materials.flowers, flowers, {
    role: 'landscape-flower',
  });
}

function buildSharedPerimeter(resources, site) {
  const group = new THREE.Group();
  group.name = 'continuous-platform-shared-perimeter';
  group.userData = {
    type: 'shared-perimeter',
    platformId: 'residence-continuous-platform',
    platformCount: 1,
    sharedPerimeter: true,
    vehicleEntrances: site.vehicleEntrances,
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
  batch.add('concrete', (minX + maxX) / 2, 0.13, minZ, maxX - minX, 0.25, 0.22);
  let cursor = minX;
  const entrances = [...site.vehicleEntrances].sort((a, b) => a.minX - b.minX);
  entrances.forEach((entrance) => {
    if (entrance.minX > cursor) {
      batch.add('concrete', (cursor + entrance.minX) / 2, 0.13, maxZ, entrance.minX - cursor, 0.25, 0.22);
    }
    for (const x of [entrance.minX, entrance.maxX]) batch.add('dark', x, 0.6, maxZ, 0.34, 1.2, 0.34);
    cursor = entrance.maxX;
  });
  if (cursor < maxX) batch.add('concrete', (cursor + maxX) / 2, 0.13, maxZ, maxX - cursor, 0.25, 0.22);
  batch.flush('continuous-platform-perimeter');
  return group;
}

function buildAccessRoads(resources, layout) {
  const { accessRoads } = layout;
  const group = new THREE.Group();
  group.name = 'open-site-access-roads';
  group.userData = {
    type: 'road-network',
    role: 'open-roads-between-three-building-masses',
    units: 'meters',
    roads: accessRoads,
    roadsOpen: true,
    surface: 'continuous-platform-asphalt',
    surfaceElevation: 0.06,
    separateSurface: false,
    flushWithPlatform: true,
    platformId: 'residence-continuous-platform',
    dashedLaneMarkings: true,
    edgeMarkings: true,
    kerb: true,
  };
  const batch = new BoxBatch(group, resources);
  accessRoads.forEach((road) => {
    if (road.width >= road.depth) {
      for (let x = road.minX + 3; x <= road.maxX - 3; x += 7) {
        batch.add('roadLine', x, 0.085, road.z, 3.2, 0.025, 0.1);
      }
      for (const side of [-1, 1]) {
        batch.add('roadLine', road.x, 0.082, road.z + side * (road.depth / 2 - 0.32), road.width - 0.7, 0.02, 0.055);
      }
    } else {
      for (let z = road.minZ + 3; z <= road.maxZ - 3; z += 7) {
        batch.add('roadLine', road.x, 0.085, z, 0.1, 0.025, 3.2);
      }
      for (const side of [-1, 1]) {
        batch.add('roadLine', road.x + side * (road.width / 2 - 0.32), 0.082, road.z, 0.055, 0.02, road.depth - 0.7);
      }
    }
  });
  batch.flush('open-access-road-markings');
  return group;
}

function addPlatformConnections(batch, layout) {
  const { centralCourtyard, foregroundLawn, pedestrianSpine, accessRoads } = layout;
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

  for (const side of [-1, 1]) {
    addWalkway(
      'courtyard-parking-promenade',
      centralCourtyard.x + side * (centralCourtyard.width / 2 - 0.45),
      (pedestrianSpine.minZ + foregroundLawn.minZ) / 2,
      0.9,
      foregroundLawn.minZ - pedestrianSpine.minZ,
    );
    addWalkway(
      'foreground-lawn-side-path',
      foregroundLawn.x + side * (foregroundLawn.width / 2 - 0.5),
      foregroundLawn.z,
      1,
      foregroundLawn.depth,
    );
  }
  addWalkway(
    'foreground-lawn-front-path',
    foregroundLawn.x,
    foregroundLawn.maxZ - 0.55,
    foregroundLawn.width,
    1.1,
  );

  const rearRoad = accessRoads.find((road) => road.id === 'rear-open-cross-court-lane');
  const frontRoad = accessRoads.find((road) => road.id === 'front-right-open-access-lane');
  const addCrossing = (road, x, role) => {
    if (!road) return;
    for (let offset = -2.1; offset <= 2.11; offset += 0.7) {
      batch.add('roadLine', x + offset, 0.085, road.z, 0.38, 0.025, road.depth + 0.7);
    }
    for (const side of [-1, 1]) {
      batch.add('dark', x + side * 3.05, 0.52, road.maxZ + 0.55, 0.13, 0.92, 0.13);
      batch.add('metal', x + side * 3.05, 0.77, road.maxZ + 0.55, 0.145, 0.12, 0.145);
    }
    crossings.push({
      role,
      roadId: road.id,
      platformId: 'residence-continuous-platform',
      crossesRoad: true,
      minX: x - 2.5,
      maxX: x + 2.5,
      minZ: road.minZ - 0.35,
      maxZ: road.maxZ + 0.35,
      z: road.z,
    });
  };
  addCrossing(rearRoad, pedestrianSpine.x, 'rear-lane-to-landscape-spine-crossing');
  addCrossing(frontRoad, centralCourtyard.maxX + 3.2, 'front-access-to-courtyard-crossing');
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
    const slotX = left + (column + 0.5) * spacing;
    batch.add('concrete', slotX, 0.14, z - 1.92, 1.25, 0.16, 0.18);
    if ((column + colorOffset) % 3 === 1) continue;
    carPositions.push({
      x: slotX,
      z,
      rotation: Math.PI,
      color: CAR_COLORS[(column + colorOffset) % CAR_COLORS.length],
    });
  }
  return columns;
}

function addCourtyardParkingRow(batch, carPositions, row, colorOffset) {
  const depth = row.maxZ - row.minZ;
  const slots = Math.max(4, Math.floor(depth / 2.65));
  const spacing = depth / slots;
  for (let slot = 0; slot <= slots; slot += 1) {
    batch.add('roadLine', row.x, 0.085, row.minZ + slot * spacing, row.bayWidth, 0.025, 0.065);
  }
  for (const side of [-1, 1]) {
    batch.add('roadLine', row.x + side * row.bayWidth / 2, 0.085, (row.minZ + row.maxZ) / 2, 0.065, 0.025, depth);
  }
  for (let slot = 0; slot < slots; slot += 1) {
    const slotZ = row.minZ + (slot + 0.5) * spacing;
    const direction = colorOffset % 2 === 0 ? 1 : -1;
    batch.add('concrete', row.x + direction * 1.85, 0.14, slotZ, 0.18, 0.16, 1.15);
    if ((slot + colorOffset) % 3 === 1) continue;
    carPositions.push({
      x: row.x,
      z: slotZ,
      rotation: direction * Math.PI / 2,
      color: CAR_COLORS[(slot + colorOffset) % CAR_COLORS.length],
    });
  }
  return slots;
}

function addCentralCourtyard(batch, group, resources, layout, carPositions) {
  const { centralCourtyard, foregroundLawn, pedestrianSpine, parkingRows } = layout;
  const lawn = new THREE.Mesh(resources.box, resources.materials.lawn);
  lawn.name = 'large-foreground-lawn';
  lawn.position.set(foregroundLawn.x, 0.13, foregroundLawn.z);
  lawn.scale.set(foregroundLawn.width, 0.18, foregroundLawn.depth);
  lawn.receiveShadow = true;
  lawn.userData = {
    type: 'site-part',
    role: 'large-foreground-green-lawn',
    ...foregroundLawn,
  };
  group.add(lawn);
  for (const side of [-1, 1]) {
    batch.add(
      'concrete',
      foregroundLawn.x + side * foregroundLawn.width / 2,
      0.17,
      foregroundLawn.z,
      0.16,
      0.28,
      foregroundLawn.depth + 0.18,
    );
    batch.add(
      'concrete',
      foregroundLawn.x,
      0.17,
      foregroundLawn.z + side * foregroundLawn.depth / 2,
      foregroundLawn.width + 0.18,
      0.28,
      0.16,
    );
  }

  const plantedDepth = foregroundLawn.minZ - pedestrianSpine.minZ;
  batch.add(
    'grass',
    pedestrianSpine.x,
    0.13,
    pedestrianSpine.minZ + plantedDepth / 2,
    pedestrianSpine.width,
    0.18,
    plantedDepth,
  );
  batch.add('paving', pedestrianSpine.x, 0.19, pedestrianSpine.z, 1.25, 0.16, pedestrianSpine.depth);
  for (const side of [-1, 1]) {
    batch.add(
      'concrete',
      pedestrianSpine.x + side * (pedestrianSpine.width / 2 - 0.34),
      0.16,
      pedestrianSpine.minZ + plantedDepth / 2,
      0.13,
      0.25,
      plantedDepth,
    );
    batch.add(
      'paving',
      pedestrianSpine.x + side * pedestrianSpine.width / 2,
      0.17,
      pedestrianSpine.minZ + plantedDepth / 2,
      0.55,
      0.16,
      plantedDepth,
    );
  }

  let parkingSpaces = 0;
  parkingRows.forEach((row, index) => {
    parkingSpaces += addCourtyardParkingRow(batch, carPositions, row, index);
  });
  parkingSpaces += addParkingLot(batch, carPositions, 44, 46, 3, 8);

  const playgroundZ = [pedestrianSpine.minZ + 6.2, pedestrianSpine.minZ + 29];
  playgroundZ.forEach((z, index) => {
    batch.add('paving', pedestrianSpine.x, 0.18, z, pedestrianSpine.width + 0.5, 0.16, 0.85);
    addPlayground(batch, pedestrianSpine.x, z, index);
  });
  const gazeboPositions = [
    [pedestrianSpine.x, pedestrianSpine.minZ + 18],
    [pedestrianSpine.x, foregroundLawn.minZ + 10],
  ];
  gazeboPositions.forEach(([x, z]) => addGazebo(batch, x, z));
  addCourtyardLamps(batch, layout);
  for (const z of [pedestrianSpine.minZ + 12.5, pedestrianSpine.minZ + 24]) {
    for (const side of [-1, 1]) {
      addBench(batch, pedestrianSpine.x + side * 2.65, z, side);
    }
  }

  const gazeboRoofs = new THREE.InstancedMesh(resources.gazeboRoof, resources.materials.roof, gazeboPositions.length);
  gazeboPositions.forEach(([x, z], index) => {
    transform.position.set(x, 3.42, z);
    transform.rotation.set(0, Math.PI / 4, 0);
    transform.scale.set(2.35, 1.05, 2.35);
    transform.updateMatrix();
    gazeboRoofs.setMatrixAt(index, transform.matrix);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        batch.addBetween(
          'roofSeam',
          new THREE.Vector3(x + sx * 1.66, 2.92, z + sz * 1.66),
          new THREE.Vector3(x, 3.97, z),
          0.028,
        );
      }
    }
    batch.add('roofSeam', x, 3.96, z, 0.16, 0.09, 0.16);
  });
  gazeboRoofs.name = 'site-courtyard-gazebo-hip-roofs';
  gazeboRoofs.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  gazeboRoofs.instanceMatrix.needsUpdate = true;
  gazeboRoofs.castShadow = true;
  gazeboRoofs.userData = { type: 'site-part', role: 'gazebo-roof' };
  gazeboRoofs.computeBoundingBox();
  gazeboRoofs.computeBoundingSphere();
  group.add(gazeboRoofs);
  const planterCount = addCourtyardPlanters(group, resources, layout);
  return {
    parkingSpaces,
    gazeboCount: gazeboPositions.length,
    playgroundCount: playgroundZ.length,
    planterCount,
    landscapeSpines: [{ ...pedestrianSpine, courtyardId: centralCourtyard.id }],
  };
}

export function buildSite(resources, layout) {
  const {
    site,
    masses,
    pairs,
    blocks,
    centralCourtyard,
    foregroundLawn,
    pedestrianSpine,
    parkingRows,
    accessRoads,
  } = layout;
  const group = new THREE.Group();
  group.name = 'residence-site';
  group.userData = {
    type: 'site',
    units: 'meters',
    composition: 'composition3pairsCentralCourtyard',
    composition3pairsCentralCourtyard: true,
    layoutAccuracy: 'Rasm 3’dagi chap L, orqa uzun va o‘ng L hajmlar hamda ochiq markaziy hovli vizual interpretatsiyasi; AR joylashuv chizmasi emas.',
    connectedClusterIds: masses.map((mass) => mass.id),
    connectedPairIds: pairs.map((pair) => pair.id),
    connectedPairs: pairs,
    centralCourtyard,
    foregroundLawn,
    pedestrianSpine,
    parkingRows,
    accessRoads,
    roadsOpen: true,
    platformId: 'residence-continuous-platform',
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    surfaceColor: '#2b3036',
    baseColor: '#f3f4f1',
    contextSlabs: 0,
    clusterSlabs: 0,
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
    centralCourtyardId: centralCourtyard.id,
  };
  group.add(foundation, surface);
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
      batch.add('dark', x + side * (width / 2 + 0.17), 0.115, z, 0.16, 0.025, depth - 0.4);
      batch.add('dark', x, 0.115, z + side * (depth / 2 + 0.17), width - 0.4, 0.025, 0.16);
    }
  });

  group.add(buildAccessRoads(resources, layout));
  const platformConnections = addPlatformConnections(batch, layout);
  const carPositions = [];
  const courtyardDetails = addCentralCourtyard(batch, group, resources, layout, carPositions);
  addCars(batch, group, resources, carPositions);
  group.add(buildSharedPerimeter(resources, site));
  batch.flush('site');
  addTrees(group, resources, layout);
  addShrubs(group, resources, layout);
  group.userData.gazebos = courtyardDetails.gazeboCount;
  group.userData.playgrounds = courtyardDetails.playgroundCount;
  group.userData.planters = courtyardDetails.planterCount;
  group.userData.parkingSpaces = courtyardDetails.parkingSpaces;
  group.userData.parkedCars = carPositions.length;
  group.userData.landscapeSpines = courtyardDetails.landscapeSpines;
  group.userData.pedestrianCrossings = platformConnections.crossings;
  group.userData.sharedWalkways = platformConnections.sharedWalkways;
  return group;
}
