import * as THREE from 'three';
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
const CENTRAL_ROAD_WIDTH = 10;
const ROAD_TO_BUILDING_CLEARANCE = 4;

const BLOCK_DEFINITIONS = [
  {
    id: '1', label: '1-blok', width: 23, depth: 19.6, floors: 5, unitsPerFloor: 6,
    brFootprintAreaM2: 421, dimensionsSource: 'AR', rotation: 0, mirrored: false,
    clusterId: '1-4', pdf: assetUrl('/documents/1-blok-AR.pdf'), drawings: drawingSet('1'),
    description: '1–4 klasterining shimoliy bog‘lami; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '2', label: '2-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 490, dimensionsSource: 'AR', rotation: Math.PI / 2, mirrored: false,
    clusterId: '1-4', attach: { to: '1', side: 'left', align: 'minZ' },
    pdf: assetUrl('/documents/2-blok-AR.pdf'), drawings: drawingSet('2'),
    description: '1-blokka devori bilan tutash g‘arbiy qanot; AR gabariti 29.4 × 17.4 m, tipik qavatda 7 xonadon.',
  },
  {
    id: '3', label: '3-blok', width: 23, depth: 19.6, floors: 5, unitsPerFloor: 6,
    brFootprintAreaM2: 421, dimensionsSource: 'AR', rotation: Math.PI / 2, mirrored: true,
    clusterId: '1-4', attach: { to: '2', side: 'front', align: 'centerX' },
    pdf: assetUrl('/documents/3-blok-AR.pdf'), drawings: drawingSet('3'),
    description: '1-blokning mirror varianti va 2-blok qanotining davomi; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '4', label: '4-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 485.6, brFootprintAreaDisplayM2: 485, dimensionsSource: 'AR',
    rotation: -Math.PI / 2, mirrored: false, clusterId: '1-4',
    attach: { to: '1', side: 'right', align: 'minZ' },
    pdf: assetUrl('/documents/4-blok-AR.pdf'), drawings: drawingSet('4'),
    description: '1-blokka devori bilan tutash sharqiy qanot; AR gabariti 29.4 × 17.4 m, BR footprint maydoni 485.6/485 m².',
  },
  {
    id: '5', label: '5-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 485, dimensionsSource: 'visual-BR-area', visualVariantOf: '4', roofHeight: 2.8,
    rotation: Math.PI / 2, mirrored: true, clusterId: '5-8',
    attach: { to: '6', side: 'left', align: 'minZ' }, pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: '4-blokning mirror vizual varianti; BR footprint maydoni 485 m². Width/depth AR o‘lcham sifatida talqin qilinmaydi.',
  },
  {
    id: '6', label: '6-blok', width: 33.7, depth: 25.5, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 749, dimensionsSource: 'visual-BR-area', roofHeight: 2.8,
    rotation: 0, mirrored: false, clusterId: '5-8', pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: '5–8 klasterining katta hajmli shimoliy bog‘lami; 749 m² BR maydoniga mos vizual interpretatsiya, AR gabarit emas.',
  },
  {
    id: '7', label: '7-blok', width: 29.8, depth: 20.4, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 520, dimensionsSource: 'visual-BR-area',
    rotation: Math.PI / 2, mirrored: false, clusterId: '5-8',
    attach: { to: '5', side: 'front', align: 'centerX' }, pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: '5-blok qanotining davomi; 520 m² BR maydoniga yaqin vizual hajm. Vertex va width/depth qiymatlari AR emas.',
  },
  {
    id: '8', label: '8-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 485, dimensionsSource: 'visual-BR-area', visualVariantOf: '4', roofHeight: 2.8,
    brTableFloorCount: 1, floorCountConfirmed: false, visualFloorCount: 5,
    rotation: -Math.PI / 2, mirrored: true, clusterId: '5-8',
    attach: { to: '6', side: 'right', align: 'minZ' }, pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: '4-blokning mirror vizual varianti; BR maydoni 485 m². Jadvaldagi 1 qavat yozuvi tasdiqlanmagan, model alohida vizual talqin sifatida 5 qavatli.',
  },
];

