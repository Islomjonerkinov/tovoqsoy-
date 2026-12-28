import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Box,
  Building2,
  Camera,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  Info,
  Layers,
  LoaderCircle,
  Maximize2,
  Minimize2,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createResidenceModel, loadOriginalResidenceModel, RESIDENCE_BLOCKS } from '../three/ResidenceModel';
import { assetUrl } from '../utils/assets';
import ResidenceChess from './ResidenceChess';
import ResidenceVisual from './ResidenceVisual';
import './residence3D.css';

const SHARED_BR_PDF = assetUrl('/documents/1-albom-BR.pdf');
const SHARED_BR_MASTERPLAN = assetUrl('/drawings/masterplan.png');
const BR_FOOTPRINT_AREAS = Object.freeze({ 5: 485, 6: 749 });
const COURTYARD_LAYOUT_LABEL = '6 BLOK · YAGONA HOVLI';
const COURTYARD_LAYOUT_DESCRIPTION = '1–6 bino yagona platforma va ochiq hovli, parking-landshaft bilan';

const REFERENCE_IMAGES = [
  {
    src: assetUrl('/images/residence-aerial-hd.jpg'),
    label: 'Aerial',
    title: 'Umumiy me’moriy kompozitsiya',
    description: 'Chap va o‘ng L massalar hamda orqa uzun bino yagona ochiq hovlini o‘raydi; markazda parking, yashil piyodalar yo‘li va oldingi katta gazon bor.',
  },
  {
    src: assetUrl('/images/residence-exterior.jpg'),
    label: 'Fasad',
    title: 'Premium fasad detallari',
    description: 'Vertikal oq ramkalar, baland oynalar va to‘q akcentlar.',
  },
  {
    src: assetUrl('/images/residence-courtyard.jpg'),
    label: 'Hovli',
    title: 'Ichki hovli muhiti',
    description: 'Piyodalar yo‘laklari, yashil maydonlar va dam olish zonalar.',
  },
];

const CAMERA_PRESETS = [
  { id: 'aerial', label: 'Aerial' },
  { id: 'courtyard', label: 'Hovli' },
  { id: 'facade', label: 'Fasad' },
  { id: 'perspective', label: '3D' },
];
const TAB_IDS = ['3d', 'visual', 'reference', 'chess'];

function getBlockKey(block) {
  return String(block?.id ?? block?.blockId ?? block?.number ?? '');
}

function getBlockNumber(block) {
  return getBlockKey(block).match(/\d+/)?.[0] || getBlockKey(block);
}

function getBlockName(block) {
  return block?.name || block?.title || block?.label || `${getBlockNumber(block)}-blok`;
}

function getBlockDimension(block, axis) {
  const dimensions = block?.dimensions || block?.size || {};
  return block?.[axis] ?? dimensions?.[axis] ?? dimensions?.[axis === 'width' ? 0 : 1];
}

function getTypicalUnits(block) {
  return block?.typicalUnits
    ?? block?.unitsPerFloor
    ?? block?.unitsPerTypicalFloor
    ?? block?.typicalFloorUnits
    ?? block?.apartmentsPerFloor
    ?? '—';
}

function hasArSource(block) {
  return ['1', '2', '3', '4'].includes(getBlockNumber(block));
}

function getFootprintArea(block) {
  const configured = block?.brFootprintAreaM2
    ?? block?.footprintArea
    ?? block?.brFootprintArea
    ?? block?.footprint
    ?? block?.brFootprint
    ?? block?.areas?.footprint
    ?? block?.br?.footprintArea
    ?? block?.br?.footprint;
  const value = typeof configured === 'object' ? configured?.area ?? configured?.value : configured;
  const numericValue = typeof value === 'string' ? Number(value.replace(',', '.')) : value;
  if (Number.isFinite(numericValue)) return numericValue;
  return BR_FOOTPRINT_AREAS[Number(getBlockNumber(block))] ?? null;
}

function getMasterplanPath(block) {
  const source = block?.brMasterplan
    ?? block?.masterplan
    ?? block?.masterplanPath
    ?? block?.br?.masterplan
    ?? block?.sharedBR?.masterplan;
  if (typeof source === 'string') return source;
  return source?.src || source?.path || source?.url || SHARED_BR_MASTERPLAN;
}

function getPdfPath(block, drawings = []) {
  if (!block) return SHARED_BR_PDF;
  const isAr = hasArSource(block);
  const explicitPath = isAr
    ? block.pdf || block.pdfPath || block.arPdf || block.drawingPdf
    : block.brPdf || block.sharedBrPdf || block.sharedBRPdf || block.sharedPdf || block.br?.pdf || block.sharedBR?.pdf || block.pdf;
  if (explicitPath) return explicitPath;
  const drawingPdf = drawings.find((drawing) => /\.pdf(?:$|[?#])/i.test(drawing.src));
  if (drawingPdf) return drawingPdf.src;
  const number = getBlockNumber(block);
  return isAr && number ? assetUrl(`/documents/${number}-blok-AR.pdf`) : SHARED_BR_PDF;
}

function getBlockDrawings(block) {
  const isAr = hasArSource(block);
  const source = isAr
    ? block?.drawings ?? block?.drawingPaths ?? block?.arDrawings ?? block?.drawingsAR ?? block?.drawing ?? []
    : block?.brDrawings ?? block?.sharedDrawings ?? block?.br?.drawings ?? block?.sharedBR?.drawings ?? block?.drawings ?? block?.drawing ?? [];
  const flattened = Array.isArray(source) ? source.flat(Infinity) : [source];

  return flattened.flatMap((entry, index) => {
    if (!entry) return [];
    if (typeof entry === 'object' && !entry.src && !entry.path && !entry.url) {
      const labels = {
        floor1: '1-qavat',
        typical: 'Tipik qavat',
        facade: 'Fasad',
        facadeReference: 'BR fasad referensi',
        materials: 'Materiallar',
        masterplan: 'BR umumiy reja',
        plan: 'BR umumiy reja',
        brPlan: 'BR umumiy reja',
      };
      return Object.entries(entry).flatMap(([key, value]) => {
        if (typeof value === 'string') return [{ src: value, label: labels[key] || key }];
        if (!value || typeof value !== 'object') return [];
        const src = value.src || value.path || value.url;
        return src ? [{ src, label: value.label || labels[key] || key }] : [];
      });
    }
    const src = typeof entry === 'string' ? entry : entry.src || entry.path || entry.url;
    if (!src) return [];
    const fallbackLabel = isAr ? `${index + 1}-chizma` : flattened.length === 1 ? 'BR umumiy reja' : `BR reja ${index + 1}`;
    return [{
      src,
      label: typeof entry === 'object' && entry.label ? entry.label : fallbackLabel,
    }];
  }).filter((drawing, index, drawings) => drawings.findIndex((item) => item.src === drawing.src) === index);
}

function readObjectBlockId(object) {
  const value = object?.userData?.blockId
    ?? object?.userData?.buildingId
    ?? object?.userData?.blockID
    ?? object?.userData?.block?.id;
  return value === undefined || value === null ? null : String(value);
}

function findBlockGroup(root, blockId) {
  if (!root || blockId === null || blockId === undefined) return null;
  const key = String(blockId);
  let result = null;
  root.traverse((object) => {
    if (!result && readObjectBlockId(object) === key) result = object;
  });
  return result;
}

function getBuildingsBounds(root) {
  const bounds = new THREE.Box3();
  let found = false;
  RESIDENCE_BLOCKS.forEach((block) => {
    const group = findBlockGroup(root, getBlockKey(block));
    if (!group) return;
    bounds.union(new THREE.Box3().setFromObject(group));
    found = true;
  });
  return found ? bounds : new THREE.Box3().setFromObject(root);
}

function getResidentialBounds(root) {
  const metadata = root?.userData?.residentialBounds ?? root?.userData?.buildingBounds;
  if (metadata?.isBox3) return metadata.clone();
  if (!metadata?.min || !metadata?.max) return null;
  const min = Array.isArray(metadata.min)
    ? new THREE.Vector3().fromArray(metadata.min)
    : metadata.min?.isVector3 ? metadata.min.clone() : null;
  const max = Array.isArray(metadata.max)
    ? new THREE.Vector3().fromArray(metadata.max)
    : metadata.max?.isVector3 ? metadata.max.clone() : null;
  return min && max ? new THREE.Box3(min, max) : null;
}

function fitBoundsToCamera(bounds, target, offset, camera, padding) {
  const direction = offset.clone().normalize();
  const forward = direction.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  const verticalTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
  const horizontalTangent = verticalTangent * camera.aspect;
  let distance = 1;

  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const point = new THREE.Vector3(x, y, z).sub(target);
        const projectedWidth = Math.abs(point.dot(right)) / Math.max(horizontalTangent, 0.001);
        const projectedHeight = Math.abs(point.dot(up)) / Math.max(verticalTangent, 0.001);
        distance = Math.max(distance, point.dot(direction) + Math.max(projectedWidth, projectedHeight) * padding);
      }
    }
  }

  return direction.multiplyScalar(distance);
}

