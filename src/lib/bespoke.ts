import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  FragranceNote,
} from '../types/index.ts';
import type { BottleGeometry } from './bottle-geometry.ts';
import {
  INGREDIENT_COLOR_MAP,
  getIngredientColor,
  deriveFluidChromaticTheme,
} from './bespoke-colors.ts';

export { INGREDIENT_COLOR_MAP, getIngredientColor, deriveFluidChromaticTheme };

export interface LiquidLayer {
  id: string;
  noteName: string;
  tier: 'top' | 'heart' | 'base';
  color: string;
  y: number;
  height: number;
}

export interface StratifiedLiquidResult {
  layers: LiquidLayer[];
  totalFillHeight: number;
  meniscusY: number | null;
}

export function deriveStratifiedLiquidLayers(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'> & {
    accordRatios?: BespokeRatios;
    ratios?: BespokeRatios;
  },
  notesCatalog?: FragranceNote[],
  geometry?: Pick<BottleGeometry, 'liquidY' | 'liquidH'>
): StratifiedLiquidResult {
  const liquidY = geometry?.liquidY ?? 104;
  const liquidH = geometry?.liquidH ?? 306;
  const bottomY = liquidY + liquidH;

  const ratios = formula.accordRatios || formula.ratios || ACCORD_PRESETS.BALANCED_HARMONY;
  const baseNotes = formula.baseNotes || [];
  const heartNotes = formula.heartNotes || [];
  const topNotes = formula.topNotes || [];

  const totalNotes = baseNotes.length + heartNotes.length + topNotes.length;
  if (totalNotes === 0) {
    return { layers: [], totalFillHeight: 0, meniscusY: null };
  }

  const tierConfigs: Array<{
    tier: 'base' | 'heart' | 'top';
    notes: string[];
    ratio: number;
  }> = [
    { tier: 'base', notes: baseNotes, ratio: ratios.base },
    { tier: 'heart', notes: heartNotes, ratio: ratios.heart },
    { tier: 'top', notes: topNotes, ratio: ratios.top },
  ];

  const layers: LiquidLayer[] = [];
  let currentY = bottomY;

  for (const { tier, notes, ratio } of tierConfigs) {
    if (notes.length === 0) continue;
    const subHeight = ((ratio / 100) * liquidH) / notes.length;

    for (let i = 0; i < notes.length; i++) {
      const noteName = notes[i];
      const layerH = Math.round(subHeight * 10) / 10;
      const layerY = Math.round((currentY - subHeight) * 10) / 10;
      currentY = layerY;

      layers.push({
        id: `${tier}-${i}-${noteName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        noteName,
        tier,
        color: getIngredientColor(noteName, notesCatalog),
        y: layerY,
        height: layerH,
      });
    }
  }

  const totalFillHeight = Math.round((bottomY - currentY) * 10) / 10;
  const meniscusY = layers.length > 0 ? currentY : null;

  return { layers, totalFillHeight, meniscusY };
}

export const PRECIOUS_NOTE_NAMES = [
  'Oud Kalimantan',
  'Pure Damask Rose',
  'Cendana Kupang',
  'Nilam Tua',
];

export const BASE_PRICES: Record<number, Record<string, number>> = {
  30: { EAU_DE_PARFUM: 219000, EXTRAIT_DE_PARFUM: 249000 },
  50: { EAU_DE_PARFUM: 319000, EXTRAIT_DE_PARFUM: 369000 },
};

export const ACCORD_PRESETS: Record<string, BespokeRatios> = {
  FRESH_FORWARD: { top: 40, heart: 35, base: 25 },
  BALANCED_HARMONY: { top: 25, heart: 45, base: 30 },
  DEEP_RESINOUS: { top: 15, heart: 35, base: 50 },
};

export function calculateBespokePrice(
  formula: BespokeFormula,
  _notesCatalog?: FragranceNote[]
): BespokePriceBreakdown {
  const sizePrices = BASE_PRICES[formula.vesselSize] || BASE_PRICES[50];
  const totalPriceForBase = sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const standardBase = sizePrices.EAU_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;

  const allSelectedNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes];
  const preciousSurcharges: Array<{ noteName: string; surcharge: number }> = [];

  for (const noteName of allSelectedNotes) {
    const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
      noteName.toLowerCase().includes(pn.toLowerCase())
    );
    if (isPrecious) {
      preciousSurcharges.push({ noteName, surcharge: 50000 });
    }
  }

  const packagingFee = formula.boxPackaging === 'MAHOGANY_WOOD' ? 75000 : 0;
  const preciousTotal = preciousSurcharges.reduce((acc, curr) => acc + curr.surcharge, 0);

  return {
    basePrice: standardBase,
    concentrationSurcharge: concentrationDiff,
    preciousNotesSurcharges: preciousSurcharges,
    packagingSurcharge: packagingFee,
    totalPrice: standardBase + concentrationDiff + preciousTotal + packagingFee,
  };
}

export function rebalanceAccordRatios(
  adjustedTier: 'top' | 'heart' | 'base',
  incomingValue: number,
  currentRatios: BespokeRatios
): BespokeRatios {
  const clampedValue = Math.max(10, Math.min(80, Math.round(incomingValue)));
  const remaining = 100 - clampedValue;

  const otherKeys = (['top', 'heart', 'base'] as const).filter((k) => k !== adjustedTier);
  const sumOthers = currentRatios[otherKeys[0]] + currentRatios[otherKeys[1]] || 1;

  const ratio0 = Math.round((currentRatios[otherKeys[0]] / sumOthers) * remaining);
  const ratio1 = remaining - ratio0;

  return {
    [adjustedTier]: clampedValue,
    [otherKeys[0]]: ratio0,
    [otherKeys[1]]: ratio1,
  } as unknown as BespokeRatios;
}

