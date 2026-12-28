import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl } from '../utils/assets.js';
import { buildBuilding, buildSite, createModelResources, RESIDENCE_LEVELS } from './buildingParts.js';

const drawingSet = (id) => ({
  floor1: assetUrl(`/drawings/block-${id}-floor-1.png`),
  typical: assetUrl(`/drawings/block-${id}-typical.png`),
  facade: assetUrl(`/drawings/block-${id}-facade.png`),
  materials: assetUrl(`/drawings/block-${id}-materials.png`),
});

const sharedBrDrawings = () => ({
  masterplan: assetUrl('/drawings/masterplan.png'),
  facadeReference: assetUrl('/drawings/facade-reference.png'),
});

const sharedBrPdf = assetUrl('/documents/1-albom-BR.pdf');
export const ORIGINAL_RESIDENCE_MODEL_URL = assetUrl('/models/tovoqsoy-residence-v2.glb');
export const ORIGINAL_RESIDENCE_GROUPS = Object.freeze([
  Object.freeze({ id: '1', shortLabel: 'A', label: 'A-chap', groupName: 'Blok_A_chap' }),
  Object.freeze({ id: '3', shortLabel: 'B', label: 'B-orqa', groupName: 'Blok_B_orqa' }),
  Object.freeze({ id: '5', shortLabel: 'C', label: 'C-L-shakl', groupName: 'Blok_C_L_shakl' }),
]);
const PLATFORM_ID = 'residence-continuous-platform';
const EPSILON = 1e-7;

const BLOCK_DEFINITIONS = [
  {
    id: '1', label: '1-blok', width: 23, depth: 19.6, floors: 5, unitsPerFloor: 6,
    brFootprintAreaM2: 421, dimensionsSource: 'AR', clusterId: 'left',
    pdf: assetUrl('/documents/1-blok-AR.pdf'), drawings: drawingSet('1'),
    description: 'Chap L hajmining uzun bo‘g‘lami; 2-blok bilan nol oralig‘da ulanadi. AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '2', label: '2-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 490, dimensionsSource: 'AR', clusterId: 'left',
    pdf: assetUrl('/documents/2-blok-AR.pdf'), drawings: drawingSet('2'),
    description: 'Chap L hajmining oldingi bo‘g‘lami; 1-blok bilan nol oralig‘da ulanadi. AR gabariti 29.4 × 17.4 m, tipik qavatda 7 xonadon.',
  },
  {
    id: '3', label: '3-blok', width: 23, depth: 19.6, floors: 5, unitsPerFloor: 6,
    brFootprintAreaM2: 421, dimensionsSource: 'AR', clusterId: 'back',
    pdf: assetUrl('/documents/3-blok-AR.pdf'), drawings: drawingSet('3'),
    description: 'Orqa uzun hajmning chap bo‘g‘lami; 4-blok bilan nol oralig‘da ulanadi. AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '4', label: '4-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 485.6, brFootprintAreaDisplayM2: 485, dimensionsSource: 'AR', clusterId: 'back',
    pdf: assetUrl('/documents/4-blok-AR.pdf'), drawings: drawingSet('4'),
    description: 'Orqa uzun hajmning o‘ng bo‘g‘lami; 3-blok bilan nol oralig‘da ulanadi. AR gabariti 29.4 × 17.4 m, BR footprint maydoni 485.6/485 m².',
  },
  {
    id: '5', label: '5-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 485, dimensionsSource: 'visual-BR-area', visualVariantOf: '4', roofHeight: 2.8, clusterId: 'right',
    pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: 'O‘ng L hajmining uzun bo‘g‘lami; 6-blok bilan nol oralig‘da ulanadi. BR footprint maydoni 485 m². Width/depth AR o‘lcham sifatida talqin qilinmaydi.',
  },
  {
    id: '6', label: '6-blok', width: 33.7, depth: 25.5, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 749, dimensionsSource: 'visual-BR-area', roofHeight: 2.8, clusterId: 'right',
    pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: 'O‘ng L hajmining oldingi bo‘g‘lami; 5-blok bilan nol oralig‘da ulanadi. 749 m² BR maydoniga mos vizual interpretatsiya, AR gabarit emas.',
  },
];

