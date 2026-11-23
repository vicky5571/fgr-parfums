import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBespokePrice,
  rebalanceAccordRatios,
  deriveFluidChromaticTheme,
  BASE_PRICES,
} from '../src/lib/bespoke.ts';
import {
  generateBespokeOrderText,
  generateBespokeOrderUrl,
} from '../src/lib/whatsapp.ts';
import type { BespokeFormula, FragranceNote } from '../src/types/index.ts';

const SAMPLE_NOTES: FragranceNote[] = [
  { id: '1', name: 'Bergamot Calabria', olfactoryFamily: 'Citrus' },
  { id: '2', name: 'Damask Rose', olfactoryFamily: 'Floral' },
  { id: '3', name: 'Oud Kalimantan', olfactoryFamily: 'Oud / Smoky' },
  { id: '4', name: 'Cendana Timor', olfactoryFamily: 'Woody' },
];

test('calculateBespokePrice: calculates standard 30ml and 50ml EDP and Extrait correctly', () => {
  const baseFormula: BespokeFormula = {
    vesselSize: 30,
    concentration: 'EAU_DE_PARFUM',
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Damask Rose'],
    baseNotes: ['Cendana Timor'],
    accordProfile: 'BALANCED_HARMONY',
    ratios: { top: 25, heart: 45, base: 30 },
    formulaTitle: 'Test Formula',
    inscription: 'For Testing',
    waxSealColor: 'AMBER',
    boxPackaging: 'RIGID_COFFRET',
  };

  const p30Edp = calculateBespokePrice(baseFormula);
  assert.equal(p30Edp.basePrice, 219000);
  assert.equal(p30Edp.concentrationSurcharge, 0);
  assert.equal(p30Edp.packagingSurcharge, 0);
  assert.equal(p30Edp.totalPrice, 219000);

  const p30Extrait = calculateBespokePrice({
    ...baseFormula,
    concentration: 'EXTRAIT_DE_PARFUM',
  });
  assert.equal(p30Extrait.totalPrice, 249000);
  assert.equal(p30Extrait.concentrationSurcharge, 30000);

  const p50Edp = calculateBespokePrice({
    ...baseFormula,
    vesselSize: 50,
  });
  assert.equal(p50Edp.totalPrice, 319000);

  const p50Extrait = calculateBespokePrice({
    ...baseFormula,
    vesselSize: 50,
    concentration: 'EXTRAIT_DE_PARFUM',
  });
  assert.equal(p50Extrait.totalPrice, 369000);
});

test('calculateBespokePrice: applies surcharges for precious ingredients and mahogany packaging', () => {
  const luxuryFormula: BespokeFormula = {
    vesselSize: 50,
    concentration: 'EXTRAIT_DE_PARFUM',
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Pure Damask Rose'], // Precious (+50.000)
    baseNotes: ['Oud Kalimantan'], // Precious (+50.000)
    accordProfile: 'DEEP_RESINOUS',
    ratios: { top: 15, heart: 35, base: 50 },
    formulaTitle: 'Sovereign Noir',
    inscription: 'Private Reserve',
    waxSealColor: 'OBSIDIAN',
    boxPackaging: 'MAHOGANY_WOOD', // +75.000
  };

  const pricing = calculateBespokePrice(luxuryFormula);
  assert.equal(pricing.basePrice, 319000);
  assert.equal(pricing.concentrationSurcharge, 50000);
  assert.equal(pricing.packagingSurcharge, 75000);
  assert.equal(pricing.preciousNotesSurcharges.length, 2);
  // Total: 319.000 + 50.000 (extrait) + 100.000 (precious) + 75.000 (wood) = 544.000
  assert.equal(pricing.totalPrice, 544000);
});

test('rebalanceAccordRatios: ensures sum of ratios is mathematically guaranteed to equal 100', () => {
  const initial = { top: 25, heart: 45, base: 30 };

  const rebalanced1 = rebalanceAccordRatios('top', 50, initial);
  assert.equal(rebalanced1.top, 50);
  assert.equal(rebalanced1.top + rebalanced1.heart + rebalanced1.base, 100);

  const rebalanced2 = rebalanceAccordRatios('base', 70, initial);
  assert.equal(rebalanced2.base, 70);
  assert.equal(rebalanced2.top + rebalanced2.heart + rebalanced2.base, 100);

  const rebalancedClamped = rebalanceAccordRatios('heart', 95, initial);
  // Clamped to 80 max
  assert.equal(rebalancedClamped.heart, 80);
  assert.equal(rebalancedClamped.top + rebalancedClamped.heart + rebalancedClamped.base, 100);
});

test('deriveFluidChromaticTheme: returns adaptive colors based on selected notes', () => {
  const citrusFormula = {
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Jasmine Sambac'],
    baseNotes: ['Cendana'],
  };
  const theme = deriveFluidChromaticTheme(citrusFormula, SAMPLE_NOTES);
  assert.equal(theme.topColor, '#F2C94C'); // Citrus match

  const darkOudFormula = {
    topNotes: ['Pink Pepper'],
    heartNotes: ['Rose'],
    baseNotes: ['Oud Kalimantan'],
  };
  const darkTheme = deriveFluidChromaticTheme(darkOudFormula, SAMPLE_NOTES);
  assert.equal(darkTheme.baseColor, '#1F1511'); // Oud match
});

test('generateBespokeOrderText & Url: produces valid, structured, url-safe WhatsApp link', () => {
  const formula: BespokeFormula = {
    vesselSize: 50,
    concentration: 'EXTRAIT_DE_PARFUM',
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Damask Rose'],
    baseNotes: ['Oud Kalimantan'],
    accordProfile: 'DEEP_RESINOUS',
    ratios: { top: 20, heart: 35, base: 45 },
    formulaTitle: 'Nocturne No. 9',
    inscription: 'For Adrian',
    waxSealColor: 'OBSIDIAN',
    boxPackaging: 'RIGID_COFFRET',
  };
  const pricing = calculateBespokePrice(formula);

  const text = generateBespokeOrderText(formula, pricing, 'FRG Parfume');
  assert.ok(text.includes('Nocturne No. 9'));
  assert.ok(text.includes('50ml Extrait de Parfum (35%)'));
  assert.ok(text.includes('Oud Kalimantan'));
  assert.ok(text.includes('Total Biaya:'));

  const url = generateBespokeOrderUrl(formula, pricing, {
    phoneNumber: '+62 812-3456-7890',
    storeName: 'FRG Parfume',
  });
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url.includes(encodeURIComponent('Nocturne No. 9')));
});
