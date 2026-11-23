import type {
  BespokeFormula,
  BespokePriceBreakdown,
  BespokeRatios,
  FragranceNote,
} from '../types/index.ts';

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

export function deriveFluidChromaticTheme(
  formula: Pick<BespokeFormula, 'topNotes' | 'heartNotes' | 'baseNotes'>,
  notesCatalog?: FragranceNote[]
): {
  topColor: string;
  middleColor: string;
  baseColor: string;
  glowColor: string;
} {
  const allNotes = [...formula.topNotes, ...formula.heartNotes, ...formula.baseNotes].map((n) =>
    n.toLowerCase()
  );

  const catalogMap = new Map<string, string>();
  if (notesCatalog) {
    for (const note of notesCatalog) {
      catalogMap.set(note.name.toLowerCase(), note.olfactoryFamily?.toLowerCase() || '');
    }
  }

  const hasFamily = (familyKeyword: string) => {
    return allNotes.some((n) => {
      const family = catalogMap.get(n) || '';
      return family.includes(familyKeyword) || n.includes(familyKeyword);
    });
  };

  const hasCitrus = hasFamily('citrus') || allNotes.some((n) => n.includes('bergamot') || n.includes('lemon'));
  const hasFloral = hasFamily('floral') || allNotes.some((n) => n.includes('rose') || n.includes('jasmine'));
  const hasOudSmoky = hasFamily('oud') || hasFamily('smoky') || allNotes.some((n) => n.includes('oud') || n.includes('incense'));

  let topColor = '#E6B870'; // Pale gold default
  let middleColor = '#9A5B27'; // Warm cognac amber default
  let baseColor = '#42230D'; // Dark resinous amber default
  let glowColor = '#D97706'; // Amber glow

  if (hasCitrus) {
    topColor = '#F2C94C';
  }
  if (hasFloral) {
    middleColor = '#C47272';
  }
  if (hasOudSmoky) {
    baseColor = '#1F1511';
    glowColor = '#92400E';
  }

  return { topColor, middleColor, baseColor, glowColor };
}