const MASS_DEFINITIONS = [
  { id: 'left', blockIds: ['1', '2'], pairId: 'left-pair-1-2', shape: 'connected-elongated-L', roadSide: 'left' },
  { id: 'back', blockIds: ['3', '4'], pairId: 'back-pair-3-4', shape: 'connected-elongated-bar', roadSide: 'back' },
  { id: 'right', blockIds: ['5', '6'], pairId: 'right-pair-5-6', shape: 'connected-elongated-L', roadSide: 'right' },
];

const BLOCK_PLACEMENTS = {
  1: { position: [-36, 0, -3], rotation: Math.PI / 2 },
  2: { position: [-40.9, 0, 17.2], rotation: 0 },
  3: { position: [-14.7, 0, -31], rotation: 0 },
  4: { position: [11.5, 0, -31], rotation: 0 },
  5: { position: [36, 0, -2.7], rotation: Math.PI / 2 },
  6: { position: [44.15, 0, 24.75], rotation: 0 },
};

function planSize(block) {
  const quarterTurn = Math.abs(Math.sin(block.rotation)) > 0.5;
  return {
    width: quarterTurn ? block.depth : block.width,
    depth: quarterTurn ? block.width : block.depth,
  };
}

function planRect(block) {
  const size = planSize(block);
  const [x, , z] = block.position;
  return {
    minX: x - size.width / 2,
    maxX: x + size.width / 2,
    minZ: z - size.depth / 2,
    maxZ: z + size.depth / 2,
  };
}

function unionRects(rects) {
  return rects.reduce((bounds, rect) => ({
    minX: Math.min(bounds.minX, rect.minX),
    maxX: Math.max(bounds.maxX, rect.maxX),
    minZ: Math.min(bounds.minZ, rect.minZ),
    maxZ: Math.max(bounds.maxZ, rect.maxZ),
  }), { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity });
}

function rectsOverlap(a, b) {
  return Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > EPSILON
    && Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > EPSILON;
}

function sharedEdge(a, b) {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  const touchesX = Math.abs(a.maxX - b.minX) <= EPSILON || Math.abs(b.maxX - a.minX) <= EPSILON;
  const touchesZ = Math.abs(a.maxZ - b.minZ) <= EPSILON || Math.abs(b.maxZ - a.minZ) <= EPSILON;
  if (touchesX && overlapZ > EPSILON && !rectsOverlap(a, b)) return { axis: 'Z', length: overlapZ };
  if (touchesZ && overlapX > EPSILON && !rectsOverlap(a, b)) return { axis: 'X', length: overlapX };
  throw new Error('Connected pair blocks must share a zero-gap facade without overlapping.');
}

function centeredRect(minX, maxX, minZ, maxZ) {
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    x: (minX + maxX) / 2,
    z: (minZ + maxZ) / 2,
    width: maxX - minX,
    depth: maxZ - minZ,
  };
}

