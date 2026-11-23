'use client';

import React from 'react';
import type { BespokeFormula, FragranceNote } from '../../types/index.ts';
import { deriveFluidChromaticTheme, deriveStratifiedLiquidLayers } from '../../lib/bespoke.ts';
import { getBottleGeometry, WAX_SEAL_CONFIG } from '../../lib/bottle-geometry.ts';
import { BottleLabel } from './BottleLabel.tsx';

interface LiveBottleMockupProps {
  formula: BespokeFormula;
  notesCatalog?: FragranceNote[];
  className?: string;
}

export function LiveBottleMockup({ formula, notesCatalog, className = '' }: LiveBottleMockupProps) {
  const { glowColor } = deriveFluidChromaticTheme(formula, notesCatalog);
  const seal = WAX_SEAL_CONFIG[formula.waxSealColor] || WAX_SEAL_CONFIG.AMBER;
  const is50ml = formula.vesselSize === 50;
  const b = getBottleGeometry(is50ml);
  const stratified = deriveStratifiedLiquidLayers(formula, notesCatalog, b);
  const hasLiquid = stratified.layers.length > 0;

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      {/* Ambient background glow */}
      <div
        className={`pointer-events-none absolute h-72 w-72 rounded-full blur-3xl transition-all duration-700 ${
          hasLiquid ? 'opacity-35' : 'opacity-10'
        }`}
        style={{ backgroundColor: hasLiquid ? glowColor : '#404040' }}
        aria-hidden="true"
      />

      {/* SVG Flacon Vessel */}
      <svg
        viewBox="0 0 320 460"
        className="relative z-10 w-full max-w-[280px] sm:max-w-[320px] drop-shadow-2xl"
        aria-label={`Visual botol bespoke ${formula.formulaTitle || 'Atelier'} ${formula.vesselSize}ml`}
      >
        <defs>
          <clipPath id="bottleLiquidClip">
            <rect
              x={b.liquidX}
              y={b.liquidY}
              width={b.liquidW}
              height={b.liquidH}
              rx={b.liquidRx}
              className="transition-all duration-500"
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
          className="transition-all duration-500"
        />
        <rect x={b.capX + 4} y={b.capY + 8} width={b.capW - 8} height="3" fill="#171717" opacity="0.4" className="transition-all duration-500" />
        <rect x={b.capX + 4} y={b.capY + 16} width={b.capW - 8} height="3" fill="#171717" opacity="0.4" className="transition-all duration-500" />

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
          className="transition-all duration-500"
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
          className="transition-all duration-500"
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
          className="transition-all duration-500"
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
          className="transition-all duration-500"
        />

        {/* Stratified Compounding Liquid Layers */}
        <g clipPath="url(#bottleLiquidClip)">
          {stratified.layers.map((layer) => (
            <rect
              key={layer.id}
              x={b.liquidX}
              y={layer.y}
              width={b.liquidW}
              height={layer.height}
              fill={layer.color}
              opacity="0.88"
              className="transition-all duration-500 ease-out"
            />
          ))}

          {/* Liquid Surface Meniscus Line */}
          {stratified.meniscusY !== null && (
            <rect
              x={b.liquidX}
              y={stratified.meniscusY - 1}
              width={b.liquidW}
              height="2"
              fill="#FFFFFF"
              opacity="0.25"
              className="transition-all duration-500 ease-out"
            />
          )}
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
          className="transition-all duration-500"
        />

        {/* Wax Seal Shoulder Emblem */}
        <g
          style={{
            transform: `translate3d(${b.sealX}px, ${b.sealY}px, 0) scale(${b.sealScale})`,
            transformOrigin: '0 0',
            transition: 'transform 500ms cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <circle cx="16" cy="16" r="15" fill={seal.fill} stroke={seal.ring} strokeWidth="1.5" />
          <circle cx="16" cy="16" r="11" fill="none" stroke={seal.ring} strokeWidth="0.8" strokeDasharray="2 2" />
          <text
            x="16"
            y="19.5"
            textAnchor="middle"
            fill={seal.text}
            fontSize="8"
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="1"
          >
            FRG
          </text>
        </g>

        {/* Parchment Center Label */}
        <BottleLabel b={b} formula={formula} />
      </svg>

      {/* Caption pill below mockup */}
      <div className="mt-3 flex items-center gap-2 font-mono text-[10px] text-neutral-400">
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: seal.ring }} />
        <span>Segel Lilin: {seal.name}</span>
        <span className="text-neutral-600">·</span>
        <span>{formula.vesselSize}ml {formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'Extrait' : 'EDP'}</span>
      </div>
    </div>
  );
}