function getCameraPose(preset, bounds, camera, heroView) {
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.z, 45);
  const target = center.clone();
  target.y = Math.max(4, center.y * 0.65);
  const position = center.clone();
  const hasHeroPosition = Array.isArray(heroView?.position) && heroView.position.length === 3;
  const hasHeroTarget = Array.isArray(heroView?.target) && heroView.target.length === 3;

  switch (preset) {
    case 'courtyard':
      position.add(new THREE.Vector3(span * 0.04, Math.max(10, size.y * 0.7), span * 0.52));
      target.y = Math.max(3, center.y * 0.42);
      break;
    case 'facade':
      position.add(new THREE.Vector3(span * 0.03, Math.max(10, size.y * 0.55), span * 1.02));
      target.y = Math.max(5, center.y * 0.62);
      break;
    case 'perspective':
      position.add(new THREE.Vector3(span * 0.7, span * 0.43, span * 0.74));
      break;
    case 'aerial':
    default:
      if (hasHeroTarget) target.fromArray(heroView.target);
      if (hasHeroPosition) position.fromArray(heroView.position);
      else position.add(new THREE.Vector3(span * 0.62, span * 0.78, span * 0.72));
      break;
  }

  const offset = position.sub(target);
  const preserveHeroPosition = preset === 'aerial' && heroView?.preservePosition && hasHeroPosition;
  if (camera && preset !== 'courtyard' && !preserveHeroPosition) {
    const padding = preset === 'aerial'
      ? THREE.MathUtils.clamp((Number(heroView?.padding) || 1.02) * 0.98, 0.98, 1.03)
      : 1.04;
    offset.copy(fitBoundsToCamera(bounds, target, offset, camera, padding));
  }

  return { position: target.clone().add(offset), target };
}

function disposeScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();

  scene.traverse((object) => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
      objectMaterials.forEach((material) => materials.add(material));
    }
    if (object.shadow?.dispose) object.shadow.dispose();
  });

  materials.forEach((material) => {
    Object.values(material).forEach((value) => {
      if (value?.isTexture) textures.add(value);
    });
  });
  textures.forEach((texture) => texture.dispose());
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

function disposeRenderPipeline(pipeline) {
  if (!pipeline) return;
  pipeline.ssaoPass?.ssaoMaterial?.dispose();
  pipeline.ssaoPass?.noiseTexture?.dispose();
  pipeline.renderPass?.dispose();
  pipeline.ssaoPass?.dispose();
  pipeline.outputPass?.dispose();
  pipeline.composer?.dispose();
}

function createRenderPipeline(renderer, scene, camera) {
  const context = renderer.getContext();
  const isWebGL2 = renderer.capabilities.isWebGL2
    && typeof WebGL2RenderingContext !== 'undefined'
    && context instanceof WebGL2RenderingContext;
  if (!isWebGL2 || context.isContextLost() || !renderer.extensions.has('EXT_color_buffer_float')) return null;

  const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: Math.min(4, renderer.capabilities.maxSamples || 0),
  });
  renderTarget.texture.name = 'TOVOQSOY high-fidelity color';
  const pipeline = {
    composer: null,
    renderPass: null,
    ssaoPass: null,
    outputPass: null,
  };

  try {
    pipeline.composer = new EffectComposer(renderer, renderTarget);
    pipeline.renderPass = new RenderPass(scene, camera);
    pipeline.ssaoPass = new SSAOPass(scene, camera, 1, 1, 24);
    pipeline.ssaoPass.kernelRadius = 4.2;
    pipeline.ssaoPass.minDistance = 0.00035;
    pipeline.ssaoPass.maxDistance = 0.006;
    pipeline.outputPass = new OutputPass();
    pipeline.composer.addPass(pipeline.renderPass);
    pipeline.composer.addPass(pipeline.ssaoPass);
    pipeline.composer.addPass(pipeline.outputPass);
    return pipeline;
  } catch (error) {
    disposeRenderPipeline(pipeline);
    if (!pipeline.composer) renderTarget.dispose();
    console.warn('TOVOQSOY SSAO pipeline unavailable; using direct ACES rendering.', error);
    return null;
  }
}

