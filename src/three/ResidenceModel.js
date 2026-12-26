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
    clusterId: 'A', pdf: assetUrl('/documents/1-blok-AR.pdf'), drawings: drawingSet('1'),
    description: 'A qatorining 4-blok qarshisidagi bog‘lami; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '2', label: '2-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 490, dimensionsSource: 'AR', rotation: 0, mirrored: false,
    clusterId: 'A', pdf: assetUrl('/documents/2-blok-AR.pdf'), drawings: drawingSet('2'),
    description: 'A qatorida 1 va 3-bloklar orasidagi to‘g‘ri bog‘lam; AR gabariti 29.4 × 17.4 m, tipik qavatda 7 xonadon.',
  },
  {
    id: '3', label: '3-blok', width: 23, depth: 19.6, floors: 5, unitsPerFloor: 6,
    brFootprintAreaM2: 421, dimensionsSource: 'AR', rotation: 0, mirrored: false,
    clusterId: 'A', pdf: assetUrl('/documents/3-blok-AR.pdf'), drawings: drawingSet('3'),
    description: 'A qatorining 6-blok qarshisidagi yakuniy bog‘lami; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '4', label: '4-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: 7,
    brFootprintAreaM2: 485.6, brFootprintAreaDisplayM2: 485, dimensionsSource: 'AR',
    rotation: 0, mirrored: false, clusterId: 'B',
    pdf: assetUrl('/documents/4-blok-AR.pdf'), drawings: drawingSet('4'),
    description: 'B qatorining 1-blok qarshisidagi bog‘lami; AR gabariti 29.4 × 17.4 m, BR footprint maydoni 485.6/485 m².',
  },
  {
    id: '5', label: '5-blok', width: 29.4, depth: 17.4, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 485, dimensionsSource: 'visual-BR-area', visualVariantOf: '4', roofHeight: 2.8,
    rotation: 0, mirrored: false, clusterId: 'B', pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: 'B qatorida 4 va 6-bloklar orasidagi, 2-blok qarshisidagi hajm; BR footprint maydoni 485 m². Width/depth AR o‘lcham sifatida talqin qilinmaydi.',
  },
  {
    id: '6', label: '6-blok', width: 33.7, depth: 25.5, floors: 5, unitsPerFloor: null,
    brFootprintAreaM2: 749, dimensionsSource: 'visual-BR-area', roofHeight: 2.8,
    rotation: 0, mirrored: false, clusterId: 'B', pdf: sharedBrPdf, drawings: sharedBrDrawings(),
    description: 'B qatorining 3-blok qarshisidagi yakuniy hajmi; 749 m² BR maydoniga mos vizual interpretatsiya, AR gabarit emas.',
  },
];

const CLUSTER_DEFINITIONS = [
  { id: 'A', blockIds: ['1', '2', '3'], roadSide: 'left', courtyardWidth: 18, courtyardDepth: 28 },
  { id: 'B', blockIds: ['4', '5', '6'], roadSide: 'right', courtyardWidth: 22, courtyardDepth: 28 },
];

const OPPOSITE_PAIRS = [['1', '4'], ['2', '5'], ['3', '6']];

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

