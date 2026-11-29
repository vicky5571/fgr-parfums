'use client';

import React from 'react';
import type { BespokeFormula, FragranceNote } from '../../types/index.ts';
import { deriveFluidChromaticTheme, deriveAnimatedLiquidSlots } from '../../lib/bespoke.ts';
import { getBottleGeometry } from '../../lib/bottle-geometry.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface LiveBottleMockupProps {
  formula: BespokeFormula;
  notesCatalog?: FragranceNote[];
  isLargeBottle?: boolean;
  vesselLabel?: string;
  className?: string;
}

export const LiveBottleMockup = React.memo(function LiveBottleMockup({
  formula,
  notesCatalog,
  isLargeBottle,
  vesselLabel,
  className = '',
}: LiveBottleMockupProps) {
  const { t } = useLanguage();
  const { glowColor } = deriveFluidChromaticTheme(formula, notesCatalog);
  const is50ml = isLargeBottle ?? (formula.vesselId !== undefined ? formula.vesselId === 2 : formula.vesselSize >= 50);
  const sizeText = vesselLabel?.trim() || `${formula.vesselSize}ml`;
  const b = getBottleGeometry(is50ml);
  const liquid = deriveAnimatedLiquidSlots(formula, notesCatalog, b);
  const hasLiquid = liquid.hasLiquid;
  const activeGlow = hasLiquid ? glowColor : '#8A8177';

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      {/* Ambient background glow (zero filter:blur) */}
      <div
        className={`pointer-events-none absolute h-80 w-80 rounded-full transition-opacity duration-500 ${
          hasLiquid ? 'opacity-100' : 'opacity-40'
        }`}
        style={{
          background: `radial-gradient(closest-side, color-mix(in srgb, ${activeGlow} 32%, transparent) 0%, color-mix(in srgb, ${activeGlow} 12%, transparent) 52%, transparent 74%)`,
        }}
        aria-hidden="true"
      />

      {/* SVG Flacon Vessel */}
      <svg
        viewBox="0 0 320 460"
        className="relative z-10 w-full max-w-[280px] sm:max-w-[320px]"
        aria-label={t.bespoke.mockup.ariaLabel(sizeText)}
      >
        <defs>
          <clipPath id="bottleLiquidClip">
            <rect
              x={b.liquidX}
              y={b.liquidY}
              width={b.liquidW}
              height={b.liquidH}
              rx={b.liquidRx}
              className="transition-[x,y,width,height,rx] duration-300"
            />
          </clipPath>

          <linearGradient id="glassReflection" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
            <stop offset="25%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.12" />
          </linearGradient>

          <linearGradient id="capMetal" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#404040" />
            <stop offset="45%" stopColor="#737373" />
            <stop offset="70%" stopColor="#A3A3A3" />
            <stop offset="100%" stopColor="#262626" />
          </linearGradient>
        </defs>

        {/* Atomizer Spray Head Cap */}
        <rect
          x={b.capX}
          y={b.capY}
          width={b.capW}
          height={b.capH}
          rx="4"
          fill="url(#capMetal)"
          stroke="#171717"
          strokeWidth="1"
          className="transition-[x,y,width,height] duration-300"
        />
        <rect x={b.capX + 4} y={b.capY + 8} width={b.capW - 8} height="3" fill="#171717" opacity="0.4" className="transition-[x,y,width] duration-300" />
        <rect x={b.capX + 4} y={b.capY + 16} width={b.capW - 8} height="3" fill="#171717" opacity="0.4" className="transition-[x,y,width] duration-300" />

        {/* Collar Ring */}
        <rect
          x={b.collarX}
          y={b.collarY}
          width={b.collarW}
          height={b.collarH}
          rx="3"
          fill="url(#capMetal)"
          stroke="#171717"
          strokeWidth="1"
          className="transition-[x,y,width,height] duration-300"
        />
        {/* Collar Subtle Metallic Inset Groove */}
        <rect
          x={b.collarX + 3}
          y={b.collarY + Math.round(b.collarH / 2) - 1}
          width={b.collarW - 6}
          height={2}
          rx={1}
          fill="#171717"
          opacity="0.6"
          className="transition-[x,y,width] duration-300"
        />

        {/* Glass Shoulder & Body Outline */}
        <rect
          x={b.bodyX}
          y={b.bodyY}
          width={b.bodyW}
          height={b.bodyH}
          rx={b.bodyRx}
          fill="#0C0D11"
          stroke="#262626"
          strokeWidth="2"
          className="transition-[x,y,width,height,rx] duration-300"
        />

        {/* Empty Flacon Interior Cavity */}
        <rect
          x={b.liquidX}
          y={b.liquidY}
          width={b.liquidW}
          height={b.liquidH}
          rx={b.liquidRx}
          fill="#0A0B0E"
          opacity="0.75"
          className="transition-[x,y,width,height,rx] duration-300"
        />

        {/* Stratified Compounding Liquid Layers */}
        <g clipPath="url(#bottleLiquidClip)">
          {liquid.slots.map((slot) => (
            <rect
              key={slot.key}
              x={b.liquidX}
              y={slot.y}
              width={b.liquidW}
              height={slot.height}
              fill={slot.color}
              opacity={slot.opacity}
              className="transition-[height,y,opacity,fill] duration-300 ease-out pointer-events-none"
            />
          ))}

          {/* Liquid Surface Meniscus Line */}
          <rect
            x={b.liquidX}
            y={liquid.meniscusY - 1}
            width={b.liquidW}
            height="2"
            fill="#FFFFFF"
            opacity={liquid.meniscusOpacity}
            className="transition-[y,opacity,width] duration-300 ease-out pointer-events-none"
          />
        </g>

        {/* Glass reflection highlight */}
        <rect
          x={b.glassX}
          y={b.glassY}
          width={b.glassW}
          height={b.glassH}
          rx={b.glassRx}
          fill="url(#glassReflection)"
          pointerEvents="none"
          className="transition-[x,y,width,height,rx] duration-300"
        />

        {/* Cutout Real Wax Seal Emblem */}
        <g
          style={{
            transform: `translate3d(${b.sealX}px, ${b.sealY}px, 0) scale(${b.sealScale})`,
            transformOrigin: '0 0',
            transition: 'transform 300ms cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <image
            href="/images/brand/wax-seal.webp"
            x="0"
            y="0"
            width="124"
            height="135"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      </svg>

      {/* Caption pill below mockup */}
      <div className="mt-3 flex items-center gap-2 font-mono text-[10px] text-[var(--muted)]">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--gold)]" />
        <span>{sizeText}</span>
        <span className="text-[var(--line)]">&middot;</span>
        <span>{formula.concentration === 'EXTRAIT_DE_PARFUM' ? t.bespoke.mockup.extrait : t.bespoke.mockup.edp}</span>
      </div>
    </div>
  );
});