function createCentralCourtyardLayout() {
  const blocks = BLOCK_DEFINITIONS.map((definition) => {
    const mass = MASS_DEFINITIONS.find((item) => item.id === definition.clusterId);
    const placement = BLOCK_PLACEMENTS[definition.id];
    const positioned = {
      ...definition,
      ...placement,
      composition: 'composition3pairsCentralCourtyard',
      groupId: mass.id,
      massId: mass.id,
      massShape: mass.shape,
      roadSide: mass.roadSide,
      pairId: mass.pairId,
      pairBlockIds: mass.blockIds,
      connectedTo: mass.blockIds.filter((id) => id !== definition.id),
    };
    positioned.planBounds = planRect(positioned);
    return positioned;
  });
  const byId = new Map(blocks.map((block) => [block.id, block]));

  const pairs = MASS_DEFINITIONS.map((mass) => {
    const [firstId, secondId] = mass.blockIds;
    const connection = sharedEdge(byId.get(firstId).planBounds, byId.get(secondId).planBounds);
    return {
      id: mass.pairId,
      massId: mass.id,
      blockIds: mass.blockIds,
      shape: mass.shape,
      connection: 'zero-gap-shared-facade',
      sharedEdgeAxis: connection.axis,
      sharedEdgeLength: connection.length,
      gap: 0,
      bounds: unionRects(mass.blockIds.map((id) => byId.get(id).planBounds)),
      platformId: PLATFORM_ID,
    };
  });
  const masses = MASS_DEFINITIONS.map((mass) => {
    const pair = pairs.find((item) => item.id === mass.pairId);
    return {
      ...mass,
      groupId: mass.id,
      bounds: pair.bounds,
      platformId: PLATFORM_ID,
    };
  });

  const buildingBounds = unionRects(blocks.map((block) => block.planBounds));
  const backBounds = pairs.find((pair) => pair.massId === 'back').bounds;
  const leftInnerX = Math.max(byId.get('1').planBounds.maxX, byId.get('2').planBounds.maxX);
  const rightInnerX = Math.min(byId.get('5').planBounds.minX, byId.get('6').planBounds.minX);
  const centralCourtyard = {
    id: 'central-asphalt-courtyard',
    ...centeredRect(leftInnerX + 1.4, rightInnerX - 1.4, backBounds.maxZ + 1.7, buildingBounds.maxZ + 10),
    role: 'open-central-black-asphalt-courtyard',
    surface: 'black-asphalt',
    clearOfBuildings: true,
    platformId: PLATFORM_ID,
  };
  const foregroundLawn = {
    id: 'large-foreground-lawn',
    ...centeredRect(centralCourtyard.minX + 0.8, centralCourtyard.maxX - 0.8, 23.5, centralCourtyard.maxZ),
    role: 'large-foreground-green-lawn-with-trees',
    platformId: PLATFORM_ID,
  };
  const pedestrianSpine = {
    id: 'central-north-south-landscape-spine',
    x: centralCourtyard.x,
    z: (backBounds.maxZ + 8.7 + centralCourtyard.maxZ) / 2,
    width: 8,
    minZ: backBounds.maxZ + 8.7,
    maxZ: centralCourtyard.maxZ,
    depth: centralCourtyard.maxZ - (backBounds.maxZ + 8.7),
    axis: 'Z',
    role: 'long-landscaped-pedestrian-spine-with-playgrounds-and-gazebos',
    platformId: PLATFORM_ID,
  };
  const parkingRows = [-21.5, -10.5, 10.5, 21.5].map((offset, index) => ({
    id: `central-parking-row-${index + 1}`,
    x: centralCourtyard.x + offset,
    minZ: -11.5,
    maxZ: 19,
    bayWidth: 5.2,
    axis: 'Z',
    platformId: PLATFORM_ID,
  }));
  const site = {
    minX: buildingBounds.minX - 6.4,
    maxX: buildingBounds.maxX + 6.5,
    minZ: buildingBounds.minZ - 6.2,
    maxZ: centralCourtyard.maxZ + 6,
  };
  const accessRoads = [
    {
      id: 'rear-open-cross-court-lane',
      ...centeredRect(centralCourtyard.minX - 1, centralCourtyard.maxX + 1, backBounds.maxZ + 0.4, byId.get('1').planBounds.minZ - 0.1),
      role: 'open-road-between-back-and-side-masses',
      platformId: PLATFORM_ID,
    },
    {
      id: 'left-open-perimeter-lane',
      ...centeredRect(site.minX + 0.8, buildingBounds.minX - 0.6, site.minZ + 4, site.maxZ - 4),
      role: 'open-vehicle-lane',
      platformId: PLATFORM_ID,
    },
    {
      id: 'right-open-perimeter-lane',
      ...centeredRect(buildingBounds.maxX + 0.8, site.maxX - 0.8, site.minZ + 4, site.maxZ - 4),
      role: 'open-vehicle-lane-and-site-entrance',
      platformId: PLATFORM_ID,
    },
    {
      id: 'front-right-open-access-lane',
      ...centeredRect(centralCourtyard.maxX + 1, site.maxX - 0.8, buildingBounds.maxZ + 1, buildingBounds.maxZ + 5),
      role: 'open-front-access-between-right-mass-and-visitor-parking',
      platformId: PLATFORM_ID,
    },
  ];
  [...accessRoads].forEach((road) => {
    const collision = blocks.find((block) => rectsOverlap(road, block.planBounds));
    if (collision) throw new Error(`Road ${road.id} intersects building ${collision.id}.`);
  });
  const courtyardCollision = blocks.find((block) => rectsOverlap(centralCourtyard, block.planBounds));
  if (courtyardCollision) throw new Error(`Central courtyard intersects building ${courtyardCollision.id}.`);
  site.vehicleEntrances = accessRoads.filter((road) => road.role.includes('entrance')).map((road) => ({
    side: 'south',
    minX: road.minX,
    maxX: road.maxX,
  }));

  return {
    blocks,
    masses,
    pairs,
    site,
    centralCourtyard,
    foregroundLawn,
    pedestrianSpine,
    parkingRows,
    accessRoads,
  };
}