const CLUSTER_DEFINITIONS = [
  { id: '1-4', blockIds: ['1', '2', '3', '4'], anchorId: '1', roadSide: 'left', courtyardWidth: 18, courtyardDepth: 20 },
  { id: '5-8', blockIds: ['5', '6', '7', '8'], anchorId: '6', roadSide: 'right', courtyardWidth: 26, courtyardDepth: 20 },
];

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

function createConnectedLayout() {
  const definitions = new Map(BLOCK_DEFINITIONS.map((block) => [block.id, block]));
  const placed = new Map();

  const place = (id) => {
    if (placed.has(id)) return placed.get(id);
    const definition = definitions.get(id);
    const block = { ...definition, position: [0, 0, 0] };
    if (definition.attach) {
      const reference = place(definition.attach.to);
      const referenceRect = planRect(reference);
      const size = planSize(block);
      block.position = [...reference.position];
      if (definition.attach.side === 'left') block.position[0] = referenceRect.minX - size.width / 2;
      if (definition.attach.side === 'right') block.position[0] = referenceRect.maxX + size.width / 2;
      if (definition.attach.side === 'front') block.position[2] = referenceRect.maxZ + size.depth / 2;
      if (definition.attach.align === 'minZ') block.position[2] = referenceRect.minZ + size.depth / 2;
      if (definition.attach.align === 'centerX') block.position[0] = reference.position[0];
    }
    placed.set(id, block);
    return block;
  };

  definitions.forEach((_, id) => place(id));
  const offsets = new Map();
  CLUSTER_DEFINITIONS.forEach((cluster) => {
    const bounds = unionRects(cluster.blockIds.map((id) => planRect(placed.get(id))));
    const offsetX = cluster.roadSide === 'left'
      ? -CENTRAL_ROAD_WIDTH / 2 - ROAD_TO_BUILDING_CLEARANCE - bounds.maxX
      : CENTRAL_ROAD_WIDTH / 2 + ROAD_TO_BUILDING_CLEARANCE - bounds.minX;
    offsets.set(cluster.id, offsetX);
  });

  const connections = new Map(BLOCK_DEFINITIONS.map((block) => [block.id, []]));
  BLOCK_DEFINITIONS.forEach((block) => {
    if (!block.attach) return;
    connections.get(block.id).push(block.attach.to);
    connections.get(block.attach.to).push(block.id);
  });

  const blocks = BLOCK_DEFINITIONS.map((definition) => {
    const local = placed.get(definition.id);
    const positioned = {
      ...local,
      position: [local.position[0] + offsets.get(local.clusterId), 0, local.position[2]],
      connectedTo: connections.get(definition.id),
    };
    positioned.planBounds = planRect(positioned);
    return positioned;
  });
  const byId = new Map(blocks.map((block) => [block.id, block]));
  const clusters = CLUSTER_DEFINITIONS.map((cluster) => {
    const anchor = byId.get(cluster.anchorId);
    const anchorRect = planRect(anchor);
    const minZ = anchorRect.maxZ + 1;
    return {
      ...cluster,
      offsetX: offsets.get(cluster.id),
      bounds: unionRects(cluster.blockIds.map((id) => planRect(byId.get(id)))),
      courtyard: {
        x: anchor.position[0],
        z: minZ + cluster.courtyardDepth / 2,
        width: cluster.courtyardWidth,
        depth: cluster.courtyardDepth,
        minZ,
        maxZ: minZ + cluster.courtyardDepth,
      },
    };
  });
  const buildingBounds = unionRects(clusters.map((cluster) => cluster.bounds));
  const site = {
    minX: buildingBounds.minX - 9,
    maxX: buildingBounds.maxX + 9,
    minZ: buildingBounds.minZ - 12,
    maxZ: buildingBounds.maxZ + 10,
  };
  const centralRoad = {
    centerX: 0,
    width: CENTRAL_ROAD_WIDTH,
    minX: -CENTRAL_ROAD_WIDTH / 2,
    maxX: CENTRAL_ROAD_WIDTH / 2,
    minZ: site.minZ - 6,
    maxZ: site.maxZ + 6,
    clearanceToBuildings: ROAD_TO_BUILDING_CLEARANCE,
    platformId: 'residence-continuous-platform',
    surfaceElevation: 0.06,
    flushWithPlatform: true,
    separateSurface: false,
    entrances: ['north', 'south'],
  };
  return { blocks, clusters, site, centralRoad };
}

