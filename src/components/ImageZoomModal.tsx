import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Hand,
  Minus,
  Plus,
  RotateCcw,
  ScanSearch,
  ShoppingBag,
  Sparkles,
  X,
  ZoomIn,
} from 'lucide-react';
import { formatPrice, getSavings } from '../data/catalog';
import { ColorTint, Product } from '../types/store';
import { getRecoloredImageUrl } from '../utils/recolor';
import { StudioMedia } from './StudioMedia';

interface ImageZoomModalProps {
  open: boolean;
  product: Product;
  selectedImageIdx: number;
  selectedColorIdx: number;
  selectedSize: string;
  availableQty: number;
  onClose: () => void;
  onSelectImage: (idx: number) => void;
  onSelectColor: (idx: number) => void;
  onAddToCart: () => void;
}

type InspectMode = 'pan' | 'loupe';

interface FocusZone {
  id: string;
  label: string;
  sub: string;
  /** Normalized point [0..1] on the image */
  fx: number;
  fy: number;
  zoom: number;
}

const ZOOM_PRESETS = [1, 2, 3, 4];
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

const FOCUS_ZONES: FocusZone[] = [
  { id: 'top', label: 'Top / Collar', sub: 'Trim & stitching', fx: 0.5, fy: 0.22, zoom: 2.6 },
  { id: 'center', label: 'Center Weave', sub: 'Surface grain', fx: 0.5, fy: 0.5, zoom: 3.0 },
  { id: 'edge', label: 'Side / Seam', sub: 'Hardware & edge', fx: 0.28, fy: 0.52, zoom: 2.6 },
  { id: 'base', label: 'Base / Finish', sub: 'Sole & outline', fx: 0.5, fy: 0.78, zoom: 2.5 },
];