function createParallelRowsLayout() {
  const definitions = new Map(BLOCK_DEFINITIONS.map((block) => [block.id, block]));
  const pairByBlock = new Map();
  const totalDepth = OPPOSITE_PAIRS.reduce((total, [leftId, rightId]) => (
    total + Math.max(planSize(definitions.get(leftId)).depth, planSize(definitions.get(rightId)).depth)
  ), 0);
  let columnMinZ = -totalDepth / 2;
  const pairColumns = OPPOSITE_PAIRS.map(([leftBlockId, rightBlockId], index) => {
    const depth = Math.max(
      planSize(definitions.get(leftBlockId)).depth,
      planSize(definitions.get(rightBlockId)).depth,
    );
    const pair = {
      id: `pair-${leftBlockId}-${rightBlockId}`,
      index: index + 1,
      blockIds: [leftBlockId, rightBlockId],
      leftBlockId,
      rightBlockId,
      depth,
      minZ: columnMinZ,
      maxZ: columnMinZ + depth,
      centerZ: columnMinZ + depth / 2,
    };
    pairByBlock.set(leftBlockId, pair);
    pairByBlock.set(rightBlockId, pair);
    columnMinZ = pair.maxZ;
    return pair;
  });

  const connections = new Map(BLOCK_DEFINITIONS.map((block) => [block.id, []]));
  CLUSTER_DEFINITIONS.forEach((cluster) => {
    cluster.blockIds.forEach((id, index) => {
      if (index > 0) connections.get(id).push(cluster.blockIds[index - 1]);
      if (index < cluster.blockIds.length - 1) connections.get(id).push(cluster.blockIds[index + 1]);
    });
  });

  const blocks = BLOCK_DEFINITIONS.map((definition) => {
    const cluster = CLUSTER_DEFINITIONS.find((item) => item.id === definition.clusterId);
    const pair = pairByBlock.get(definition.id);
    const size = planSize(definition);
    const innerEdgeX = cluster.roadSide === 'left'
      ? -CENTRAL_ROAD_WIDTH / 2 - ROAD_TO_BUILDING_CLEARANCE
      : CENTRAL_ROAD_WIDTH / 2 + ROAD_TO_BUILDING_CLEARANCE;
    const x = cluster.roadSide === 'left'
      ? innerEdgeX - size.width / 2
      : innerEdgeX + size.width / 2;
    const oppositeBlockId = pair.blockIds.find((id) => id !== definition.id);
    const positioned = {
      ...definition,
      groupId: cluster.id,
      roadSide: cluster.roadSide,
      rowIndex: cluster.blockIds.indexOf(definition.id) + 1,
      oppositeBlockId,
      pairId: pair.id,
      pairIndex: pair.index,
      pairCenterZ: pair.centerZ,
      pairColumnDepth: pair.depth,
      pairColumnBounds: { minZ: pair.minZ, maxZ: pair.maxZ },
      position: [x, 0, pair.centerZ],
      connectedTo: connections.get(definition.id),
    };
    positioned.planBounds = planRect(positioned);
    return positioned;
  });
  const byId = new Map(blocks.map((block) => [block.id, block]));

  const rowConnections = [];
  CLUSTER_DEFINITIONS.forEach((cluster) => {
    for (let index = 0; index < cluster.blockIds.length - 1; index += 1) {
      const current = byId.get(cluster.blockIds[index]);
      const next = byId.get(cluster.blockIds[index + 1]);
      const currentRect = planRect(current);
      const nextRect = planRect(next);
      const gap = nextRect.minZ - currentRect.maxZ;
      if (gap < -1e-8) throw new Error(`Overlapping row blocks: ${current.id} and ${next.id}`);
      if (gap <= 1e-8) continue;
      const minX = Math.max(currentRect.minX, nextRect.minX);
      const maxX = Math.min(currentRect.maxX, nextRect.maxX);
      if (maxX <= minX) throw new Error(`No shared row frontage: ${current.id} and ${next.id}`);
      rowConnections.push({
        id: `row-${cluster.id}-link-${current.id}-${next.id}`,
        groupId: cluster.id,
        blockIds: [current.id, next.id],
        x: (minX + maxX) / 2,
        z: currentRect.maxZ + gap / 2,
        width: maxX - minX,
        depth: gap,
        minX,
        maxX,
        minZ: currentRect.maxZ,
        maxZ: nextRect.minZ,
        platformId: 'residence-continuous-platform',
      });
    }
  });

  const clusters = CLUSTER_DEFINITIONS.map((cluster) => {
    const bounds = unionRects(cluster.blockIds.map((id) => planRect(byId.get(id))));
    const x = cluster.roadSide === 'left'
      ? bounds.minX - 1.5 - cluster.courtyardWidth / 2
      : bounds.maxX + 1.5 + cluster.courtyardWidth / 2;
    return {
      ...cluster,
      groupId: cluster.id,
      rowAxis: 'Z',
      innerEdgeX: cluster.roadSide === 'left'
        ? -CENTRAL_ROAD_WIDTH / 2 - ROAD_TO_BUILDING_CLEARANCE
        : CENTRAL_ROAD_WIDTH / 2 + ROAD_TO_BUILDING_CLEARANCE,
      bounds,
      rowConnectionIds: rowConnections.filter((link) => link.groupId === cluster.id).map((link) => link.id),
      courtyard: {
        x,
        z: 0,
        width: cluster.courtyardWidth,
        depth: cluster.courtyardDepth,
        minZ: -cluster.courtyardDepth / 2,
        maxZ: cluster.courtyardDepth / 2,
      },
    };
  });
  const buildingBounds = unionRects(clusters.map((cluster) => cluster.bounds));
  const occupiedBounds = unionRects([
    ...clusters.map((cluster) => cluster.bounds),
    ...clusters.map(({ courtyard }) => ({
      minX: courtyard.x - courtyard.width / 2,
      maxX: courtyard.x + courtyard.width / 2,
      minZ: courtyard.minZ,
      maxZ: courtyard.maxZ,
    })),
  ]);
  const site = {
    minX: occupiedBounds.minX - 5,
    maxX: occupiedBounds.maxX + 5,
    minZ: Math.min(buildingBounds.minZ, occupiedBounds.minZ) - 12,
    maxZ: Math.max(buildingBounds.maxZ, occupiedBounds.maxZ) + 12,
  };
  const centralRoad = {
    centerX: 0,
    axis: 'Z',
    width: CENTRAL_ROAD_WIDTH,
    minX: -CENTRAL_ROAD_WIDTH / 2,
    maxX: CENTRAL_ROAD_WIDTH / 2,
    minZ: site.minZ - 6,
    maxZ: site.maxZ + 6,
    clearanceToBuildings: ROAD_TO_BUILDING_CLEARANCE,
    leftRowId: 'A',
    rightRowId: 'B',
    platformId: 'residence-continuous-platform',
    surfaceElevation: 0.06,
    flushWithPlatform: true,
    separateSurface: false,
    entrances: ['north', 'south'],
  };
  return { blocks, clusters, pairColumns, rowConnections, site, centralRoad };
}

