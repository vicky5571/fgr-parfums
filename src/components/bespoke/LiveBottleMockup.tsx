'use client';

import React from 'react';
import type { BespokeFormula, FragranceNote } from '../../types/index.ts';
import { deriveFluidChromaticTheme } from '../../lib/bespoke.ts';

interface LiveBottleMockupProps {
  formula: BespokeFormula;
  notesCatalog?: FragranceNote[];
  className?: string;
}

const WAX_SEAL_CONFIG = {
  BURGUNDY: { fill: '#6B1111', ring: '#991B1B', text: '#FCA5A5', name: 'Burgundy Crimson' },
  OBSIDIAN: { fill: '#141414', ring: '#383838', text: '#E5E5E5', name: 'Obsidian Black' },
  AMBER: { fill: '#92400E', ring: '#D97706', text: '#FDE68A', name: 'Imperial Amber' },
};

export function LiveBottleMockup({ formula, notesCatalog, className = '' }: LiveBottleMockupProps) {
  const { topColor, middleColor, baseColor, glowColor } = deriveFluidChromaticTheme(
    formula,
    notesCatalog
  );
  const seal = WAX_SEAL_CONFIG[formula.waxSealColor] || WAX_SEAL_CONFIG.AMBER;
  const is50ml = formula.vesselSize === 50;
  const fluidHeight = is50ml ? 220 : 175;
  const fluidY = 175 + (220 - fluidHeight);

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
        className="relative z-10 w-full max-w-[280px] sm:max-w-[320px] drop-shadow-2xl transition-all duration-500"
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
        <rect x="135" y="24" width="50" height="48" rx="4" fill="url(#capMetal)" stroke="#171717" strokeWidth="1" />
        <rect x="139" y="32" width="42" height="3" fill="#171717" opacity="0.4" />
        <rect x="139" y="40" width="42" height="3" fill="#171717" opacity="0.4" />

        {/* Collar Ring */}
        <rect x="125" y="72" width="70" height="18" rx="3" fill="url(#capMetal)" stroke="#171717" strokeWidth="1" />
        <line x1="125" y1="81" x2="195" y2="81" stroke="#D97706" strokeWidth="1.5" opacity="0.75" />

        {/* Glass Shoulder & Body Outline */}
        <rect
          x="45"
          y="90"
          width="230"
          height="330"
          rx="24"
          fill="#0C0D11"
          stroke="#262626"
          strokeWidth="2"
        />

        {/* Liquid Container */}
        <rect
          x="55"
          y={fluidY}
          width="210"
          height={fluidHeight}
          rx="16"
          fill="url(#bespokeFluid)"
          className="transition-all duration-700"
        />

        {/* Glass reflection highlight */}
        <rect
          x="53"
          y="98"
          width="214"
          height="314"
          rx="18"
          fill="url(#glassReflection)"
          pointerEvents="none"
        />

        {/* Wax Seal Shoulder Emblem */}
        <g transform="translate(70, 116)" className="transition-all duration-500">
          <circle cx="16" cy="16" r="15" fill={seal.fill} stroke={seal.ring} strokeWidth="1.5" />
          <circle cx="16" cy="16" r="11" fill="none" stroke={seal.ring} strokeWidth="0.8" strokeDasharray="2 2" />
          <text
            x="16"
            y="20"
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
        <g transform="translate(68, 195)">
          <rect
            x="0"
            y="0"
            width="184"
            height="150"
            rx="6"
            fill="#090A0E"
            stroke="#262626"
            strokeWidth="1"
            opacity="0.94"
          />
          <rect x="4" y="4" width="176" height="142" rx="4" fill="none" stroke="#D97706" strokeWidth="0.6" opacity="0.4" />

          {/* Label Header */}
          <text
            x="92"
            y="26"
            textAnchor="middle"
            fill="#A3A3A3"
            fontSize="7.5"
            fontFamily="monospace"
            letterSpacing="2.5"
          >
            ATELIER PRIVÉ
          </text>

          {/* Formula Title */}
          <text
            x="92"
            y="54"
            textAnchor="middle"
            fill="#FDE68A"
            fontSize="11.5"
            fontFamily="serif"
            fontWeight="600"
            letterSpacing="1.2"
          >
            {formula.formulaTitle.trim() || 'FORMULA PRIVAT'}
          </text>

          {/* Customer Inscription */}
          <text
            x="92"
            y="75"
            textAnchor="middle"
            fill="#9CA3AF"
            fontSize="8"
            fontFamily="serif"
            fontStyle="italic"
          >
            {formula.inscription.trim() ? `"${formula.inscription.trim()}"` : 'Edisi Khusus Peracikan'}
          </text>

          {/* Hairline Divider */}
          <line x1="30" y1="92" x2="154" y2="92" stroke="#404040" strokeWidth="0.75" />

          {/* Specs Footer */}
          <text
            x="92"
            y="112"
            textAnchor="middle"
            fill="#D4D4D4"
            fontSize="7"
            fontFamily="monospace"
            letterSpacing="1.5"
          >
            {formula.vesselSize}ML · {formula.concentration === 'EXTRAIT_DE_PARFUM' ? 'EXTRAIT (35%)' : 'EAU DE PARFUM (20%)'}
          </text>

          <text
            x="92"
            y="130"
            textAnchor="middle"
            fill="#737373"
            fontSize="6.5"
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
