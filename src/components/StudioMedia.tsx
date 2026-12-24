import { useEffect, useId, useState } from 'react';
import { ColorTint, ProductMediaSource } from '../types/store';
import { getRecoloredImageUrl } from '../utils/recolor';

interface StudioMediaProps {
  media: ProductMediaSource;
  className?: string;
  imgClassName?: string;
  grayscale?: boolean;
  tint?: ColorTint;
  priority?: boolean;
}

/**
 * Exact SVG viewBox crop coordinates (logical 1600 x 900 space) isolating each
 * full-body model cleanly from lookbook_lineup_1797957848716.jpg with zero
 * neighboring model intrusion and feathered studio-white side blending.
 */
const MODEL_CROPS: Record<0 | 1 | 2 | 3, { x: number; width: number }> = {
  0: { x: 42, width: 325 },
  1: { x: 440, width: 325 },
  2: { x: 842, width: 325 },
  3: { x: 1238, width: 325 },
};

export function StudioMedia({
  media,
  className = '',
  imgClassName = '',
  grayscale = false,
  tint = 'none',
  priority = false,
}: StudioMediaProps) {
  const [failed, setFailed] = useState(false);
  const [recoloredSrc, setRecoloredSrc] = useState<string | null>(null);
  const uid = useId().replace(/:/g, '');

  const effectiveTint: ColorTint =
    tint && tint !== 'none' ? tint : grayscale ? 'obsidian' : 'none';

  useEffect(() => {
    setFailed(false);
  }, [media.src]);

  useEffect(() => {
    let cancelled = false;
    if (effectiveTint === 'none') {
      setRecoloredSrc(null);
      return;
    }

    getRecoloredImageUrl(media.src, effectiveTint).then((url) => {
      if (!cancelled) {
        setRecoloredSrc(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [media.src, effectiveTint]);

  const activeSrc = effectiveTint !== 'none' && recoloredSrc ? recoloredSrc : media.src;

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2F4F7] text-[#1D2433] px-6 text-center ${className}`}
        role="img"
        aria-label={media.alt}
      >
        <span className="font-display text-lg font-extrabold tracking-tight text-[#0071CE]">
          NOIRÉ
        </span>
        <span className="mt-2 w-6 h-0.5 bg-[#FFC220]" aria-hidden="true" />
        <span className="mt-2.5 text-xs text-[#5A6478] max-w-[18rem] leading-relaxed">
          {media.alt}
        </span>
      </div>
    );
  }

  // Seamless isolated full-body model portrait from the 4-model gallery lineup
  if (media.type === 'model-crop' && media.modelIndex !== undefined) {
    const crop = MODEL_CROPS[media.modelIndex];
    const clipId = `model-clip-${uid}-${media.modelIndex}`;
    const maskGradId = `model-feather-${uid}-${media.modelIndex}`;
    const maskId = `model-mask-${uid}-${media.modelIndex}`;
    const padX = 165;
    const vbX = crop.x - padX;
    const vbWidth = crop.width + padX * 2;
    const vbY = 18;
    const vbHeight = 872;
    const bgHex = media.bgTone || '#F6F6F6';

    return (
      <div
        className={`relative overflow-hidden select-none ${className}`}
        style={{ backgroundColor: bgHex }}
      >
        <svg
          viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
          className={`w-full h-full block transition-transform duration-300 editorial-ease ${imgClassName}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={media.alt}
        >
          <defs>
            <linearGradient id={maskGradId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="black" />
              <stop offset="10%" stopColor="white" />
              <stop offset="90%" stopColor="white" />
              <stop offset="100%" stopColor="black" />
            </linearGradient>
            <mask id={maskId}>
              <rect
                x={crop.x}
                y={0}
                width={crop.width}
                height={900}
                fill={`url(#${maskGradId})`}
              />
            </mask>
            <clipPath id={clipId}>
              <rect x={crop.x} y={0} width={crop.width} height={900} />
            </clipPath>
          </defs>
          <rect x={vbX} y={vbY} width={vbWidth} height={vbHeight} fill={bgHex} />
          <g clipPath={`url(#${clipId})`} mask={`url(#${maskId})`}>
            <image
              href={activeSrc}
              x={0}
              y={0}
              width={1600}
              height={900}
              preserveAspectRatio="xMidYMid slice"
              onError={() => setFailed(true)}
            />
          </g>
        </svg>
      </div>
    );
  }

  // High-resolution zoomed macro view
  if (media.type === 'macro-crop') {
    const scale = media.cropScale ?? 2;
    const origin = media.cropOrigin ?? '50% 50%';
    return (
      <div
        className={`relative overflow-hidden ${className}`}
        style={{ backgroundColor: media.bgTone || '#FFFFFF' }}
      >
        <img
          src={activeSrc}
          alt={media.alt}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-transform duration-300 editorial-ease ${imgClassName}`}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: origin,
          }}
        />
      </div>
    );
  }

  // Standard full studio or editorial photograph
  const isContain = media.fit === 'contain';
  return (
    <div
      className={`relative overflow-hidden ${isContain ? 'p-2' : ''} ${className}`}
      style={{ backgroundColor: media.bgTone || '#FFFFFF' }}
    >
      <img
        src={activeSrc}
        alt={media.alt}
        referrerPolicy="no-referrer"
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={`w-full h-full ${isContain ? 'object-contain' : 'object-cover'} transition-transform duration-300 editorial-ease ${imgClassName}`}
        style={{
          objectPosition: media.objectPosition ?? '50% 50%',
        }}
      />
    </div>
  );
}