const layout = createParallelRowsLayout();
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
    dimensionalNote: '1–4 bloklarda AR width/depth saqlanadi; fasad va tom pavilionlari vizual. 5–6 width/depth AR emas: BR footprint maydonlari va aerial kompozitsiya asosidagi vizual interpretatsiya.',
    layoutDescription: 'A qatorida 1–2–3-bloklar, B qatorida 4–5–6-bloklar Z bo‘ylab parallel va uzluksiz joylashadi. 1↔4, 2↔5, 3↔6 pair markazlari 10 m markaziy avto yo‘lning ikki tomonida teng Z koordinatada; depth farqlari umumiy infill linklar bilan ulanadi. Barcha hajmlar yagona platforma va perimeter ichida.',
    visualStyle: 'white-facades-dark-vertical-bays-small-hip-roofs-black-asphalt-landscaped-spines',
    blockCount: RESIDENCE_BLOCKS.length,
    groupCount: SITE_LAYOUT.clusters.length,
    blockIds: RESIDENCE_BLOCKS.map((block) => block.id),
    platformId: 'residence-continuous-platform',
    oneContinuousPlatform: true,
    platformCount: 1,
    sharedPerimeter: true,
    canvasBackground: '#f7f8f6',
    connectedGroups: SITE_LAYOUT.clusters.map((cluster) => ({
      id: cluster.id,
      groupId: cluster.id,
      blockIds: cluster.blockIds,
      roadSide: cluster.roadSide,
      rowAxis: 'Z',
      connection: 'continuous-zero-gap-row-with-shared-infill-links',
      bounds: cluster.bounds,
      rowConnectionIds: cluster.rowConnectionIds,
    })),
    oppositePairs: SITE_LAYOUT.pairColumns,
    rowConnections: SITE_LAYOUT.rowConnections,
    centralRoad: SITE_LAYOUT.centralRoad,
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
  root.userData.pedestrianCrossings = siteModel.userData.pedestrianCrossings;
  root.userData.sharedWalkways = siteModel.userData.sharedWalkways;
  for (const cluster of SITE_LAYOUT.clusters) {
    const clusterGroup = new THREE.Group();
    clusterGroup.name = `connected-cluster-${cluster.id}`;
    clusterGroup.userData = {
      type: 'connected-building-cluster',
      clusterId: cluster.id,
      groupId: cluster.id,
      blockIds: cluster.blockIds,
      roadSide: cluster.roadSide,
      rowAxis: 'Z',
      connection: 'continuous-zero-gap-row-with-shared-infill-links',
      planBounds: cluster.bounds,
      rowConnectionIds: cluster.rowConnectionIds,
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