const layout = createConnectedLayout();
export const RESIDENCE_BLOCKS = Object.freeze(layout.blocks.map((block) => Object.freeze(block)));
const SITE_LAYOUT = { ...layout, blocks: RESIDENCE_BLOCKS };

function disposeModel(root, buildings) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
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
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  root.clear();
  buildings.clear();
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
    dimensionalNote: '1–4 bloklarda AR width/depth saqlanadi; fasad va tom pavilionlari vizual. 5–8 width/depth AR emas: BR footprint maydonlari va aerial kompozitsiya asosidagi vizual interpretatsiya.',
    layoutDescription: '1–4-bloklar devorlari tegishgan yagona U/L-klaster; 5–8-bloklar ham devorlari tegishgan ikkinchi U/L-klaster. Har ikki guruh bitta uzluksiz foundation va perimeter ichida; 10 m markaziy avto yo‘l umumiy asfalt bilan bir sathda, zebra crossing va shared walkwaylar bilan bog‘langan.',
    visualStyle: 'white-facades-dark-vertical-bays-small-hip-roofs-black-asphalt-landscaped-spines',
    platformId: 'residence-continuous-platform',
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    canvasBackground: '#f7f8f6',
    connectedGroups: SITE_LAYOUT.clusters.map((cluster) => ({
      id: cluster.id,
      blockIds: cluster.blockIds,
      connection: 'touching-exterior-walls-zero-planned-gap',
      bounds: cluster.bounds,
    })),
    centralRoad: SITE_LAYOUT.centralRoad,
    visualFloorInterpretation: {
      blocks: ['5', '6', '7', '8'],
      floors: 5,
      block8BrTableFloorCount: 1,
      block8FloorCountConfirmed: false,
    },
  };

  const resources = createModelResources();
  const buildings = new Map();
  const siteModel = buildSite(resources, SITE_LAYOUT);
  root.add(siteModel);
  root.userData.platform = siteModel.userData.platform;
  root.userData.pedestrianCrossings = siteModel.userData.pedestrianCrossings;
  root.userData.sharedWalkways = siteModel.userData.sharedWalkways;
  for (const cluster of SITE_LAYOUT.clusters) {
    const clusterGroup = new THREE.Group();
    clusterGroup.name = `connected-cluster-${cluster.id}`;
    clusterGroup.userData = {
      type: 'connected-building-cluster',
      clusterId: cluster.id,
      blockIds: cluster.blockIds,
      connection: 'touching-exterior-walls-zero-planned-gap',
      planBounds: cluster.bounds,
    };
    for (const block of RESIDENCE_BLOCKS.filter((item) => item.clusterId === cluster.id)) {
      const building = buildBuilding(block, resources);
      buildings.set(block.id, building);
      clusterGroup.add(building);
    }
    root.add(clusterGroup);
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
  const residentialBounds = buildingBounds.clone().expandByVector(new THREE.Vector3(5, 0, 6));
  residentialBounds.min.y = 0;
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
      residentialCenter.y + span * 0.65,
      residentialCenter.z + span * 0.62,
    ],
    target: [residentialCenter.x, Math.max(4, residentialCenter.y * 0.58), residentialCenter.z + 2.5],
    fov: 40,
    near: 0.1,
    far: 800,
    fitRootBounds: false,
    fitBuildingBounds: false,
    fitResidentialBounds: true,
    boundsKey: 'residentialBounds',
    padding: 1.04,
    background: '#f7f8f6',
  };

  return {
    root,
    buildings,
    dispose: () => disposeModel(root, buildings),
  };
}

export default createResidenceModel;
