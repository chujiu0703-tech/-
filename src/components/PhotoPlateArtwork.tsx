import React from 'react';
import { ASSET_URLS } from '../game/chapters';
import type { DevelopMethod, DodgeBurnSpot } from '../game/types';

interface PhotoPlateArtworkProps {
  motif: 'family' | 'letter' | 'piano' | 'train' | 'medical' | 'finale';
  photoUrl?: string;
  developMethod?: DevelopMethod;
  clarity?: number; // 0..1
  className?: string;
  dodgeBurnSpots?: DodgeBurnSpot[];
  retouchedSpots?: string[];
  onRetouchSpot?: (spotId: string) => void;
}

const MOTIF_FALLBACK_URL: Record<PhotoPlateArtworkProps['motif'], string> = {
  family: ASSET_URLS.realFamily,
  letter: ASSET_URLS.realRainLetter,
  piano: ASSET_URLS.realPianoTape,
  train: ASSET_URLS.titleBg,
  medical: ASSET_URLS.darkroomBench,
  finale: ASSET_URLS.realGrandmaDarkroom,
};

/**
 * Authentic 1988-1998 archival photographic print with deckled ivory border,
 * emulsion chemistry toning (silver-gelatin or cyanotype Prussian blue),
 * corner photo-album mounting tabs, and optional Dodge & Burn retouch targets.
 */
export const PhotoPlateArtwork: React.FC<PhotoPlateArtworkProps> = ({
  motif,
  photoUrl,
  developMethod = 'silver',
  clarity = 1,
  className = '',
  dodgeBurnSpots,
  retouchedSpots = [],
  onRetouchSpot,
}) => {
  const isCyan = developMethod === 'cyanotype';
  const src = photoUrl ?? MOTIF_FALLBACK_URL[motif];
  const blurPx = Math.max(0, (1 - clarity) * 5.0);
  const opacity = 0.2 + clarity * 0.8;

  const photoFilter = isCyan
    ? `blur(${blurPx.toFixed(1)}px) grayscale(1) contrast(1.16) sepia(1) hue-rotate(174deg) saturate(1.85) brightness(0.9)`
    : `blur(${blurPx.toFixed(1)}px) sepia(${(0.32 - clarity * 0.14).toFixed(2)}) contrast(${(
        0.92 +
        clarity * 0.14
      ).toFixed(2)}) brightness(${(0.94 + clarity * 0.06).toFixed(2)})`;

  return (
    <div
      className={`relative w-full overflow-hidden rounded border border-black/20 p-2.5 shadow-md select-none ${
        isCyan ? 'bg-[#0E2439]' : 'bg-[#F4ECE0]'
      } ${className}`}
      role="img"
      aria-label={`底片实景影像：${motif}`}
    >
      {/* Photo-album corner mount accents */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-1.5 top-1.5 h-3 w-3 border-l-2 border-t-2 ${
          isCyan ? 'border-[#7CC4FA]/65' : 'border-[#8C6D50]/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-1.5 top-1.5 h-3 w-3 border-r-2 border-t-2 ${
          isCyan ? 'border-[#7CC4FA]/65' : 'border-[#8C6D50]/55'
        }`}
      />

      {/* Real AI photograph plate */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm bg-[#1A1512]">
        <img
          src={src}
          alt={`1998 银盐照相馆相片 (${motif})`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-all duration-300"
          style={{
            filter: photoFilter,
            opacity,
          }}
        />

        {/* Subtle analog edge vignette & emulsion light leak */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: isCyan
              ? 'radial-gradient(circle at center, transparent 58%, rgba(8,22,38,0.48) 100%)'
              : 'radial-gradient(circle at center, transparent 56%, rgba(36,24,14,0.34) 100%)',
          }}
        />

        {/* Interactive Dodge & Burn emulsion flaw targets */}
        {dodgeBurnSpots &&
          dodgeBurnSpots.map((spot) => {
            const done = retouchedSpots.includes(spot.id);
            return (
              <button
                key={spot.id}
                type="button"
                disabled={done || !onRetouchSpot}
                onClick={(e) => {
                  e.stopPropagation();
                  onRetouchSpot?.(spot.id);
                }}
                style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                aria-label={`${spot.label} (${spot.mode === 'dodge' ? '遮挡减光' : '局部加曝'})`}
                className={`absolute z-30 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-md transition-all whitespace-nowrap ${
                  done
                    ? 'border-emerald-400/70 bg-emerald-950/80 text-emerald-200'
                    : spot.mode === 'dodge'
                      ? 'border-amber-300 bg-black/80 text-amber-200 hover:scale-105'
                      : 'border-sky-300 bg-black/80 text-sky-200 hover:scale-105'
                }`}
              >
                {done
                  ? `✓ ${spot.label}`
                  : spot.mode === 'dodge'
                    ? `◐ ${spot.label}`
                    : `◑ ${spot.label}`}
              </button>
            );
          })}
      </div>

      {/* Archival film margin stamp */}
      <div
        className={`mt-1.5 flex items-center justify-between gap-2 font-meter text-[9px] tracking-wider ${
          isCyan ? 'text-[#9DC5E8]/85' : 'text-[#745B47]'
        }`}
      >
        <span className="truncate">
          {isCyan ? 'CYANOTYPE · 18.8℃' : 'LUCKY SHD 100 · 临水巷暗房'}
        </span>
        <span className="shrink-0">1998</span>
      </div>
    </div>
  );
};
