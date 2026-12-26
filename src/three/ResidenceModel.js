import * as THREE from 'three';
import { assetUrl } from '../utils/assets.js';
import { buildBuilding, buildSite, createModelResources, RESIDENCE_LEVELS } from './buildingParts.js';

const drawingSet = (id) => ({
  floor1: assetUrl(`/drawings/block-${id}-floor-1.png`),
  typical: assetUrl(`/drawings/block-${id}-typical.png`),
  facade: assetUrl(`/drawings/block-${id}-facade.png`),
  materials: assetUrl(`/drawings/block-${id}-materials.png`),
});

export const RESIDENCE_BLOCKS = Object.freeze([
  {
    id: '1',
    label: '1-blok',
    width: 23,
    depth: 19.6,
    floors: 5,
    unitsPerFloor: 6,
    pdf: assetUrl('/documents/1-blok-AR.pdf'),
    drawings: drawingSet('1'),
    position: [-28, 0, -19],
    rotation: Math.PI / 2,
    mirrored: false,
    description: 'Hovlaga qaragan shimoliy-g‘arbiy blok; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '2',
    label: '2-blok',
    width: 29.4,
    depth: 17.4,
    floors: 5,
    unitsPerFloor: 7,
    pdf: assetUrl('/documents/2-blok-AR.pdf'),
    drawings: drawingSet('2'),
    position: [-28, 0, 19],
    rotation: Math.PI / 2,
    mirrored: false,
    description: 'Hovlaga qaragan janubiy-g‘arbiy blok; AR gabariti 29.4 × 17.4 m, tipik qavatda 7 xonadon.',
  },
  {
    id: '3',
    label: '3-blok',
    width: 23,
    depth: 19.6,
    floors: 5,
    unitsPerFloor: 6,
    pdf: assetUrl('/documents/3-blok-AR.pdf'),
    drawings: drawingSet('3'),
    position: [28, 0, 19],
    rotation: -Math.PI / 2,
    mirrored: true,
    description: '1-blokning mirror varianti, janubiy-sharqiy blok; AR gabariti 23 × 19.6 m, tipik qavatda 6 xonadon.',
  },
  {
    id: '4',
    label: '4-blok',
    width: 29.4,
    depth: 17.4,
    floors: 5,
    unitsPerFloor: 7,
    pdf: assetUrl('/documents/4-blok-AR.pdf'),
    drawings: drawingSet('4'),
    position: [28, 0, -19],
    rotation: -Math.PI / 2,
    mirrored: false,
    description: 'Hovlaga qaragan shimoliy-sharqiy blok; AR gabariti 29.4 × 17.4 m, tipik qavatda 7 xonadon.',
  },
].map((block) => Object.freeze(block)));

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
    dimensionalNote: 'AR gabaritlar va balandlik belgilari asosiy hajmlarda qo‘llanadi; world layout, notch vertexlari, fasad mayda detallari va hip tom slope qiymatlari vizual interpretatsiya.',
  };

  const resources = createModelResources();
  const buildings = new Map();
  root.add(buildSite(resources));
  for (const block of RESIDENCE_BLOCKS) {
    const building = buildBuilding(block, resources);
    buildings.set(block.id, building);
    root.add(building);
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
  root.userData.heroView = {
    position: [105, 88, 118],
    target: [0, 5, 0],
    fov: 42,
    near: 0.1,
    far: 600,
    fitRootBounds: true,
    padding: 1.12,
  };

  return {
    root,
    buildings,
    dispose: () => disposeModel(root, buildings),
  };
}

export default createResidenceModel;