const layout = createCentralCourtyardLayout();
export const RESIDENCE_BLOCKS = Object.freeze(layout.blocks.map((block) => Object.freeze(block)));
const SITE_LAYOUT = { ...layout, blocks: RESIDENCE_BLOCKS };

function disposeModel(root, buildings) {
  if (!root?.isObject3D) return;
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const images = new Set();
  root.traverse((object) => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    if (!object.material) return;
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    objectMaterials.forEach((material) => {
      materials.add(material);
      Object.values(material).forEach((value) => {
        if (value?.isTexture) textures.add(value);
      });
    });
  });
  textures.forEach((texture) => {
    const image = texture.source?.data ?? texture.image;
    if (typeof image?.close === 'function') images.add(image);
    texture.dispose();
  });
  images.forEach((image) => image.close());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  root.clear();
  buildings.clear();
}

function serializeBounds(bounds) {
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  return {
    min: bounds.min.toArray(),
    max: bounds.max.toArray(),
    size: size.toArray(),
    center: center.toArray(),
  };
}

export async function loadOriginalResidenceModel() {
  const gltf = await new GLTFLoader().loadAsync(ORIGINAL_RESIDENCE_MODEL_URL);
  const root = gltf.scene;
  const buildings = new Map();

  try {
    if (!root?.isObject3D) throw new Error('Original GLB did not contain a THREE.Scene root.');
    root.updateMatrixWorld(true);
    const asphalt = root.getObjectByName('Hudud_asphalt');
    if (asphalt) {
      asphalt.position.y -= 0.005;
      root.updateMatrixWorld(true);
    }
    const buildingBounds = new THREE.Box3();
    const blocks = ORIGINAL_RESIDENCE_GROUPS.map((definition) => {
      const group = root.getObjectByName(definition.groupName);
      if (!group) throw new Error(`Original GLB group is missing: ${definition.groupName}`);
      const bounds = new THREE.Box3().setFromObject(group);
      if (bounds.isEmpty()) throw new Error(`Original GLB group has no geometry: ${definition.groupName}`);
      const size = bounds.getSize(new THREE.Vector3());
      const sourceBlock = RESIDENCE_BLOCKS.find((block) => block.id === definition.id);
      group.userData.blockId = definition.id;
      group.userData.glbGroupName = definition.groupName;
      buildings.set(definition.id, group);
      buildingBounds.union(bounds);
      return {
        ...sourceBlock,
        ...definition,
        width: size.x,
        depth: size.z,
        height: size.y,
        dimensions: { width: size.x, depth: size.z, height: size.y },
        dimensionsSource: 'Original GLB',
        bounds: serializeBounds(bounds),
      };
    });

    const bounds = new THREE.Box3().setFromObject(root);
    if (bounds.isEmpty()) throw new Error('Original GLB scene has no renderable geometry.');
    root.traverse((object) => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        const offset = material.name === 'line' ? -2 : material.name === 'solar' ? -1 : 0;
        if (!offset) return;
        material.polygonOffset = true;
        material.polygonOffsetFactor = offset;
        material.polygonOffsetUnits = offset;
      });
    });

    const sourceCamera = gltf.cameras.find((camera) => camera.name === 'kamera') || root.getObjectByName('kamera');
    const cameraPosition = sourceCamera?.isPerspectiveCamera
      ? sourceCamera.getWorldPosition(new THREE.Vector3()).toArray()
      : [-40.414344787597656, 106.45286560058594, 124.89288330078125];
    const target = buildingBounds.getCenter(new THREE.Vector3());
    root.userData = {
      ...root.userData,
      type: 'residence-model',
      sourceMode: 'glb',
      modelPurpose: 'original-glb',
      units: 'meters',
      upAxis: 'Y',
      blockCount: blocks.length,
      blockIds: blocks.map((block) => block.id),
      bounds: serializeBounds(bounds),
      buildingBounds: serializeBounds(buildingBounds),
      residentialBounds: serializeBounds(bounds),
      heroView: {
        position: cameraPosition,
        target: target.toArray(),
        fov: sourceCamera?.isPerspectiveCamera ? sourceCamera.fov : THREE.MathUtils.radToDeg(0.5446891587068581),
        near: 0.5,
        far: sourceCamera?.isPerspectiveCamera ? sourceCamera.far : 1000,
        preservePosition: true,
        padding: 1.02,
      },
    };

    return {
      root,
      buildings,
      blocks,
      bounds,
      cameras: gltf.cameras,
      dispose: () => disposeModel(root, buildings),
    };
  } catch (error) {
    disposeModel(root, buildings);
    throw error;
  }
}

