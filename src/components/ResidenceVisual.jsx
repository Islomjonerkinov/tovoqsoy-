import { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Move, Plus, RotateCcw } from 'lucide-react';
import { assetUrl } from '../utils/assets';

const REFERENCE_WIDTH = 1253;
const REFERENCE_HEIGHT = 467;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;
const PAN_STEP = 40;

const HOTSPOTS = [
  {
    id: '1',
    blockId: '5',
    pair: 'Chap juftlik',
    source: 'BR',
    label: [371, 213],
    points: [[317, 145], [409, 136], [416, 244], [394, 302], [326, 273]],
  },
  {
    id: '2',
    blockId: '6',
    pair: 'Chap juftlik',
    source: 'BR',
    label: [395, 347],
    points: [[326, 273], [394, 302], [416, 244], [438, 272], [452, 382], [464, 399], [457, 429], [340, 397], [326, 332]],
  },
  {
    id: '3',
    blockId: '4',
    pair: 'Orqa juftlik',
    source: 'AR',
    label: [524, 169],
    points: [[439, 127], [588, 99], [605, 113], [604, 232], [451, 245]],
  },
  {
    id: '4',
    blockId: '3',
    pair: 'Orqa juftlik',
    source: 'AR',
    label: [676, 160],
    points: [[588, 99], [717, 90], [750, 126], [750, 205], [604, 232], [605, 113]],
  },
  {
    id: '5',
    blockId: '2',
    pair: 'O‘ng juftlik',
    source: 'AR',
    label: [861, 147],
    points: [[754, 70], [814, 69], [987, 178], [989, 198], [923, 213], [835, 197], [781, 210], [771, 165]],
  },
  {
    id: '6',
    blockId: '1',
    pair: 'O‘ng juftlik',
    source: 'AR',
    label: [870, 275],
    points: [[744, 222], [832, 194], [923, 213], [989, 198], [1001, 216], [978, 305], [958, 324], [780, 357], [743, 337]],
  },
];

function getPolygonPoints(points) {
  return points.map(([x, y]) => `${x},${y}`).join(' ');
}

