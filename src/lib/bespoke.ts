import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  BespokeVesselConfig,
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

export interface AnimatedLiquidSlot {
  key: string;
  tier: 'base' | 'heart' | 'top';
  slotIndex: number;
  noteName: string | null;
  color: string;
  y: number;
  height: number;
  opacity: number;
}

export interface AnimatedLiquidResult {
  slots: AnimatedLiquidSlot[];
  meniscusY: number;
  meniscusOpacity: number;
  hasLiquid: boolean;
}

export function deriveAnimatedLiquidSlots(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'> & {
    accordRatios?: BespokeRatios;
    ratios?: BespokeRatios;
  },
  notesCatalog?: FragranceNote[],
  geometry?: Pick<BottleGeometry, 'liquidY' | 'liquidH'>
): AnimatedLiquidResult {
  const liquidY = geometry?.liquidY ?? 104;
  const liquidH = geometry?.liquidH ?? 306;
  const bottomY = liquidY + liquidH;

  const ratios = formula.accordRatios || formula.ratios || ACCORD_PRESETS.BALANCED_HARMONY;
  const baseNotes = formula.baseNotes || [];
  const heartNotes = formula.heartNotes || [];
  const topNotes = formula.topNotes || [];
  const hasLiquid = baseNotes.length + heartNotes.length + topNotes.length > 0;

  const tierConfigs: Array<{ tier: 'base' | 'heart' | 'top'; notes: string[]; ratio: number }> = [
    { tier: 'base', notes: baseNotes, ratio: ratios.base },
    { tier: 'heart', notes: heartNotes, ratio: ratios.heart },
    { tier: 'top', notes: topNotes, ratio: ratios.top },
  ];

  const slots: AnimatedLiquidSlot[] = [];
  let currentY = bottomY;

  for (const { tier, notes, ratio } of tierConfigs) {
    // Keep one lookahead inactive slot so every 1st..Nth addition/removal animates seamlessly
    const slotCount = Math.max(2, notes.length + 1);
    const subH = notes.length > 0 ? ((ratio / 100) * liquidH) / notes.length : 0;

    for (let s = 0; s < slotCount; s++) {
      const note = notes[s] ?? null;
      if (note) {
        const h = Math.round(subH * 10) / 10;
        const y = Math.round((currentY - subH) * 10) / 10;
        currentY = y;
        slots.push({
          key: `slot-${tier}-${s}`,
          tier,
          slotIndex: s,
          noteName: note,
          color: getIngredientColor(note, notesCatalog),
          y,
          height: h,
          opacity: 0.88,
        });
      } else {
        slots.push({
          key: `slot-${tier}-${s}`,
          tier,
          slotIndex: s,
          noteName: null,
          color: notes.length > 0 ? getIngredientColor(notes[0], notesCatalog) : '#D97706',
          y: currentY,
          height: 0,
          opacity: 0,
        });
      }
    }
  }

  return {
    slots,
    meniscusY: currentY,
    meniscusOpacity: hasLiquid ? 0.25 : 0,
    hasLiquid,
  };
}

export function deriveStratifiedLiquidLayers(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'> & {
    accordRatios?: BespokeRatios;
    ratios?: BespokeRatios;
  },
  notesCatalog?: FragranceNote[],
  geometry?: Pick<BottleGeometry, 'liquidY' | 'liquidH'>
): StratifiedLiquidResult {
  const animated = deriveAnimatedLiquidSlots(formula, notesCatalog, geometry);
  const layers: LiquidLayer[] = animated.slots
    .filter((s): s is AnimatedLiquidSlot & { noteName: string } => s.noteName !== null && s.height > 0)
    .map((s) => ({
      id: `${s.tier}-${s.slotIndex}-${s.noteName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
      noteName: s.noteName,
      tier: s.tier,
      color: s.color,
      y: s.y,
      height: s.height,
    }));
  const totalFillHeight = layers.reduce((acc, l) => acc + l.height, 0);
  return {
    layers,
    totalFillHeight: Math.round(totalFillHeight * 10) / 10,
    meniscusY: animated.meniscusOpacity > 0 ? animated.meniscusY : null,
  };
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
  notesCatalog?: FragranceNote[],
  vesselsCatalog?: BespokeVesselConfig[]
): BespokePriceBreakdown {
  const matchedVessel = vesselsCatalog?.find((v) =>
    formula.vesselId !== undefined ? v.id === formula.vesselId : v.sizeMl === formula.vesselSize
  );
  const sizePrices =
    BASE_PRICES[formula.vesselSize] || (formula.vesselId === 1 ? BASE_PRICES[30] : BASE_PRICES[50]);
  const standardBase = matchedVessel ? matchedVessel.priceEdp : sizePrices.EAU_DE_PARFUM;
  const totalPriceForBase = matchedVessel
    ? formula.concentration === 'EAU_DE_PARFUM'
      ? matchedVessel.priceEdp
      : matchedVessel.priceExtrait
    : sizePrices[formula.concentration] || sizePrices.EXTRAIT_DE_PARFUM;
  const concentrationDiff = totalPriceForBase - standardBase;

  const allSelectedNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes];
  const preciousSurcharges: Array<{ noteName: string; surcharge: number }> = [];

  for (const noteName of allSelectedNotes) {
    if (notesCatalog) {
      const matched = notesCatalog.find(
        (n) => n.name.toLowerCase().trim() === noteName.toLowerCase().trim()
      );
      const fee = matched?.bespokeSurcharge && matched.bespokeSurcharge > 0 ? matched.bespokeSurcharge : 0;
      if (fee > 0) preciousSurcharges.push({ noteName, surcharge: fee });
    } else {
      const isPrecious = PRECIOUS_NOTE_NAMES.some((pn) =>
        noteName.toLowerCase().includes(pn.toLowerCase())
      );
      if (isPrecious) preciousSurcharges.push({ noteName, surcharge: 50000 });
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