export function createResidenceModel() {
  const root = new THREE.Group();
  root.name = 'tovoqsoy-residence';
  root.userData = {
    type: 'residence-model',
    units: 'meters',
    upAxis: 'Y',
    modelPurpose: 'demonstration-visual-not-bim',
    levels: RESIDENCE_LEVELS,
    dimensionalNote: '1–4 bloklarda AR width/depth saqlanadi; fasad va tom pavilionlari vizual. 5–6 width/depth AR emas: BR footprint maydonlari va aerial kompozitsiya asosidagi vizual interpretatsiya.',
    composition: 'composition3pairsCentralCourtyard',
    composition3pairsCentralCourtyard: true,
    layoutDescription: '1–2 chap L, 3–4 orqa uzun va 5–6 o‘ng L hajmni tashkil qiladi. Har bir juftlik nol oralig‘da ulanadi; uch hajm yagona platformada ochiq markaziy asfalt hovlini o‘raydi. Hovlida N–S parking qatorlari, uzun yashil piyoda spayni va katta oldingi lawn bor.',
    visualStyle: 'white-facades-dark-vertical-bays-small-hip-roofs-skylights-black-asphalt-central-courtyard',
    blockCount: RESIDENCE_BLOCKS.length,
    groupCount: SITE_LAYOUT.masses.length,
    blockIds: RESIDENCE_BLOCKS.map((block) => block.id),
    platformId: PLATFORM_ID,
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    canvasBackground: '#f7f8f6',
    connectedGroups: SITE_LAYOUT.masses.map((mass) => ({
      id: mass.id,
      groupId: mass.id,
      blockIds: mass.blockIds,
      pairId: mass.pairId,
      shape: mass.shape,
      connection: 'zero-gap-shared-facade',
      bounds: mass.bounds,
    })),
    connectedPairs: SITE_LAYOUT.pairs,
    visualFloorInterpretation: {
      blocks: ['5', '6'],
      floors: 5,
    },
  };

  const resources = createModelResources();
  const buildings = new Map();
  const siteModel = buildSite(resources, SITE_LAYOUT);
  root.add(siteModel);
  root.userData.platform = siteModel.userData.platform;
  root.userData.centralCourtyard = siteModel.userData.centralCourtyard;
  root.userData.foregroundLawn = siteModel.userData.foregroundLawn;
  root.userData.pedestrianSpine = siteModel.userData.pedestrianSpine;
  root.userData.accessRoads = siteModel.userData.accessRoads;
  root.userData.pedestrianCrossings = siteModel.userData.pedestrianCrossings;
  root.userData.sharedWalkways = siteModel.userData.sharedWalkways;
  for (const mass of SITE_LAYOUT.masses) {
    const massGroup = new THREE.Group();
    massGroup.name = `connected-mass-${mass.id}`;
    massGroup.userData = {
      type: 'connected-building-pair',
      massId: mass.id,
      clusterId: mass.id,
      groupId: mass.id,
      pairId: mass.pairId,
      blockIds: mass.blockIds,
      shape: mass.shape,
      connection: 'zero-gap-shared-facade',
      planBounds: mass.bounds,
      platformId: PLATFORM_ID,
    };
    for (const block of RESIDENCE_BLOCKS.filter((item) => item.massId === mass.id)) {
      const building = buildBuilding(block, resources);
      buildings.set(block.id, building);
      massGroup.add(building);
    }
    root.add(massGroup);
  }

  root.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(root);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  root.userData.bounds = {
    min: bounds.min.toArray(),
    max: bounds.max.toArray(),
    size: size.toArray(),
    center: center.toArray(),
  };

  const buildingBounds = new THREE.Box3();
  buildings.forEach((building) => buildingBounds.union(new THREE.Box3().setFromObject(building)));
  const buildingCenter = buildingBounds.getCenter(new THREE.Vector3());
  const buildingSize = buildingBounds.getSize(new THREE.Vector3());
  root.userData.buildingBounds = {
    min: buildingBounds.min.toArray(),
    max: buildingBounds.max.toArray(),
    size: buildingSize.toArray(),
    center: buildingCenter.toArray(),
  };
  const residentialBounds = new THREE.Box3(
    new THREE.Vector3(SITE_LAYOUT.site.minX, 0, SITE_LAYOUT.site.minZ),
    new THREE.Vector3(SITE_LAYOUT.site.maxX, buildingBounds.max.y, SITE_LAYOUT.site.maxZ),
  );
  const residentialCenter = residentialBounds.getCenter(new THREE.Vector3());
  const residentialSize = residentialBounds.getSize(new THREE.Vector3());
  const span = Math.max(residentialSize.x, residentialSize.z, 45);
  root.userData.residentialBounds = {
    min: residentialBounds.min.toArray(),
    max: residentialBounds.max.toArray(),
    size: residentialSize.toArray(),
    center: residentialCenter.toArray(),
  };
  root.userData.heroView = {
    position: [
      residentialCenter.x + span * 0.52,
      residentialCenter.y + span * 0.68,
      residentialCenter.z + span * 0.64,
    ],
    target: [SITE_LAYOUT.centralCourtyard.x, 4.5, SITE_LAYOUT.centralCourtyard.z - 4],
    fov: 40,
    near: 0.5,
    far: 800,
    fitRootBounds: false,
    fitBuildingBounds: false,
    fitResidentialBounds: true,
    boundsKey: 'residentialBounds',
    padding: 1.03,
    background: '#f7f8f6',
  };

  return {
    root,
    buildings,
    dispose: () => disposeModel(root, buildings),
  };
}

export default createResidenceModel;