export default function ResidenceVisual({ selectedId, onSelectBlock }) {
  const viewportRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const limitPan = useCallback((nextPan, nextZoom) => {
    const viewport = viewportRef.current;
    const image = imageRef.current;
    if (!viewport || !image) return { x: 0, y: 0 };
    const viewportRect = viewport.getBoundingClientRect();
    const imageWidth = image.offsetWidth * nextZoom;
    const imageHeight = image.offsetHeight * nextZoom;
    const maxX = Math.max(0, (imageWidth - viewportRect.width) / 2);
    const maxY = Math.max(0, (imageHeight - viewportRect.height) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nextPan.x)),
      y: Math.min(maxY, Math.max(-maxY, nextPan.y)),
    };
  }, []);

  const updateZoom = useCallback((nextZoom) => {
    const value = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(nextZoom * 100) / 100));
    setZoom(value);
    setPan((current) => value === MIN_ZOOM ? { x: 0, y: 0 } : limitPan(current, value));
  }, [limitPan]);

  const resetView = useCallback(() => {
    dragRef.current = null;
    setDragging(false);
    setZoom(MIN_ZOOM);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    const viewport = viewportRef.current;
    const image = imageRef.current;
    if (!viewport || !image || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => {
      setPan((current) => zoom === MIN_ZOOM ? { x: 0, y: 0 } : limitPan(current, zoom));
    });
    observer.observe(viewport);
    observer.observe(image);
    return () => observer.disconnect();
  }, [limitPan, zoom]);

  const handlePointerDown = (event) => {
    if (zoom <= MIN_ZOOM || event.button !== 0 || event.target.closest('button, a, input, [role="button"]')) return;
    event.preventDefault();
    viewportRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.preventDefault();
    setPan(limitPan({
      x: drag.originX + event.clientX - drag.startX,
      y: drag.originY + event.clientY - drag.startY,
    }, zoom));
  };

  const finishPan = (event) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (viewportRef.current?.hasPointerCapture(event.pointerId)) {
      viewportRef.current.releasePointerCapture(event.pointerId);
    }
  };

  const handleKeyDown = (event) => {
    if (event.target.closest('button, a, input, [role="button"]')) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      updateZoom(zoom + ZOOM_STEP);
    } else if (event.key === '-') {
      event.preventDefault();
      updateZoom(zoom - ZOOM_STEP);
    } else if (event.key === '0' || event.key === 'Home') {
      event.preventDefault();
      resetView();
    } else if (zoom > MIN_ZOOM && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      const delta = {
        ArrowLeft: { x: PAN_STEP, y: 0 },
        ArrowRight: { x: -PAN_STEP, y: 0 },
        ArrowUp: { x: 0, y: PAN_STEP },
        ArrowDown: { x: 0, y: -PAN_STEP },
      }[event.key];
      setPan((current) => limitPan({ x: current.x + delta.x, y: current.y + delta.y }, zoom));
    }
  };

  return (
    <section className="residence-visual" id="r3d-visual-panel" role="tabpanel" aria-labelledby="r3d-tab-visual">
      <header className="residence-visual-toolbar">
        <div className="residence-visual-badges">
          <span className="residence-visual-original-badge">100% ORIGINAL RENDER</span>
          <span>6 BLOK · YAGONA PLATFORMA</span>
        </div>
        <div className="residence-visual-zoom" aria-label="Render masshtabi">
          <button type="button" onClick={() => updateZoom(zoom - ZOOM_STEP)} disabled={zoom <= MIN_ZOOM} aria-label="Renderni kichraytirish" title="Kichraytirish · −">
            <Minus size={16} />
          </button>
          <output aria-live="polite" aria-label="Joriy masshtab">{Math.round(zoom * 100)}%</output>
          <button type="button" onClick={() => updateZoom(zoom + ZOOM_STEP)} disabled={zoom >= MAX_ZOOM} aria-label="Renderni kattalashtirish" title="Kattalashtirish · +">
            <Plus size={16} />
          </button>
          <button type="button" onClick={resetView} disabled={zoom === MIN_ZOOM && pan.x === 0 && pan.y === 0} aria-label="Render ko‘rinishini tiklash" title="Masshtab va joylashuvni tiklash · 0">
            <RotateCcw size={15} />
          </button>
        </div>
      </header>

      <div
        ref={viewportRef}
        className={`residence-visual-viewport ${zoom > MIN_ZOOM ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
        tabIndex={0}
        role="region"
        aria-label="TOVOQSOY original renderi: olti interaktiv bino"
        aria-describedby="r3d-visual-instructions"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPan}
        onPointerCancel={finishPan}
        onKeyDown={handleKeyDown}
      >
        <div className="residence-visual-centering">
          <div
            ref={imageRef}
            className="residence-visual-image"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            <img
              src={assetUrl('/images/residence-reference-100.png')}
              alt="TOVOQSOY Residence: 5–6 chap, 4–3 orqa va 2–1 o‘ng bloklar, yagona platforma va hovli"
              width={REFERENCE_WIDTH}
              height={REFERENCE_HEIGHT}
              draggable={false}
            />
            <svg
              className="residence-visual-hotspots"
              viewBox={`0 0 ${REFERENCE_WIDTH} ${REFERENCE_HEIGHT}`}
              aria-label="Binolarni original renderda tanlash"
              pointerEvents="auto"
            >
              {HOTSPOTS.map((hotspot) => (
                <g key={hotspot.id}>
                  <polygon
                    points={getPolygonPoints(hotspot.points)}
                    className={`residence-visual-hotspot ${String(selectedId) === hotspot.blockId ? 'is-selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    focusable="true"
                    fill="transparent"
                    pointerEvents="all"
                    data-hotspot-id={hotspot.id}
                    data-block-id={hotspot.blockId}
                    data-source={hotspot.source}
                    data-pair={hotspot.pair}
                    aria-label={`${hotspot.blockId}-blokni tanlash · ${hotspot.pair} · ${hotspot.source}`}
                    aria-pressed={String(selectedId) === hotspot.blockId}
                    onClick={() => onSelectBlock?.(hotspot.blockId)}
                    onKeyDown={(event) => {
                      if (!['Enter', ' ', 'Spacebar'].includes(event.key)) return;
                      event.preventDefault();
                      onSelectBlock?.(hotspot.blockId);
                    }}
                  />
                  <g
                    className="residence-visual-hotspot-label"
                    transform={`translate(${hotspot.label[0]} ${hotspot.label[1]})`}
                    aria-hidden="true"
                    pointerEvents="none"
                  >
                    <circle r="13.5" />
                    <text textAnchor="middle" dominantBaseline="central">{hotspot.blockId}</text>
                  </g>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      <footer className="residence-visual-note" id="r3d-visual-instructions">
        <span><Move size={13} /> {zoom > MIN_ZOOM ? 'Surish: sichqoncha yoki strelkalar' : 'Binoni bosing yoki Tab bilan tanlang'} · +/− zoom · 0 reset</span>
        <span>WebGL taqribiy maket alohida “3D maket” tabida.</span>
      </footer>
    </section>
  );
}
