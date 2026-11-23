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
        transform: `translate3d(${b.lblX}px, ${b.lblY}px, 0)`,
        transition: 'transform 500ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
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
        className="transition-all duration-500"
      />
      <rect
        x="4"
        y="4"
        width={b.lblW - 8}
        height={b.lblH - 8}
        rx="4"
        fill="none"
        stroke="#D97706"
        strokeWidth="0.6"
        opacity="0.4"
        className="transition-all duration-500"
      />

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
      <rect
        x={b.divX1}
        y={b.divY}
        width={b.divX2 - b.divX1}
        height={1}
        fill="#404040"
        opacity={0.8}
        className="transition-all duration-500"
      />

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
  );
}
