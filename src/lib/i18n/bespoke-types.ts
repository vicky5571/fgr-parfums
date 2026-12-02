import type {
  BespokeAccordProfile,
  BespokeVesselId,
} from '../../types/index.ts';

export interface BespokeMessages {
  hero: {
    eyebrow: string;
    title: string;
    description: string;
  };
  stepper: {
    ariaLabel: string;
    titles: { vessel: string; pyramid: string; harmony: string; review: string };
  };
  coordinator: {
    closePreview: string;
    openPreview: string;
    previewLabel: string;
    restockOccasion: (sizes: string) => string;
  };
  mockup: {
    ariaLabel: (size: string) => string;
    extrait: string;
    edp: string;
  };
  vessel: {
    stageTag: string;
    heading: string;
    intro: string;
    capacityLabel: string;
    outOfStockBadge: string;
    descriptions: Record<BespokeVesselId, string>;
    allOutNotice: (sizes: string) => string;
    askRestockCta: string;
    concentrationLabel: string;
    edpTitle: string;
    edpBadge: string;
    edpDesc: string;
    extraitTitle: string;
    extraitBadge: string;
    extraitDesc: string;
    nextCta: string;
  };
  pyramid: {
    stageTag: string;
    heading: string;
    intro: string;
    tiers: Record<
      'top' | 'heart' | 'base',
      { title: string; subtitle: string; desc: string }
    >;
    mustSelectOne: string;
    selectedCount: (n: number) => string;
    emptyTierNotice: (title: string) => string;
    cta: {
      nextHarmony: string;
      pickTop: string;
      nextHeart: string;
      pickHeart: string;
      nextBase: string;
      completeTop: string;
      pickBase: string;
      completeHeart: string;
      prevHeart: string;
      prevTop: string;
      prevVessel: string;
    };
  };
  noteCard: {
    feeK: (k: number) => string;
  };
  harmony: {
    stageTag: string;
    heading: string;
    intro: string;
    presets: Record<BespokeAccordProfile, { name: string; ratiosText: string; description: string }>;
    sliderHeading: string;
    totalRatio: (sum: number) => string;
    topSlider: string;
    heartSlider: string;
    baseSlider: string;
    prevCta: string;
    nextCta: string;
  };
  review: {
    stageTag: string;
    heading: string;
    intro: string;
    packagingLabel: string;
    rigidTitle: string;
    includedBadge: string;
    rigidDesc: string;
    mahoganyTitle: string;
    mahoganyDesc: string;
    formulaSummaryTitle: string;
    extraitLabel: string;
    edpLabel: string;
    priceBreakdownTitle: string;
    extraitSurcharge: string;
    preciousNote: (noteName: string) => string;
    mahoganyItem: string;
    recipeCardItem: string;
    recipeCardFree: string;
    estimatedTotal: string;
    coldAgingTitle: (leadTime?: string) => string;
    coldAgingBody: string;
    recipientHeading: string;
    orderCta: string;
    prevCta: string;
    consultCta: string;
  };
}
