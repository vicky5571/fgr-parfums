'use client';

import React from 'react';
import type { BespokeFormula, FragranceNote } from '../../types/index.ts';
import { deriveFluidChromaticTheme } from '../../lib/bespoke.ts';
import { getBottleGeometry, WAX_SEAL_CONFIG } from '../../lib/bottle-geometry.ts';

interface LiveBottleMockupProps {
  formula: BespokeFormula;
  notesCatalog?: FragranceNote[];
  className?: string;
}

export function LiveBottleMockup({ formula, notesCatalog, className = '' }: LiveBottleMockupProps) {
  const { topColor, middleColor, baseColor, glowColor } = deriveFluidChromaticTheme(
    formula,
    notesCatalog
  );
  const seal = WAX_SEAL_CONFIG[formula.waxSealColor] || WAX_SEAL_CONFIG.AMBER;
  const is50ml = formula.vesselSize === 50;
  const b = getBottleGeometry(is50ml);

  return (
    <div className={`relative flex flex-col items-center justify-center ${className}`}>
      {/* Ambient background glow */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full opacity-35 blur-3xl transition-colors duration-700"
        style={{ backgroundColor: glowColor }}
        aria-hidden="true"
      />

      {/* SVG Flacon Vessel */}
      <svg
        viewBox="0 0 320 460"
        className="relative z-10 w-full max-w-[280px] sm:max-w-[320px] drop-shadow-2xl"
        aria-label={`Visual botol bespoke ${formula.formulaTitle || 'Atelier'} ${formula.vesselSize}ml`}
      >
        <defs>
          <linearGradient id="bespokeFluid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={topColor} stopOpacity="0.88" />
            <stop offset="50%" stopColor={middleColor} stopOpacity="0.92" />
            <stop offset="100%" stopColor={baseColor} stopOpacity="0.96" />
          </linearGradient>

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
        <line
          x1={b.collarX}
          y1={b.collarY + b.collarH / 2}
          x2={b.collarX + b.collarW}
          y2={b.collarY + b.collarH / 2}
          stroke="#D97706"
          strokeWidth="1.5"
          opacity="0.75"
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

        {/* Liquid Container (Fully filled bottle in both 30ml and 50ml) */}
        <rect
          x={b.liquidX}
          y={b.liquidY}
          width={b.liquidW}
          height={b.liquidH}
          rx={b.liquidRx}
          fill="url(#bespokeFluid)"
          className="transition-all duration-500"
        />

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
        <g transform={`translate(${b.sealX}, ${b.sealY})`} className="transition-all duration-500">
          <circle cx={b.sealR} cy={b.sealR} r={b.sealR} fill={seal.fill} stroke={seal.ring} strokeWidth="1.5" />
          <circle cx={b.sealR} cy={b.sealR} r={b.sealR - 4} fill="none" stroke={seal.ring} strokeWidth="0.8" strokeDasharray="2 2" />
          <text
            x={b.sealR}
            y={b.sealR + 3.5}
            textAnchor="middle"
            fill={seal.text}
            fontSize={b.sealR > 14 ? '8' : '7'}
            fontFamily="monospace"
            fontWeight="bold"
            letterSpacing="1"
          >
            FRG
          </text>
        </g>

        {/* Parchment Center Label */}
        <g transform={`translate(${b.lblX}, ${b.lblY})`} className="transition-all duration-500">
          <rect
            x="0"
            y="0"
            width={b.lblW}
            height={b.lblH}
            rx="6"
            fill="#090A0E"
            stroke="#262626"
            strokeWidth="1"
            opacity="0.94"
          />
          <rect x="4" y="4" width={b.lblW - 8} height={b.lblH - 8} rx="4" fill="none" stroke="#D97706" strokeWidth="0.6" opacity="0.4" />

          {/* Label Header */}
          <text
            x={b.cx}
            y="24"
            textAnchor="middle"
            fill="#A3A3A3"
            fontSize="7"
            fontFamily="monospace"
            letterSpacing="2.2"
          >
            ATELIER PRIVÉ
          </text>

          {/* Formula Title */}
          <text
            x={b.cx}
            y={b.tTitleY}
            textAnchor="middle"
            fill="#FDE68A"
            fontSize={b.tTitleSize}
            fontFamily="serif"
            fontWeight="600"
            letterSpacing="1.2"
          >
            {formula.formulaTitle.trim() || 'FORMULA PRIVAT'}
          </text>

          {/* Customer Inscription */}
          <text
            x={b.cx}
            y={b.tInscY}
            textAnchor="middle"
            fill="#9CA3AF"
            fontSize={b.tInscSize}
            fontFamily="serif"
            fontStyle="italic"
          >
            {formula.inscription.trim() ? `"${formula.inscription.trim()}"` : 'Edisi Khusus Peracikan'}
          </text>

          {/* Hairline Divider */}
          <line x1={b.divX1} y1={b.divY} x2={b.divX2} y2={b.divY} stroke="#404040" strokeWidth="0.75" />

          {/* Specs Footer */}
          <text
            x={b.cx}
            y={b.tSpecY}
            textAnchor="middle"
            fill="#D4D4D4"
            fontSize={b.tSpecSize}
            fontFamily="monospace"
            letterSpacing="1.5"
          >
            {formula.vesselSize}ML · {formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'EXTRAIT (35%)' : 'EAU DE PARFUM (20%)'}
          </text>

          <text
            x={b.cx}
            y={b.tSubY}
            textAnchor="middle"
            fill="#737373"
            fontSize={b.tSubSize}
            fontFamily="monospace"
            letterSpacing="1"
          >
            FRG PARFUME NUSANTARA
          </text>
        </g>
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