export function ImageZoomModal({
  open,
  product,
  selectedImageIdx,
  selectedColorIdx,
  selectedSize,
  availableQty,
  onClose,
  onSelectImage,
  onSelectColor,
  onAddToCart,
}: ImageZoomModalProps) {
  const [mode, setMode] = useState<InspectMode>('pan');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [loupeZoom, setLoupeZoom] = useState(2.8);
  const [loupeActive, setLoupeActive] = useState(false);
  const [pointerPct, setPointerPct] = useState({ x: 50, y: 50 });
  const [recoloredSrc, setRecoloredSrc] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState({ w: 600, h: 600 });
  const [activeZone, setActiveZone] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const activeMedia = product.gallery[selectedImageIdx] ?? product.primaryMedia;
  const activeColor = product.colorways[selectedColorIdx] ?? product.colorways[0];
  const effectiveTint: ColorTint =
    activeColor?.tint && activeColor.tint !== 'none'
      ? activeColor.tint
      : activeColor?.imageMode === 'obsidian-tint'
      ? 'obsidian'
      : 'none';

  // Fetch foreground-only recolored image when a color variant is active
  useEffect(() => {
    if (!open || effectiveTint === 'none') {
      setRecoloredSrc(null);
      return;
    }
    let cancelled = false;
    getRecoloredImageUrl(activeMedia.src, effectiveTint).then((url) => {
      if (!cancelled) setRecoloredSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [open, activeMedia.src, effectiveTint]);

  const activeImgSrc = effectiveTint !== 'none' && recoloredSrc ? recoloredSrc : activeMedia.src;
  const isModelCrop = activeMedia.type === 'model-crop';

  // Measure stage dimensions so pan clamping & minimap viewport are exact
  useEffect(() => {
    if (!open || !stageRef.current) return;
    const el = stageRef.current;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open]);

  // Reset pan/zoom when modal opens or switches image
  useEffect(() => {
    if (!open) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveZone(null);
  }, [open, selectedImageIdx]);

  // Lock background page scroll while modal is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const clampPan = useCallback(
    (x: number, y: number, targetZoom: number) => {
      if (targetZoom <= 1.001) return { x: 0, y: 0 };
      const maxX = ((targetZoom - 1) * stageSize.w) / 2;
      const maxY = ((targetZoom - 1) * stageSize.h) / 2;
      return {
        x: Math.max(-maxX, Math.min(maxX, x)),
        y: Math.max(-maxY, Math.min(maxY, y)),
      };
    },
    [stageSize.w, stageSize.h]
  );

  const applyZoom = useCallback(
    (nextZoomRaw: number, focalClient?: { x: number; y: number }) => {
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoomRaw * 100) / 100));
      setActiveZone(null);
      if (nextZoom <= 1.01) {
        setZoom(1);
        setPan({ x: 0, y: 0 });
        return;
      }
      if (focalClient && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = focalClient.x - cx;
        const dy = focalClient.y - cy;
        const ratio = nextZoom / zoom;
        const nextX = dx - (dx - pan.x) * ratio;
        const nextY = dy - (dy - pan.y) * ratio;
        setZoom(nextZoom);
        setPan(clampPan(nextX, nextY, nextZoom));
      } else {
        setZoom(nextZoom);
        setPan((prev) => clampPan(prev.x, prev.y, nextZoom));
      }
    },
    [clampPan, pan.x, pan.y, zoom]
  );

  const focusOnZone = useCallback(
    (zone: FocusZone) => {
      setMode('pan');
      setActiveZone(zone.id);
      const nextZoom = zone.zoom;
      const targetX = (0.5 - zone.fx) * stageSize.w * nextZoom;
      const targetY = (0.5 - zone.fy) * stageSize.h * nextZoom;
      setZoom(nextZoom);
      setPan(clampPan(targetX, targetY, nextZoom));
    },
    [clampPan, stageSize.w, stageSize.h]
  );

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setActiveZone(null);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' && product.gallery.length > 1) {
        onSelectImage((selectedImageIdx + 1) % product.gallery.length);
      } else if (e.key === 'ArrowLeft' && product.gallery.length > 1) {
        onSelectImage((selectedImageIdx - 1 + product.gallery.length) % product.gallery.length);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        if (mode === 'loupe') {
          setLoupeZoom((z) => Math.min(4, Math.round((z + 0.5) * 10) / 10));
        } else {
          applyZoom(zoom + 0.5);
        }
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        if (mode === 'loupe') {
          setLoupeZoom((z) => Math.max(1.8, Math.round((z - 0.5) * 10) / 10));
        } else {
          applyZoom(zoom - 0.5);
        }
      } else if (e.key === '0') {
        resetView();
      } else if (e.key.toLowerCase() === 'l' && !isModelCrop) {
        setMode((m) => (m === 'loupe' ? 'pan' : 'loupe'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, onSelectImage, product.gallery.length, selectedImageIdx, mode, zoom, applyZoom, resetView, isModelCrop]);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    if (mode === 'loupe') {
      setLoupeZoom((z) => Math.max(1.8, Math.min(4.5, Math.round((z + delta) * 10) / 10)));
      return;
    }
    applyZoom(zoom + delta, { x: e.clientX, y: e.clientY });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode === 'loupe') {
      setLoupeZoom((z) => (z < 2.5 ? 3 : z < 3.6 ? 4 : 2));
      return;
    }
    if (zoom <= 1.01) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setActiveZone(null);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      const py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
      setPointerPct({ x: px, y: py });
    }
    if (mode === 'loupe') {
      if (!loupeActive) setLoupeActive(true);
      return;
    }
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === 'loupe') return;
    if (zoom > 1.05) {
      resetView();
    } else {
      applyZoom(2.5, { x: e.clientX, y: e.clientY });
    }
  };

  const handleMinimapInteract = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const fx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const fy = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    const targetX = (0.5 - fx) * stageSize.w * zoom;
    const targetY = (0.5 - fy) * stageSize.h * zoom;
    setActiveZone(null);
    setPan(clampPan(targetX, targetY, zoom));
  };

  // Compute minimap viewport box in %
  const minimapRect = useMemo(() => {
    const viewW = 100 / zoom;
    const viewH = 100 / zoom;
    const centerX = 50 - (pan.x / (stageSize.w * zoom)) * 100;
    const centerY = 50 - (pan.y / (stageSize.h * zoom)) * 100;
    return {
      width: `${viewW}%`,
      height: `${viewH}%`,
      left: `${Math.max(0, Math.min(100 - viewW, centerX - viewW / 2))}%`,
      top: `${Math.max(0, Math.min(100 - viewH, centerY - viewH / 2))}%`,
    };
  }, [zoom, pan.x, pan.y, stageSize.w, stageSize.h]);

  if (!open) return null;

  const savings = getSavings(product);
  const loupeSize = 200;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1220]/95 backdrop-blur-sm flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`High-resolution material inspector for ${product.name}`}
    >
      {/* TOP TOOLBAR */}
      <header className="shrink-0 h-14 px-4 md:px-6 border-b border-white/10 bg-[#0E1729] flex items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0071CE] flex items-center justify-center shrink-0">
            <ScanSearch className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold truncate leading-tight">
              {product.name}
            </div>
            <div className="text-[11px] text-white/65 truncate flex items-center gap-2">
              <span>Angle {selectedImageIdx + 1} / {product.gallery.length}</span>
              <span>·</span>
              <span>Color: {activeColor.name}</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline text-[#FFC220] font-semibold">
                {effectiveTint === 'none' ? 'Full-res studio original' : 'Live foreground color preview'}
              </span>
            </div>
          </div>
        </div>

        {/* Mode Toggle + Zoom Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {!isModelCrop && (
            <div
              className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-white/10 border border-white/10"
              role="group"
              aria-label="Inspection mode"
            >
              <button
                type="button"
                onClick={() => setMode('pan')}
                aria-pressed={mode === 'pan'}
                className={`h-7 px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  mode === 'pan' ? 'bg-white text-[#1D2433]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Hand className="w-3.5 h-3.5" />
                <span>Pan &amp; Zoom</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('loupe');
                  resetView();
                }}
                aria-pressed={mode === 'loupe'}
                className={`h-7 px-2.5 rounded-md text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                  mode === 'loupe' ? 'bg-[#FFC220] text-[#1D2433]' : 'text-white/80 hover:text-white'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>Loupe</span>
              </button>
            </div>
          )}

          <div className="hidden md:flex items-center gap-1 px-1.5 py-1 rounded-lg bg-white/10 border border-white/10">
            <button
              type="button"
              onClick={() =>
                mode === 'loupe'
                  ? setLoupeZoom((z) => Math.max(1.8, Math.round((z - 0.5) * 10) / 10))
                  : applyZoom(zoom - 0.5)
              }
              aria-label="Zoom out"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-white/15 text-white"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-12 text-center text-xs font-extrabold tabular-nums text-[#FFC220]">
              {Math.round((mode === 'loupe' ? loupeZoom : zoom) * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                mode === 'loupe'
                  ? setLoupeZoom((z) => Math.min(4.5, Math.round((z + 0.5) * 10) / 10))
                  : applyZoom(zoom + 0.5)
              }
              aria-label="Zoom in"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-white/15 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Reset zoom"
              title="Reset zoom (0)"
              className="w-6 h-6 rounded flex items-center justify-center hover:bg-white/15 text-white/80 hover:text-white ml-0.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close zoom inspector"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* BODY: INTERACTIVE CANVAS + MATERIAL DETAILS SIDEBAR */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
        {/* MAIN HIGH-RES INSPECTION STAGE */}
        <div className="lg:col-span-9 relative flex flex-col items-center justify-center p-3 sm:p-5 min-h-[340px] overflow-hidden">
          <div
            ref={stageRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => setLoupeActive(false)}
            onDoubleClick={handleDoubleClick}
            className={`relative w-full h-full max-w-[820px] max-h-[76vh] rounded-2xl overflow-hidden bg-white shadow-2xl select-none touch-none ${
              mode === 'loupe'
                ? 'cursor-crosshair'
                : zoom > 1.01
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-zoom-in'
            }`}
          >
            {/* Transformed full-res image layer */}
            <div
              className={`w-full h-full flex items-center justify-center ${
                isDragging ? '' : 'transition-transform duration-200 ease-out'
              }`}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              {isModelCrop ? (
                <StudioMedia
                  media={activeMedia}
                  tint={activeColor?.tint}
                  grayscale={activeColor.imageMode === 'obsidian-tint'}
                  className="w-full h-full"
                  priority
                />
              ) : (
                <img
                  src={activeImgSrc}
                  alt={activeMedia.alt}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                  style={{
                    transform:
                      activeMedia.type === 'macro-crop'
                        ? `scale(${activeMedia.cropScale ?? 2})`
                        : undefined,
                    transformOrigin: activeMedia.cropOrigin ?? '50% 50%',
                  }}
                />
              )}
            </div>

            {/* Optical Magnifier Loupe Overlay */}
            {mode === 'loupe' && loupeActive && !isModelCrop && (
              <div
                aria-hidden="true"
                className="hidden sm:block pointer-events-none absolute rounded-full border-2 border-[#0071CE] shadow-[0_12px_36px_rgba(0,0,0,0.45)] ring-4 ring-white/80 overflow-hidden bg-white"
                style={{
                  width: loupeSize,
                  height: loupeSize,
                  left: `calc(${pointerPct.x}% - ${loupeSize / 2}px)`,
                  top: `calc(${pointerPct.y}% - ${loupeSize / 2}px)`,
                  backgroundImage: `url("${activeImgSrc}")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundSize: `${loupeZoom * 100}%`,
                  backgroundPosition: `${pointerPct.x}% ${pointerPct.y}%`,
                }}
              >
                {/* Hairline reticle */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-5 h-px bg-[#0071CE]/70" />
                  <div className="h-5 w-px bg-[#0071CE]/70 absolute" />
                </div>
                <span className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#1D2433]/85 text-[#FFC220] text-[10px] font-extrabold tabular-nums">
                  {loupeZoom.toFixed(1)}×
                </span>
              </div>
            )}

            {/* Corner Help Hint */}
            <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1D2433]/80 backdrop-blur text-white text-[11px] font-semibold flex items-center gap-1.5">
              {mode === 'loupe' ? (
                <>
                  <Crosshair className="w-3.5 h-3.5 text-[#FFC220]" />
                  <span>Move cursor to magnify · Click to cycle zoom</span>
                </>
              ) : zoom > 1.01 ? (
                <>
                  <Hand className="w-3.5 h-3.5 text-[#FFC220]" />
                  <span>Drag to pan · Scroll to zoom · Double-click to reset</span>
                </>
              ) : (
                <>
                  <ZoomIn className="w-3.5 h-3.5 text-[#FFC220]" />
                  <span>Scroll or double-click to inspect fabric &amp; stitching</span>
                </>
              )}
            </div>

            {/* Minimap Navigator when zoomed in */}
            {mode === 'pan' && zoom > 1.05 && !isModelCrop && (
              <div
                onClick={handleMinimapInteract}
                title="Click to jump to any area"
                className="hidden sm:block absolute bottom-3 right-3 w-24 h-24 rounded-xl overflow-hidden bg-white border-2 border-[#1D2433]/80 shadow-xl cursor-pointer"
              >
                <img
                  src={activeImgSrc}
                  alt="Minimap overview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain pointer-events-none opacity-85"
                />
                <div
                  className="absolute border-2 border-[#0071CE] bg-[#0071CE]/20 rounded-[2px] pointer-events-none transition-all duration-100"
                  style={minimapRect}
                />
              </div>
            )}

            {/* Prev / Next Gallery Arrows */}
            {product.gallery.length > 1 && (
              <>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectImage(
                      (selectedImageIdx - 1 + product.gallery.length) % product.gallery.length
                    );
                  }}
                  aria-label="Previous angle"
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#1D2433] border border-[#DDE2EA] shadow-md flex items-center justify-center transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectImage((selectedImageIdx + 1) % product.gallery.length);
                  }}
                  aria-label="Next angle"
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-[#1D2433] border border-[#DDE2EA] shadow-md flex items-center justify-center transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Quick Zoom Preset Pills */}
          <div className="mt-3 flex items-center justify-center gap-2 flex-wrap">
            {mode === 'pan' ? (
              <>
                {ZOOM_PRESETS.map((preset) => {
                  const active = Math.abs(zoom - preset) < 0.15;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyZoom(preset)}
                      className={`h-8 px-3.5 rounded-full text-xs font-extrabold tabular-nums transition-colors ${
                        active
                          ? 'bg-[#FFC220] text-[#1D2433]'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      }`}
                    >
                      {preset === 1 ? '1× Fit' : `${preset}×`}
                    </button>
                  );
                })}
                {!isModelCrop && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('loupe');
                      resetView();
                    }}
                    className="sm:hidden h-8 px-3 rounded-full bg-white/10 border border-white/15 text-white text-xs font-bold inline-flex items-center gap-1"
                  >
                    <Crosshair className="w-3.5 h-3.5" />
                    <span>Loupe</span>
                  </button>
                )}
              </>
            ) : (
              [2, 2.8, 3.5, 4].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLoupeZoom(preset)}
                  className={`h-8 px-3.5 rounded-full text-xs font-extrabold tabular-nums transition-colors ${
                    Math.abs(loupeZoom - preset) < 0.15
                      ? 'bg-[#FFC220] text-[#1D2433]'
                      : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  }`}
                >
                  {preset}× Lens
                </button>
              ))
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: MATERIAL & FABRIC INSPECTOR */}
        <aside className="lg:col-span-3 bg-[#111B2E] border-t lg:border-t-0 lg:border-l border-white/10 text-white flex flex-col max-h-[34vh] lg:max-h-none overflow-y-auto">
          <div className="p-4 sm:p-5 space-y-5 flex-1">
            {/* Material Callout */}
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FFC220] mb-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Material &amp; Finish Details</span>
              </div>
              <dl className="space-y-2 text-xs bg-white/5 rounded-xl p-3 border border-white/10">
                <div className="flex justify-between gap-3">
                  <dt className="text-white/60 shrink-0">Materials</dt>
                  <dd className="text-white font-semibold text-right">{product.material}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-white/60 shrink-0">Origin</dt>
                  <dd className="text-white font-semibold text-right">{product.origin}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-white/60 shrink-0">Weight</dt>
                  <dd className="text-white font-semibold text-right">{product.weight}</dd>
                </div>
              </dl>
            </div>

            {/* Quick Inspect Zones */}
            {!isModelCrop && (
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/65 mb-2">
                  Jump to Inspection Zone
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {FOCUS_ZONES.map((zone) => {
                    const active = activeZone === zone.id;
                    return (
                      <button
                        key={zone.id}
                        type="button"
                        onClick={() => focusOnZone(zone)}
                        className={`px-2.5 py-2 rounded-lg text-left border transition-colors ${
                          active
                            ? 'bg-[#0071CE] border-[#0071CE] text-white'
                            : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
                        }`}
                      >
                        <div className="text-xs font-bold leading-tight">{zone.label}</div>
                        <div className="text-[10px] text-white/70 mt-0.5">{zone.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Colorway Switcher Inside Inspector */}
            {product.colorways.length > 1 && (
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-white/65 mb-2">
                  Inspect Colorway: <span className="text-white">{activeColor.name}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {product.colorways.map((color, idx) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => {
                        onSelectColor(idx);
                        if (color.imageMode === 'secondary' && product.gallery.length > 1) {
                          onSelectImage(1);
                        } else {
                          onSelectImage(0);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                        selectedColorIdx === idx
                          ? 'bg-white text-[#1D2433] border-white'
                          : 'bg-white/5 text-white border-white/15 hover:bg-white/15'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-black/25"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span>{color.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Gallery Angle Thumbnails */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-white/65 mb-2">
                All Angles ({product.gallery.length})
              </div>
              <div className="grid grid-cols-4 gap-2">
                {product.gallery.map((m, idx) => (
                  <button
                    key={`zoom-thumb-${idx}`}
                    type="button"
                    onClick={() => onSelectImage(idx)}
                    aria-label={`Inspect angle ${idx + 1}`}
                    className={`aspect-square rounded-lg overflow-hidden border-2 bg-white transition-all ${
                      idx === selectedImageIdx
                        ? 'border-[#FFC220] scale-[1.03]'
                        : 'border-white/20 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <StudioMedia
                      media={m}
                      tint={activeColor?.tint}
                      grayscale={activeColor.imageMode === 'obsidian-tint'}
                      className="w-full h-full"
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Quick Purchase Bar */}
          <div className="p-4 border-t border-white/10 bg-[#0B1220] space-y-2.5 shrink-0">
            <div className="flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-extrabold text-white tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {savings > 0 && (
                  <span className="text-[11px] font-bold text-[#86EFAC] tabular-nums">
                    Save {formatPrice(savings)}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-white/65">Size {selectedSize}</span>
            </div>
            <button
              type="button"
              disabled={availableQty <= 0}
              onClick={onAddToCart}
              className="w-full h-10 rounded-full bg-[#0071CE] hover:bg-[#0059A3] disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{availableQty > 0 ? 'Add to cart' : 'Out of stock'}</span>
            </button>
            <div className="hidden lg:block text-[10px] text-white/45 text-center">
              Shortcuts: Scroll zoom · L loupe · ← → angles · Esc close
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