function downloadGlb(data, fileName) {
  const blob = new Blob([data], { type: 'model/gltf-binary' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatMetric(value) {
  return typeof value === 'number' ? value.toLocaleString('uz-UZ', { maximumFractionDigits: 1 }) : value;
}

export default function Residence3D({ showToast, onOpenShowroom, focus = false, onToggleFocus }) {
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const modelRootRef = useRef(null);
  const boundsRef = useRef(null);
  const heroViewRef = useRef(null);
  const resizeRef = useRef(null);
  const resumeRenderingRef = useRef(null);
  const cameraTweenRef = useRef(null);
  const activeTabRef = useRef('3d');
  const reducedMotionRef = useRef(false);
  const hoveredIdRef = useRef(null);
  const drawingDialogRef = useRef(null);
  const localToastTimerRef = useRef(null);
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [sourceMode, setSourceMode] = useState('procedural');
  const [glbLoadStatus, setGlbLoadStatus] = useState('loading');
  const [glbBlocks, setGlbBlocks] = useState([]);
  const [modelRevision, setModelRevision] = useState(0);
  const [selectedId, setSelectedId] = useState('1');
  const [hoveredId, setHoveredId] = useState(null);
  const [activePreset, setActivePreset] = useState('aerial');
  const [activeTab, setActiveTab] = useState('3d');
  const [referenceIndex, setReferenceIndex] = useState(0);
  const [autoRotate, setAutoRotate] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() => (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ));
  const [exporting, setExporting] = useState(null);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const [drawingIndex, setDrawingIndex] = useState(0);
  const [localNotice, setLocalNotice] = useState('');
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const drawingTitleId = useId();

  const isExpanded = focus || isNativeFullscreen;
  const isGlbMode = activeTab === '3d' && sourceMode === 'glb';
  const availableBlocks = useMemo(() => (
    isGlbMode ? glbBlocks : RESIDENCE_BLOCKS
  ), [isGlbMode, glbBlocks]);
  const selectedBlock = useMemo(() => (
    availableBlocks.find((block) => getBlockKey(block) === String(selectedId)) || null
  ), [availableBlocks, selectedId]);
  const hoveredBlock = useMemo(() => (
    availableBlocks.find((block) => getBlockKey(block) === String(hoveredId)) || null
  ), [availableBlocks, hoveredId]);
  const selectedDrawings = useMemo(() => {
    if (!selectedBlock) return [];
    const drawings = getBlockDrawings(selectedBlock);
    if (drawings.length) return drawings;
    return hasArSource(selectedBlock)
      ? [{ src: getPdfPath(selectedBlock), label: 'AR chizma' }]
      : [{ src: getMasterplanPath(selectedBlock), label: 'BR umumiy reja' }];
  }, [selectedBlock]);
  const selectedPdf = useMemo(() => getPdfPath(selectedBlock, selectedDrawings), [selectedBlock, selectedDrawings]);
  const referenceImage = REFERENCE_IMAGES[referenceIndex];
  const activeDrawing = selectedDrawings[drawingIndex] || selectedDrawings[0];

  const notify = useCallback((message) => {
    if (typeof showToast === 'function') {
      showToast(message);
      return;
    }
    window.clearTimeout(localToastTimerRef.current);
    setLocalNotice(message);
    localToastTimerRef.current = window.setTimeout(() => setLocalNotice(''), 4000);
  }, [showToast]);

  const updateHovered = useCallback((blockId) => {
    if (hoveredIdRef.current === blockId) return;
    hoveredIdRef.current = blockId;
    setHoveredId(blockId);
  }, []);

  const selectBlock = useCallback((blockId) => {
    setSelectedId(String(blockId));
    setDrawingOpen(false);
    const root = modelRootRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (root?.userData?.sourceMode !== 'glb' || !camera || !controls) return;
    const group = findBlockGroup(root, blockId);
    if (!group) return;
    const bounds = new THREE.Box3().setFromObject(group);
    if (bounds.isEmpty()) return;
    const target = bounds.getCenter(new THREE.Vector3());
    const offset = camera.position.clone().sub(controls.target);
    if (offset.lengthSq() < 0.001) offset.set(1, 0.8, 1);
    offset.copy(fitBoundsToCamera(bounds, target, offset, camera, 1.22));
    const pose = { position: target.clone().add(offset), target };
    setActivePreset(null);
    setAutoRotate(false);
    if (reducedMotionRef.current) {
      cameraTweenRef.current = null;
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      controls.update();
    } else {
      cameraTweenRef.current = pose;
    }
  }, []);

  const selectChessBlock = useCallback((blockId) => {
    setSelectedId(String(blockId));
  }, []);

  const applyPreset = useCallback((preset) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const bounds = boundsRef.current;
    if (!camera || !controls || !bounds) return;
    const pose = getCameraPose(preset, bounds, camera, heroViewRef.current);
    setActivePreset(preset);
    setAutoRotate(false);
    if (reducedMotionRef.current) {
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      controls.update();
      cameraTweenRef.current = null;
    } else {
      cameraTweenRef.current = pose;
    }
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (document.fullscreenElement === stage) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        console.warn('TOVOQSOY fullscreen exit failed.', error);
      }
      if (focus) onToggleFocus?.();
      return;
    }
    if (focus) {
      onToggleFocus?.();
      return;
    }
    onToggleFocus?.();
    if (typeof stage.requestFullscreen !== 'function') return;
    try {
      await stage.requestFullscreen();
    } catch {}
  }, [focus, onToggleFocus]);

  useEffect(() => {
    const stage = stageRef.current;
    let resizeFrame = 0;
    const handleFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(stage && document.fullscreenElement === stage));
      window.cancelAnimationFrame(resizeFrame);
      resizeFrame = window.requestAnimationFrame(() => resizeRef.current?.());
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    handleFullscreenChange();
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.cancelAnimationFrame(resizeFrame);
      if (stage && document.fullscreenElement === stage && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!focus || drawingOpen) return undefined;
    let escapeTimer = 0;
    const handleDocumentKeyDown = (event) => {
      if (event.key !== 'Escape' || escapeTimer) return;
      escapeTimer = window.setTimeout(() => {
        escapeTimer = 0;
        if (!document.fullscreenElement) onToggleFocus?.();
      }, 0);
    };
    document.addEventListener('keydown', handleDocumentKeyDown);
    return () => {
      document.removeEventListener('keydown', handleDocumentKeyDown);
      window.clearTimeout(escapeTimer);
    };
  }, [focus, drawingOpen, onToggleFocus]);

  useEffect(() => {
    activeTabRef.current = activeTab;
    if (activeTab === '3d') resumeRenderingRef.current?.();
  }, [activeTab]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
    if (reducedMotion) setAutoRotate(false);
  }, [reducedMotion]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReducedMotion(event.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => () => window.clearTimeout(localToastTimerRef.current), []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate && activeTab === '3d' && status === 'ready' && !reducedMotion;
    }
  }, [autoRotate, activeTab, status, reducedMotion]);

  useEffect(() => {
    resizeRef.current?.();
  }, [focus]);

  useEffect(() => {
    if (activeTab !== '3d') return undefined;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return undefined;
    setStatus('loading');
    setErrorMessage('');
    setSourceMode('procedural');
    setGlbLoadStatus('loading');
    setGlbBlocks([]);

    let renderer;
    let controls;
    let scene;
    let environmentTarget;
    let renderPipeline;
    let createdModel;
    let proceduralRoot;
    let originalModel;
    let disposeCreatedModel;
    let pickTargets = [];
    let animationFrame = 0;
    let resizeObserver;
    let disposed = false;
    let contextAvailable = true;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerStart = null;

    const disablePostProcessing = (error) => {
      if (error) console.warn('TOVOQSOY SSAO disabled; continuing with direct ACES rendering.', error);
      if (scene) scene.overrideMaterial = null;
      if (renderer) {
        renderer.autoClear = true;
        renderer.setClearColor('#f3f5f6', 1);
        renderer.setRenderTarget(null);
      }
      disposeRenderPipeline(renderPipeline);
      renderPipeline = null;
    };

    const rebuildEnvironment = () => {
      if (!renderer || !scene) return;
      environmentTarget?.dispose();
      environmentTarget = null;
      scene.environment = null;
      let generator;
      let room;
      try {
        generator = new THREE.PMREMGenerator(renderer);
        room = new RoomEnvironment();
        environmentTarget = generator.fromScene(room, 0.035);
        scene.environment = environmentTarget.texture;
        scene.environmentIntensity = 0.72;
        scene.environmentRotation.set(0, Math.PI * 0.18, 0);
      } catch (error) {
        console.warn('TOVOQSOY environment lighting unavailable; using studio lights only.', error);
        scene.environment = null;
      } finally {
        room?.dispose();
        generator?.dispose();
      }
    };

    const renderScene = () => {
      if (!renderer || renderer.getContext().isContextLost()) return;
      if (renderPipeline) {
        try {
          renderPipeline.composer.render();
          return;
        } catch (error) {
          disablePostProcessing(error);
        }
      }
      renderer.setRenderTarget(null);
      renderer.render(scene, cameraRef.current);
    };

    const updateHoverCursor = (blockId) => {
      updateHovered(blockId);
      canvas.style.cursor = blockId ? 'pointer' : 'grab';
    };

    const raycastBuilding = (event) => {
      const root = modelRootRef.current;
      if (!root) return null;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, cameraRef.current);
      const hits = raycaster.intersectObjects(pickTargets.length ? pickTargets : root.children, true);
      for (const hit of hits) {
        let object = hit.object;
        while (object && object !== root) {
          const blockId = readObjectBlockId(object);
          if (blockId !== null && pickTargets.includes(object)) return blockId;
          object = object.parent;
        }
      }
      return null;
    };

    const handlePointerDown = (event) => {
      if (event.button !== 0) return;
      pointerStart = { x: event.clientX, y: event.clientY };
      canvas.style.cursor = 'grabbing';
    };

    const handlePointerMove = (event) => {
      if (event.buttons) {
        updateHoverCursor(null);
        canvas.style.cursor = 'grabbing';
        return;
      }
      updateHoverCursor(raycastBuilding(event));
    };

    const handlePointerUp = (event) => {
      if (event.button !== 0) return;
      const distance = pointerStart ? Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) : Infinity;
      pointerStart = null;
      const blockId = raycastBuilding(event);
      updateHoverCursor(blockId);
      if (distance <= 5 && blockId !== null) selectBlock(blockId);
    };

    const handlePointerLeave = () => {
      pointerStart = null;
      updateHoverCursor(null);
    };

    const handleContextLost = (event) => {
      event.preventDefault();
      contextAvailable = false;
      window.cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      setErrorMessage('WebGL aloqasi uzildi. HD renderlarni ko‘rishingiz yoki sahifani qayta yuklab, 3D maketni tiklashingiz mumkin.');
      setStatus('error');
    };

    const handleContextRestored = () => {
      contextAvailable = true;
      rebuildEnvironment();
      resizeRef.current?.();
      if (renderer) renderer.shadowMap.needsUpdate = true;
      setErrorMessage('');
      setStatus('ready');
      resumeRenderingRef.current?.();
    };

    const handleControlStart = () => {
      cameraTweenRef.current = null;
      setActivePreset(null);
    };

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor('#f3f5f6', 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;

      scene = new THREE.Scene();
      scene.background = new THREE.Color('#f3f5f6');
      scene.fog = new THREE.Fog('#f3f5f6', 150, 340);
      sceneRef.current = scene;
      rebuildEnvironment();

      const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 600);
      cameraRef.current = camera;

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.enablePan = true;
      controls.enableZoom = true;
      controls.minDistance = 12;
      controls.maxDistance = 210;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI / 2.06;
      controls.autoRotateSpeed = 0.55;
      controls.autoRotate = autoRotate && !reducedMotionRef.current;
      controls.addEventListener('start', handleControlStart);
      controlsRef.current = controls;

      const hemisphere = new THREE.HemisphereLight(0xf4f8ff, 0xaab39f, 1.25);
      scene.add(hemisphere);
      const sun = new THREE.DirectionalLight(0xfff8ed, 3.1);
      sun.position.set(-62, 108, 76);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -82;
      sun.shadow.camera.right = 82;
      sun.shadow.camera.top = 82;
      sun.shadow.camera.bottom = -82;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 360;
      sun.shadow.bias = -0.00018;
      sun.shadow.normalBias = 0.02;
      scene.add(sun);
      scene.add(sun.target);
      const fill = new THREE.DirectionalLight(0xe8f2ff, 0.9);
      fill.position.set(68, 48, -52);
      scene.add(fill);
      const frontFill = new THREE.DirectionalLight(0xffffff, 0.38);
      frontFill.position.set(24, 30, 86);
      scene.add(frontFill);

      createdModel = createResidenceModel();
      const root = createdModel?.isObject3D
        ? createdModel
        : createdModel?.root || createdModel?.group || createdModel?.scene || createdModel?.model;
      if (!root?.isObject3D) throw new Error('Residence model did not return a THREE.Object3D root.');
      proceduralRoot = root;
      disposeCreatedModel = typeof createdModel?.dispose === 'function' ? createdModel.dispose : null;
      modelRootRef.current = root;
      scene.add(root);
      pickTargets = RESIDENCE_BLOCKS.map((block) => findBlockGroup(root, getBlockKey(block))).filter(Boolean);

      const updateModelMetrics = (nextRoot) => {
        nextRoot.updateWorldMatrix(true, true);
        const nextBounds = getResidentialBounds(nextRoot) || getBuildingsBounds(nextRoot);
        const nextHeroView = nextRoot.userData?.heroView ?? null;
        boundsRef.current = nextBounds;
        heroViewRef.current = nextHeroView;
        const modelSize = nextBounds.getSize(new THREE.Vector3());
        const modelCenter = nextBounds.getCenter(new THREE.Vector3());
        const modelDiameter = Math.max(modelSize.length(), 45);
        const shadowSpan = Math.max(modelSize.x, modelSize.z) * 0.72;
        sun.target.position.set(modelCenter.x, modelCenter.y, modelCenter.z);
        sun.position.copy(sun.target.position).add(
          new THREE.Vector3(-0.58, 0.96, 0.72).normalize().multiplyScalar(modelDiameter * 1.25),
        );
        sun.shadow.camera.left = -shadowSpan;
        sun.shadow.camera.right = shadowSpan;
        sun.shadow.camera.top = shadowSpan;
        sun.shadow.camera.bottom = -shadowSpan;
        sun.shadow.camera.far = modelDiameter * 3;
        sun.shadow.camera.updateProjectionMatrix();
        controls.minDistance = Math.max(1, modelDiameter * 0.025);
        controls.maxDistance = Math.max(210, modelDiameter * 4);
        if (Number.isFinite(nextHeroView?.fov)) camera.fov = nextHeroView.fov;
        if (Number.isFinite(nextHeroView?.near)) camera.near = nextHeroView.near;
        camera.far = Math.max(Number.isFinite(nextHeroView?.far) ? nextHeroView.far : 600, modelDiameter * 8);
        scene.fog.near = Math.max(150, modelDiameter * 1.4);
        scene.fog.far = Math.max(340, modelDiameter * 4.5);
        camera.updateProjectionMatrix();
        return { bounds: nextBounds, heroView: nextHeroView };
      };
      const { bounds, heroView } = updateModelMetrics(root);

      const resize = () => {
        if (disposed) return;
        const { width, height } = stage.getBoundingClientRect();
        if (!width || !height) return;
        const displayWidth = Math.max(1, Math.round(width));
        const displayHeight = Math.max(1, Math.round(height));
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        if (renderer.getPixelRatio() !== pixelRatio) renderer.setPixelRatio(pixelRatio);
        renderer.setSize(displayWidth, displayHeight, false);
        camera.aspect = displayWidth / displayHeight;
        camera.updateProjectionMatrix();
        if (renderPipeline) {
          try {
            renderPipeline.composer.setPixelRatio(pixelRatio);
            renderPipeline.composer.setSize(displayWidth, displayHeight);
            const aoPixelRatio = Math.min(pixelRatio, 1.25);
            renderPipeline.ssaoPass.setSize(
              Math.max(1, Math.round(displayWidth * aoPixelRatio)),
              Math.max(1, Math.round(displayHeight * aoPixelRatio)),
            );
          } catch (error) {
            disablePostProcessing(error);
          }
        }
      };
      resizeRef.current = resize;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
      }
      window.addEventListener('resize', resize);
      resize();
      const initialPose = getCameraPose('aerial', bounds, camera, heroView);
      camera.position.copy(initialPose.position);
      controls.target.copy(initialPose.target);
      controls.update();
      renderPipeline = createRenderPipeline(renderer, scene, camera);
      resize();
      renderer.shadowMap.needsUpdate = true;

      canvas.addEventListener('pointerdown', handlePointerDown);
      canvas.addEventListener('pointermove', handlePointerMove);
      canvas.addEventListener('pointerup', handlePointerUp);
      canvas.addEventListener('pointercancel', handlePointerLeave);
      canvas.addEventListener('pointerleave', handlePointerLeave);
      canvas.addEventListener('webglcontextlost', handleContextLost);
      canvas.addEventListener('webglcontextrestored', handleContextRestored);

      const animate = () => {
        animationFrame = 0;
        if (disposed || !contextAvailable || activeTabRef.current !== '3d') return;
        const tween = cameraTweenRef.current;
        if (tween) {
          camera.position.lerp(tween.position, 0.085);
          controls.target.lerp(tween.target, 0.085);
          if (camera.position.distanceTo(tween.position) < 0.035 && controls.target.distanceTo(tween.target) < 0.035) {
            camera.position.copy(tween.position);
            controls.target.copy(tween.target);
            cameraTweenRef.current = null;
          }
        }
        controls.update();
        renderScene();
        animationFrame = window.requestAnimationFrame(animate);
      };
      resumeRenderingRef.current = () => {
        if (disposed || !contextAvailable || activeTabRef.current !== '3d' || animationFrame) return;
        animationFrame = window.requestAnimationFrame(animate);
      };
      renderScene();
      setStatus('ready');
      setModelRevision((revision) => revision + 1);
      resumeRenderingRef.current();

      loadOriginalResidenceModel()
        .then((loadedModel) => {
          if (disposed) {
            loadedModel.dispose();
            return;
          }
          originalModel = loadedModel;
          try {
            const glbRoot = loadedModel.root;
            scene.add(glbRoot);
            modelRootRef.current = glbRoot;
            const nextMetrics = updateModelMetrics(glbRoot);
            pickTargets = loadedModel.blocks
              .map((block) => findBlockGroup(glbRoot, getBlockKey(block)))
              .filter(Boolean);
            const nextPose = getCameraPose('aerial', nextMetrics.bounds, camera, nextMetrics.heroView);
            cameraTweenRef.current = null;
            camera.position.copy(nextPose.position);
            controls.target.copy(nextPose.target);
            controls.update();
            scene.remove(proceduralRoot);
            renderer.shadowMap.needsUpdate = true;
            updateHovered(null);
            setAutoRotate(false);
            setActivePreset('aerial');
            setGlbBlocks(loadedModel.blocks);
            setSelectedId((current) => (
              loadedModel.blocks.some((block) => getBlockKey(block) === String(current)) ? current : '1'
            ));
            setSourceMode('glb');
            setGlbLoadStatus('ready');
            setModelRevision((revision) => revision + 1);
            renderScene();
          } catch (error) {
            scene.remove(loadedModel.root);
            loadedModel.dispose();
            originalModel = null;
            if (!proceduralRoot.parent) scene.add(proceduralRoot);
            modelRootRef.current = proceduralRoot;
            pickTargets = RESIDENCE_BLOCKS.map((block) => findBlockGroup(proceduralRoot, getBlockKey(block))).filter(Boolean);
            updateModelMetrics(proceduralRoot);
            throw error;
          }
        })
        .catch((error) => {
          if (disposed) return;
          console.warn('TOVOQSOY original GLB could not be loaded; procedural fallback remains active.', error);
          setGlbLoadStatus('error');
          setSourceMode('procedural');
          setGlbBlocks([]);
          setModelRevision((revision) => revision + 1);
        });
    } catch (error) {
      console.error('TOVOQSOY WebGL viewer initialization failed:', error);
      setErrorMessage('WebGL ishga tushmadi. Brauzerda hardware acceleration yoqilganini tekshiring; loyihani HD renderlarda ko‘rishda davom etishingiz mumkin.');
      setStatus('error');
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver?.disconnect();
      if (resizeRef.current) window.removeEventListener('resize', resizeRef.current);
      resizeRef.current = null;
      resumeRenderingRef.current = null;
      if (controls) {
        controls.removeEventListener('start', handleControlStart);
        controls.dispose();
      }
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerLeave);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      if (proceduralRoot) {
        scene?.remove(proceduralRoot);
        if (disposeCreatedModel) disposeCreatedModel();
        else {
          disposeScene(proceduralRoot);
          proceduralRoot.clear();
        }
      }
      if (originalModel) {
        scene?.remove(originalModel.root);
        originalModel.dispose();
        originalModel = null;
      }
      disablePostProcessing();
      if (scene) {
        scene.environment = null;
        disposeScene(scene);
      }
      environmentTarget?.dispose();
      environmentTarget = null;
      if (renderer) {
        renderer.renderLists.dispose();
        renderer.dispose();
      }
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      modelRootRef.current = null;
      boundsRef.current = null;
      heroViewRef.current = null;
      cameraTweenRef.current = null;
      pickTargets = [];
    };
  }, [activeTab, selectBlock, updateHovered]);

  useEffect(() => {
    const scene = sceneRef.current;
    const root = modelRootRef.current;
    if (!scene || !root || status !== 'ready' || selectedId === null) return undefined;
    const group = findBlockGroup(root, selectedId);
    if (!group) return undefined;
    const helper = new THREE.BoxHelper(group, 0x15966f);
    helper.material.transparent = true;
    helper.material.opacity = 0.82;
    helper.material.depthTest = false;
    helper.renderOrder = 4;
    scene.add(helper);
    return () => {
      scene.remove(helper);
      helper.geometry.dispose();
      helper.material.dispose();
    };
  }, [selectedId, status, modelRevision]);

  useEffect(() => {
    if (!drawingOpen) return undefined;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dialog = drawingDialogRef.current;
    const focusableSelector = 'button:not(:disabled), a[href], [tabindex="0"]';
    dialog?.querySelector(focusableSelector)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawingOpen(false);
        return;
      }
      if (event.key === 'ArrowRight' && selectedDrawings.length > 1) {
        setDrawingIndex((index) => (index + 1) % selectedDrawings.length);
        return;
      }
      if (event.key === 'ArrowLeft' && selectedDrawings.length > 1) {
        setDrawingIndex((index) => (index - 1 + selectedDrawings.length) % selectedDrawings.length);
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = [...dialog.querySelectorAll(focusableSelector)];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [drawingOpen, selectedDrawings.length]);

  const exportModel = async (scope) => {
    const root = modelRootRef.current;
    if (!root || exporting) return;
    const target = scope === 'block' ? findBlockGroup(root, selectedId) : root;
    if (!target) {
      notify('Tanlangan bino modelini topib bo‘lmadi. Boshqa blokni tanlang.');
      return;
    }

    setExporting(scope);
    try {
      target.updateWorldMatrix(true, true);
      const exportTarget = target.clone(true);
      exportTarget.matrixAutoUpdate = false;
      exportTarget.matrix.copy(target.matrixWorld);
      exportTarget.updateMatrixWorld(true);
      const exporter = new GLTFExporter();
      const data = await exporter.parseAsync(exportTarget, { binary: true, onlyVisible: true });
      exportTarget.clear();
      const suffix = scope === 'block'
        ? (isGlbMode ? selectedBlock.label.toLowerCase() : `${getBlockNumber(selectedBlock)}-blok`)
        : (isGlbMode ? 'original-glb' : 'umumiy-maket');
      downloadGlb(data, `tovoqsoy-${suffix}.glb`);
      notify(scope === 'block' ? `${getBlockName(selectedBlock)} GLB faylga eksport qilindi.` : 'Umumiy 3D maket GLB faylga eksport qilindi.');
    } catch (error) {
      console.error('TOVOQSOY GLB export failed:', error);
      notify('GLB eksportni yakunlab bo‘lmadi. Qaytadan urinib ko‘ring.');
    } finally {
      setExporting(null);
    }
  };

  const openDrawings = () => {
    setDrawingIndex(0);
    setDrawingOpen(true);
  };

  const handleCanvasKeyDown = (event) => {
    const keyboardBlock = /^[1-6]$/.test(event.key)
      ? availableBlocks.find((block) => getBlockNumber(block) === event.key)
      : null;
    if (keyboardBlock) {
      event.preventDefault();
      selectBlock(keyboardBlock.id ?? keyboardBlock.blockId);
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      applyPreset('aerial');
    } else if (event.key.toLowerCase() === 'a' && !reducedMotion) {
      event.preventDefault();
      setAutoRotate((current) => !current);
    }
  };

  const handleTabKeyDown = (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = TAB_IDS.indexOf(activeTab);
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? TAB_IDS.length - 1
        : event.key === 'ArrowRight'
          ? (currentIndex + 1) % TAB_IDS.length
          : (currentIndex - 1 + TAB_IDS.length) % TAB_IDS.length;
    setActiveTab(TAB_IDS[nextIndex]);
    const tabs = event.currentTarget.querySelectorAll('[role="tab"]');
    tabs[nextIndex]?.focus();
  };

  const width = getBlockDimension(selectedBlock, 'width');
  const depth = getBlockDimension(selectedBlock, 'depth');
  const height = getBlockDimension(selectedBlock, 'height');
  const dimensions = isGlbMode && [width, depth, height].every(Number.isFinite)
    ? `${formatMetric(width)} × ${formatMetric(depth)} × ${formatMetric(height)} m`
    : width && depth ? `${formatMetric(width)} × ${formatMetric(depth)} m` : 'AR chizma asosida';
  const hasAr = hasArSource(selectedBlock);
  const blockNumber = getBlockNumber(selectedBlock);
  const blockBadge = isGlbMode ? selectedBlock?.shortLabel || blockNumber : blockNumber.padStart(2, '0');
  const footprintArea = getFootprintArea(selectedBlock);
  const floorCount = hasAr
    ? selectedBlock?.floors ?? selectedBlock?.floorCount ?? 5
    : selectedBlock?.visualFloorCount ?? selectedBlock?.visualFloors ?? selectedBlock?.floors ?? selectedBlock?.floorCount ?? 5;
  const unconfirmedTableFloorCount = !hasAr && selectedBlock?.floorCountConfirmed === false
    ? selectedBlock?.brTableFloorCount ?? 1
    : null;
  const roofElevation = selectedBlock?.roofElevation ?? selectedBlock?.eaveElevation ?? 16.8;
  const groundElevation = selectedBlock?.groundElevation ?? 0.9;
  const typicalUnits = getTypicalUnits(selectedBlock);

  return (
    <section className={`residence3d ${focus ? 'residence3d--focus' : ''}`} data-active-tab={activeTab} aria-label="TOVOQSOY Residence interaktiv showroom">
      <header className="r3d-header">
        <div className="r3d-heading">
          <span className="r3d-heading-mark"><Box size={22} strokeWidth={1.5} /></span>
          <div>
            <span className="r3d-eyebrow">TOVOQSOY RESIDENCE · INTERACTIVE MASTERPLAN</span>
            <h1>Makonni har tomondan kashf eting.</h1>
            <p>{isGlbMode
              ? 'Original GLB · 3 bino guruhi · original material/texture · Original render alohida tabda'
              : 'Interaktiv WebGL 3D · 1–4 AR o‘lcham / 5–6 BR footprint · Original render alohida tabda'}</p>
          </div>
        </div>
        <div className="r3d-header-actions">
          {activeTab === '3d' && <span className="r3d-live-badge"><i /> {isGlbMode ? 'ORIGINAL GLB' : 'REAL-TIME 3D'}</span>}
          <button
            type="button"
            className="r3d-button r3d-button--quiet"
            onClick={() => exportModel('site')}
            disabled={activeTab !== '3d' || status !== 'ready' || Boolean(exporting)}
            title="Butun 3D maketni GLB formatida yuklab olish"
          >
            {exporting === 'site' ? <LoaderCircle className="r3d-spin" size={16} /> : <Download size={16} />}
            3D .GLB
          </button>
          <button
            type="button"
            className="r3d-icon-button"
            onClick={toggleFullscreen}
            aria-label={isExpanded ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
            aria-pressed={isExpanded}
            title={isExpanded ? 'Kichraytirish' : 'To‘liq ekran'}
          >
            {isExpanded ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
          </button>
        </div>
      </header>

      <div className="r3d-workspace">
        <div className="r3d-main-column">
          <div className="r3d-viewbar">
            <div className="r3d-tabs" role="tablist" aria-label="Ko‘rinish turi" onKeyDown={handleTabKeyDown}>
              <button id="r3d-tab-3d" type="button" role="tab" aria-selected={activeTab === '3d'} aria-controls="r3d-3d-panel" tabIndex={activeTab === '3d' ? 0 : -1} className={activeTab === '3d' ? 'is-active' : ''} onClick={() => setActiveTab('3d')}>
                <Box size={15} /> 3D maket
              </button>
              <button id="r3d-tab-visual" type="button" role="tab" aria-selected={activeTab === 'visual'} aria-controls="r3d-visual-panel" tabIndex={activeTab === 'visual' ? 0 : -1} className={activeTab === 'visual' ? 'is-active' : ''} onClick={() => setActiveTab('visual')}>
                <ImageIcon size={15} /> Original render
              </button>
              <button id="r3d-tab-reference" type="button" role="tab" aria-selected={activeTab === 'reference'} aria-controls="r3d-reference-panel" tabIndex={activeTab === 'reference' ? 0 : -1} className={activeTab === 'reference' ? 'is-active' : ''} onClick={() => setActiveTab('reference')}>
                <ImageIcon size={15} /> HD referens
              </button>
              <button id="r3d-tab-chess" type="button" role="tab" aria-selected={activeTab === 'chess'} aria-controls="r3d-chess-panel" tabIndex={activeTab === 'chess' ? 0 : -1} className={activeTab === 'chess' ? 'is-active' : ''} onClick={() => setActiveTab('chess')}>
                <Grid3X3 size={15} /> Shaxmatka
              </button>
            </div>
            {activeTab === '3d' && (
              <div className="r3d-camera-presets" aria-label="Kamera ko‘rinishlari">
                <Camera size={15} />
                {CAMERA_PRESETS.map((preset) => (
                  <button key={preset.id} type="button" className={activePreset === preset.id ? 'is-active' : ''} aria-pressed={activePreset === preset.id} onClick={() => applyPreset(preset.id)} disabled={status !== 'ready'}>
                    {preset.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className={`r3d-stage r3d-stage--${activeTab}`}
            ref={stageRef}
            id={activeTab === '3d' ? 'r3d-3d-panel' : undefined}
            role={activeTab === '3d' ? 'tabpanel' : undefined}
            aria-label={activeTab === '3d' ? 'Interaktiv 3D maket' : undefined}
            aria-labelledby={activeTab === '3d' ? 'r3d-tab-3d' : undefined}
          >
            {activeTab === 'visual' && (
              <ResidenceVisual selectedId={selectedId} onSelectBlock={selectBlock} />
            )}

            {activeTab === '3d' && (
              <canvas
                ref={canvasRef}
                className="r3d-canvas"
                tabIndex={status === 'ready' ? 0 : -1}
                aria-label="Interaktiv TOVOQSOY 3D maketi"
                aria-describedby="r3d-canvas-instructions"
                onKeyDown={handleCanvasKeyDown}
              />
            )}

            {activeTab === '3d' && status === 'ready' && (
              <>
                <div className="r3d-stage-topline">
                  <span className="r3d-scene-label"><Layers size={14} /> {isGlbMode ? 'ORIGINAL GLB · 3 GURUH' : COURTYARD_LAYOUT_LABEL}</span>
                  <span className={`r3d-hover-label ${hoveredBlock ? 'is-visible' : ''}`}>
                    {hoveredBlock ? `${getBlockName(hoveredBlock)} · tanlash uchun bosing` : 'Binoni tanlang'}
                  </span>
                </div>
                <div className="r3d-building-selector" aria-label={isGlbMode ? 'Original GLB guruhlarini tanlash' : '1–6 bloklarni tanlash'}>
                  <div className={`r3d-building-buttons ${isGlbMode ? 'r3d-building-buttons--glb' : ''}`}>
                    {availableBlocks.map((block) => {
                      const key = getBlockKey(block);
                      const number = getBlockNumber(block);
                      return (
                        <button
                          type="button"
                          key={key}
                          className={String(selectedId) === key ? 'is-active' : ''}
                          aria-pressed={String(selectedId) === key}
                          aria-keyshortcuts={number}
                          aria-label={getBlockName(block)}
                          onClick={() => selectBlock(block.id ?? block.blockId)}
                        >
                          <span>{isGlbMode ? block.shortLabel : number}</span>
                          <strong>{getBlockName(block)}</strong>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {glbLoadStatus !== 'ready' && (
                  <div className={`r3d-model-status r3d-model-status--${glbLoadStatus}`} role={glbLoadStatus === 'error' ? 'alert' : 'status'}>
                    {glbLoadStatus === 'loading' ? <LoaderCircle className="r3d-spin" size={14} /> : <Info size={14} />}
                    <span>{glbLoadStatus === 'loading'
                      ? 'Original GLB yuklanmoqda · protsedural maket faol'
                      : 'Original GLB yuklanmadi · protsedural fallback faol'}</span>
                  </div>
                )}
                <div className="r3d-stage-controls">
                  <button
                    type="button"
                    className={autoRotate ? 'is-active' : ''}
                    onClick={() => setAutoRotate((current) => !current)}
                    aria-pressed={autoRotate}
                    aria-label={autoRotate ? 'Avtomatik aylanishni to‘xtatish' : 'Avtomatik aylanishni yoqish'}
                    title={reducedMotion ? 'Qisqartirilgan harakat rejimida avtomatik aylanish o‘chiq' : 'Avtomatik aylanish · A'}
                    disabled={reducedMotion}
                  >
                    {autoRotate ? <Pause size={16} /> : <Play size={16} />}
                  </button>
                  <button type="button" onClick={() => applyPreset('aerial')} aria-label="Kamerani tiklash" title="Kamerani tiklash · R">
                    <RotateCcw size={16} />
                  </button>
                  {isNativeFullscreen && (
                    <button type="button" onClick={toggleFullscreen} aria-label="To‘liq ekrandan chiqish" aria-pressed="true" title="Kichraytirish">
                      <Minimize2 size={16} />
                    </button>
                  )}
                </div>
              </>
            )}

            {activeTab === '3d' && status === 'loading' && (
              <div className="r3d-loading" role="status">
                <span className="r3d-loading-orbit"><Box size={26} /></span>
                <strong>3D maket tayyorlanmoqda</strong>
                <p>Geometriya, materiallar va yorug‘lik yuklanmoqda…</p>
              </div>
            )}

            {activeTab === '3d' && status === 'error' && (
              <div className="r3d-webgl-error" role="alert">
                <Info size={24} />
                <div><strong>3D ko‘rinish vaqtincha mavjud emas</strong><p>{errorMessage}</p></div>
                <button type="button" className="r3d-button r3d-button--light" onClick={() => setActiveTab('reference')}>HD renderlarni ochish <ArrowUpRight size={16} /></button>
              </div>
            )}

            {activeTab === 'reference' && (
              <div className="r3d-reference" id="r3d-reference-panel" role="tabpanel" aria-label="HD me’moriy renderlar" aria-labelledby="r3d-tab-reference">
                <div className="r3d-reference-main">
                  <img src={referenceImage.src} alt={referenceImage.title} />
                  <div className="r3d-reference-caption">
                    <span>0{referenceIndex + 1} / 0{REFERENCE_IMAGES.length} · HD REFERENCE</span>
                    <h2>{referenceImage.title}</h2>
                    <p>{referenceImage.description}</p>
                  </div>
                  <span className="r3d-hd-badge">HD</span>
                </div>
                <div className="r3d-reference-thumbs" aria-label="HD renderni tanlash">
                  {REFERENCE_IMAGES.map((image, index) => (
                    <button type="button" key={image.src} className={referenceIndex === index ? 'is-active' : ''} aria-pressed={referenceIndex === index} onClick={() => setReferenceIndex(index)}>
                      <img src={image.src} alt="" />
                      <span><small>0{index + 1}</small>{image.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'chess' && (
              <ResidenceChess
                selectedBlockId={selectedId}
                onSelectBlock={selectChessBlock}
                onOpenShowroom={onOpenShowroom}
                showToast={notify}
              />
            )}
          </div>

          <footer className="r3d-viewer-footer">
            {activeTab === 'visual' ? (
              <><p><ImageIcon size={14} /> Original render · 6 interaktiv bino · 100–200% zoom</p><span>WebGL taqribiy maket “3D maket” tabida</span></>
            ) : activeTab === '3d' ? (
              <>
                <p id="r3d-canvas-instructions"><MousePointer2 size={14} /> Aylantirish: chap tugma · Surish: o‘ng tugma · Masshtab: g‘ildirak</p>
                <span>{isGlbMode ? '3 guruh · avto-fokus · R reset' : '1–6 blok tanlash · A avto-aylanish · R reset'}</span>
              </>
            ) : activeTab === 'reference' ? (
              <><p><ImageIcon size={14} /> HD me’moriy referenslar</p><span>3 ta ko‘rinish</span></>
            ) : (
              <><p><Grid3X3 size={14} /> Xonadon ustiga bosing · bloklar 3D maket bilan sinxron</p><span>AR 121 · BR 65 · JAMI 186</span></>
            )}
          </footer>
        </div>

        <aside className="r3d-info-panel" aria-live="polite">
          {selectedBlock ? (
            <>
              <div className="r3d-selection-heading">
                <span className="r3d-selection-number">{blockBadge}</span>
                <div><span>{isGlbMode ? 'ORIGINAL GLB · TANLANGAN GURUH' : 'TANLANGAN BINO'}</span><h2>{getBlockName(selectedBlock)}</h2></div>
                <span className="r3d-selected-dot" />
              </div>
              <p className="r3d-selection-description">{isGlbMode
                ? 'Original GLB’dagi bino guruhi. Geometriya, material va texture’lar manba fayldan o‘zgartirilmagan holda ishlatiladi.'
                : hasAr
                  ? 'Oq vertikal ramkalar, baland oynalar, to‘q fasad akcentlari va hovli manzarali balkonlar. AR gabaritlar hujjat asosida saqlangan.'
                  : 'BR bosh rejasidagi blok footprint maydoni asosida, oq fasad, kichik hip tom va hovli hajmi vizual talqin qilingan.'}</p>
              <div className="r3d-selection-layout">
                <Layers size={14} />
                <p><strong>{isGlbMode ? 'A-CHAP · B-ORQA · C-L-SHAKL' : COURTYARD_LAYOUT_LABEL}</strong><span>{isGlbMode
                  ? 'TOVOQSOY_Residence · 3 ta original tanlanadigan guruh'
                  : COURTYARD_LAYOUT_DESCRIPTION}</span></p>
              </div>
              {isGlbMode ? (
                <dl className="r3d-block-stats">
                  <div><dt>Model manbasi</dt><dd>Original GLB</dd></div>
                  <div><dt>Original guruh</dt><dd>{selectedBlock.groupName}</dd></div>
                  <div className="is-wide">
                    <dt>Haqiqiy gabarit · X × Z × Y</dt>
                    <dd>{dimensions}<small>Tanlangan guruhning world-space Box3 bounds o‘lchami</small></dd>
                  </div>
                </dl>
              ) : (
                <dl className="r3d-block-stats">
                  <div>
                    <dt>{hasAr ? 'Qavatlar' : 'Qavatlar · vizual talqin'}</dt>
                    <dd>{floorCount} qavat{unconfirmedTableFloorCount !== null && <small>BR jadvalidagi “{unconfirmedTableFloorCount}” yozuvi tasdiqlanmagan</small>}</dd>
                  </div>
                  <div><dt>Tipik qavat</dt><dd>{typicalUnits === '—' ? '—' : `${typicalUnits} xonadon`}</dd></div>
                  <div className="is-wide">
                    <dt>{hasAr ? 'AR aniq o‘lcham' : 'BR footprint maydoni'}</dt>
                    <dd>
                      {hasAr ? dimensions : footprintArea !== null ? `${formatMetric(footprintArea)} m²` : 'BR jadvali asosida'}
                      {!hasAr && <small>Blok hajmi va gabaritlari vizual interpretatsiya</small>}
                    </dd>
                  </div>
                  <div><dt>{hasAr ? 'Tom belgisi' : 'Tom · vizual'}</dt><dd>{!hasAr && '~'}{hasAr && '+'}{formatMetric(roofElevation)} m</dd></div>
                  <div><dt>{hasAr ? '1-qavat' : '1-qavat · vizual'}</dt><dd>{!hasAr && '~'}{hasAr && '+'}{formatMetric(groundElevation)} m</dd></div>
                </dl>
              )}
              <div className="r3d-selection-actions">
                <button type="button" className="r3d-button r3d-button--primary" onClick={() => onOpenShowroom?.(selectedBlock.id ?? selectedBlock.blockId)} disabled={!onOpenShowroom}>
                  <Building2 size={17} /> Xonadonlarni ko‘rish <ArrowUpRight size={16} />
                </button>
                <button type="button" className="r3d-button r3d-button--secondary" onClick={openDrawings} disabled={!selectedDrawings.length}>
                  <FileText size={16} /> {hasAr ? 'AR chizma' : 'BR umumiy reja'}
                </button>
                <a className="r3d-button r3d-button--secondary" href={selectedPdf} target="_blank" rel="noreferrer">
                  {hasAr ? 'PDF hujjat' : '1-albom-BR.pdf'} <ArrowUpRight size={15} />
                </a>
                <button type="button" className="r3d-button r3d-button--download" onClick={() => exportModel('block')} disabled={activeTab !== '3d' || status !== 'ready' || Boolean(exporting)}>
                  {exporting === 'block' ? <LoaderCircle className="r3d-spin" size={16} /> : <Download size={16} />}
                  {exporting === 'block' ? 'Eksport qilinmoqda…' : isGlbMode ? 'Tanlangan guruh · .GLB' : 'Tanlangan blok · .GLB'}
                </button>
              </div>
            </>
          ) : (
            <div className="r3d-empty-selection">
              <Building2 size={28} />
              <span>INTERAKTIV MAKET</span>
              <h2>Ko‘rinadigan binoni tanlang</h2>
              <p>Blokni 3D maketda bosing yoki pastdagi raqamlangan tugmalardan foydalaning.</p>
            </div>
          )}
          <div className="r3d-model-note"><Info size={15} /><p><strong>{activeTab === 'visual' ? '100% original render' : isGlbMode ? 'Original GLB' : 'Demonstratsiya · BIM emas'}</strong>{activeTab === 'visual'
            ? 'Oq canvasdagi tasvir original render. WebGL taqribiy geometriyasi va materiallari alohida “3D maket” tabida ko‘rsatiladi.'
            : isGlbMode
              ? 'Original geometriya, 38 material va 10 embedded texture ishlatiladi. Guruh o‘lchamlari real model bounds’dan hisoblanadi.'
              : hasAr
                ? '1–4 bloklarning AR o‘lchamlari hujjatdan. Joylashuv geometriyasi va mayda detallar vizual interpretatsiya.'
                : '5–6 bloklarda BR footprint maydoni hujjatdan. Qavat soni, gabaritlar va bino detallari vizual talqin.'}</p></div>
        </aside>
      </div>

      {drawingOpen && selectedBlock && activeDrawing && (
        <div className="r3d-dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setDrawingOpen(false)}>
          <section className="r3d-drawing-dialog" ref={drawingDialogRef} role="dialog" aria-modal="true" aria-labelledby={drawingTitleId}>
            <header className="r3d-dialog-header">
              <div><span>{hasAr ? 'ARXITEKTURA' : 'BOSH REJA'} · {getBlockName(selectedBlock)}</span><h2 id={drawingTitleId}>{hasAr ? 'AR chizmalar' : 'BR umumiy reja'}</h2></div>
              <div>
                <a className="r3d-button r3d-button--secondary" href={selectedPdf} target="_blank" rel="noreferrer"><FileText size={16} /> {hasAr ? 'PDF' : '1-albom-BR.pdf'} <ArrowUpRight size={14} /></a>
                <button type="button" className="r3d-icon-button" onClick={() => setDrawingOpen(false)} aria-label={hasAr ? 'AR chizmalarni yopish' : 'BR umumiy rejasini yopish'}><X size={19} /></button>
              </div>
            </header>
            <div className="r3d-drawing-body">
              {selectedDrawings.length > 1 && (
                <nav className="r3d-drawing-nav" aria-label={hasAr ? 'AR chizma sahifalari' : 'BR reja sahifalari'}>
                  {selectedDrawings.map((drawing, index) => (
                    <button type="button" key={drawing.src} className={drawingIndex === index ? 'is-active' : ''} aria-pressed={drawingIndex === index} onClick={() => setDrawingIndex(index)}>
                      {/\.pdf(?:$|[?#])/i.test(drawing.src) ? <FileText size={21} /> : <img src={drawing.src} alt="" />}
                      <span>{drawing.label}</span>
                    </button>
                  ))}
                </nav>
              )}
              <div className="r3d-drawing-viewer">
                {/\.pdf(?:$|[?#])/i.test(activeDrawing.src) ? (
                  <iframe src={`${activeDrawing.src}#view=FitH`} title={`${getBlockName(selectedBlock)} ${hasAr ? 'AR chizma' : 'BR hujjat'} PDF`} />
                ) : (
                  <img src={activeDrawing.src} alt={`${getBlockName(selectedBlock)} · ${activeDrawing.label}`} />
                )}
                {selectedDrawings.length > 1 && (
                  <div className="r3d-drawing-pagination">
                    <button type="button" onClick={() => setDrawingIndex((drawingIndex - 1 + selectedDrawings.length) % selectedDrawings.length)} aria-label="Oldingi chizma"><ChevronLeft size={18} /></button>
                    <span>{drawingIndex + 1} / {selectedDrawings.length} · {activeDrawing.label}</span>
                    <button type="button" onClick={() => setDrawingIndex((drawingIndex + 1) % selectedDrawings.length)} aria-label="Keyingi chizma"><ChevronRight size={18} /></button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {localNotice && <div className="r3d-local-toast" role="status">{localNotice}<button type="button" onClick={() => setLocalNotice('')} aria-label="Xabarni yopish"><X size={15} /></button></div>}
    </section>
  );
}
