'use client';

import React from 'react';
import type { BespokeFormula } from '../../types/index.ts';
import type { BottleGeometry } from '../../lib/bottle-geometry.ts';

interface BottleLabelProps {
  b: BottleGeometry;
  formula: BespokeFormula;
}

export function BottleLabel({ b, formula }: BottleLabelProps) {
  return (
    <g
      style={{
        transform: `translate3d(${b.lblX}px, ${b.lblY}px, 0) scale(${b.lblScale})`,
        transformOrigin: '0 0',
        transition: 'transform 500ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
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
      <rect
        x="4"
        y="4"
        width="176"
        height="142"
        rx="4"
        fill="none"
        stroke="#D97706"
        strokeWidth="0.6"
        opacity="0.4"
      />

      {/* Label Header */}
      <text
        x="92"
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
      <rect
        x="30"
        y="92"
        width="124"
        height="1"
        fill="#404040"
        opacity="0.8"
      />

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
  );
}
