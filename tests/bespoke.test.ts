import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBespokePrice,
  rebalanceAccordRatios,
  deriveFluidChromaticTheme,
  deriveStratifiedLiquidLayers,
  deriveAnimatedLiquidSlots,
  getIngredientColor,
} from '../src/lib/bespoke.ts';
import { bespokeReducer, INITIAL_FORMULA } from '../src/lib/bespoke-reducer.ts';
import { filterNotesByTier, isNoteAllowedInTier } from '../src/lib/note-defaults.ts';
import {
  generateBespokeOrderText,
  generateBespokeOrderUrl,
} from '../src/lib/whatsapp.ts';
import type { BespokeFormula, BespokeVesselConfig, FragranceNote } from '../src/types/index.ts';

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
    boxPackaging: 'WOODEN_BOX',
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

test('calculateBespokePrice: applies surcharges for precious ingredients with complimentary wooden box packaging', () => {
  const luxuryFormula: BespokeFormula = {
    vesselSize: 50,
    concentration: 'EXTRAIT_DE_PARFUM',
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Pure Damask Rose'], // Precious (+50.000)
    baseNotes: ['Oud Kalimantan'], // Precious (+50.000)
    accordProfile: 'DEEP_RESINOUS',
    ratios: { top: 15, heart: 35, base: 50 },
    boxPackaging: 'WOODEN_BOX',
  };

  const pricing = calculateBespokePrice(luxuryFormula);
  assert.equal(pricing.basePrice, 319000);
  assert.equal(pricing.concentrationSurcharge, 50000);
  assert.equal(pricing.packagingSurcharge, 0);
  assert.equal(pricing.preciousNotesSurcharges.length, 2);
  // Total: 319.000 + 50.000 (extrait) + 100.000 (precious) + 0 (wooden box) = 469.000
  assert.equal(pricing.totalPrice, 469000);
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
    boxPackaging: 'WOODEN_BOX',
  };
  const pricing = calculateBespokePrice(formula);

  const text = generateBespokeOrderText(formula, pricing, 'FGR Parfums');
  assert.ok(text.includes('50ml Extrait de Parfum (35%)'));
  assert.ok(text.includes('Oud Kalimantan'));
  assert.ok(text.includes('Kemasan: Wooden Box Packaging'));
  assert.ok(text.includes('Kartu Resep Formula: Gratis'));
  assert.ok(text.includes('Total Biaya:'));
  assert.ok(!text.includes('Nama Formula'));
  assert.ok(!text.includes('Inskripsi'));
  assert.ok(!text.includes('Wax Seal'));

  const url = generateBespokeOrderUrl(formula, pricing, {
    phoneNumber: '+62 812-3456-7890',
    storeName: 'FGR Parfums',
  });
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
  assert.ok(url.includes(encodeURIComponent('Oud Kalimantan')));
  assert.ok(!text.includes('*Data Pembeli:*'));

  const customVesselText = generateBespokeOrderText(
    formula,
    pricing,
    'FGR Parfums',
    undefined,
    '50ml Atelier Signature'
  );
  assert.ok(customVesselText.includes('Format: 50ml Atelier Signature Extrait de Parfum (35%)'));
  assert.ok(customVesselText.includes('Format 50ml Atelier Signature:'));

  const textWithBuyer = generateBespokeOrderText(formula, pricing, 'FGR Parfums', {
    customerName: '  Aditya Pratama ',
    shippingAddress: 'Jl. Senopati No. 12, Jakarta Selatan',
    notes: '',
  });
  assert.ok(textWithBuyer.includes('*Data Pembeli:*'));
  assert.ok(textWithBuyer.includes('• Nama: Aditya Pratama'));
  assert.ok(textWithBuyer.includes('• Alamat Pengiriman: Jl. Senopati No. 12, Jakarta Selatan'));
  assert.ok(textWithBuyer.includes('• Catatan Tambahan: -'));

  const urlWithBuyer = generateBespokeOrderUrl(
    formula,
    pricing,
    { phoneNumber: '+62 812-3456-7890', storeName: 'FGR Parfums' },
    { customerName: 'Aditya Pratama', shippingAddress: 'Jl. Senopati No. 12, Jakarta Selatan', notes: 'Hadiah' }
  );
  assert.ok(decodeURIComponent(urlWithBuyer).includes('• Catatan Tambahan: Hadiah'));
});

test('deriveStratifiedLiquidLayers: returns empty layers and null meniscus when no notes are selected', () => {
  const emptyFormula = { topNotes: [], heartNotes: [], baseNotes: [], ratios: { top: 30, heart: 45, base: 25 } };
  const result = deriveStratifiedLiquidLayers(emptyFormula, SAMPLE_NOTES, { liquidY: 104, liquidH: 300 });
  assert.equal(result.layers.length, 0);
  assert.equal(result.totalFillHeight, 0);
  assert.equal(result.meniscusY, null);
});

test('deriveStratifiedLiquidLayers: allocates full tier height when single note is in tier', () => {
  const singleNoteFormula = { topNotes: [], heartNotes: [], baseNotes: ['Oud Kalimantan'], ratios: { top: 30, heart: 45, base: 25 } };
  const result = deriveStratifiedLiquidLayers(singleNoteFormula, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  assert.equal(result.layers.length, 1);
  assert.equal(result.layers[0].noteName, 'Oud Kalimantan');
  assert.equal(result.layers[0].tier, 'base');
  assert.equal(result.layers[0].height, 75); // 25% of 300
  assert.equal(result.layers[0].y, 325); // 400 - 75
  assert.equal(result.meniscusY, 325);
  assert.equal(result.totalFillHeight, 75);
});

test('deriveStratifiedLiquidLayers: splits tier height equally into two sublayers for two notes', () => {
  const twoNotesFormula = { topNotes: ['Bergamot Calabria', 'Lemon'], heartNotes: [], baseNotes: [], ratios: { top: 40, heart: 35, base: 25 } };
  const result = deriveStratifiedLiquidLayers(twoNotesFormula, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  assert.equal(result.layers.length, 2);
  assert.equal(result.layers[0].height, 60);
  assert.equal(result.layers[1].height, 60);
  assert.equal(result.totalFillHeight, 120);
});

test('deriveStratifiedLiquidLayers: stacks base -> heart -> top with correct meniscus', () => {
  const fullFormula = {
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Damask Rose'],
    baseNotes: ['Cendana Timor', 'Oud Kalimantan'],
    ratios: { top: 30, heart: 45, base: 25 },
  };
  const result = deriveStratifiedLiquidLayers(fullFormula, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  assert.equal(result.layers.length, 4);
  assert.equal(result.layers[0].tier, 'base');
  assert.equal(result.layers[3].tier, 'top');
  assert.equal(result.totalFillHeight, 300);
  assert.equal(result.meniscusY, 100);
});

test('deriveAnimatedLiquidSlots: provides stable 6 slots with initial 0 height for first-note rising animation', () => {
  const emptyFormula = { topNotes: [], heartNotes: [], baseNotes: [] };
  const emptySlots = deriveAnimatedLiquidSlots(emptyFormula, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  assert.equal(emptySlots.slots.length, 6);
  assert.equal(emptySlots.hasLiquid, false);
  assert.equal(emptySlots.meniscusOpacity, 0);
  assert.ok(emptySlots.slots.every((s) => s.height === 0 && s.opacity === 0));

  const firstNoteFormula = { topNotes: ['Bergamot Calabria'], heartNotes: [], baseNotes: [] };
  const activeSlots = deriveAnimatedLiquidSlots(firstNoteFormula, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  assert.equal(activeSlots.slots.length, 6);
  assert.equal(activeSlots.hasLiquid, true);
  assert.equal(activeSlots.meniscusOpacity, 0.25);
  const activeTop0 = activeSlots.slots.find((s) => s.key === 'slot-top-0');
  assert.ok(activeTop0);
  assert.ok(activeTop0.height > 0);
  assert.equal(activeTop0.opacity, 0.88);

  const twoTopSlots = deriveAnimatedLiquidSlots({ topNotes: ['Bergamot Calabria', 'Lemon'], heartNotes: [], baseNotes: [] }, SAMPLE_NOTES, { liquidY: 100, liquidH: 300 });
  const lookaheadTop2 = twoTopSlots.slots.find((s) => s.key === 'slot-top-2');
  assert.ok(lookaheadTop2 && lookaheadTop2.height === 0 && lookaheadTop2.opacity === 0);
});

test('bespokeReducer: allows unlimited notes per tier and toggles deselection cleanly', () => {
  let state = { step: 2, maxReachedStep: 2, formula: INITIAL_FORMULA };
  for (const noteName of ['Bergamot Calabria', 'Lemon', 'Pink Pepper']) {
    state = bespokeReducer(state, { type: 'TOGGLE_NOTE', tier: 'top', noteName });
  }
  assert.deepEqual(state.formula.topNotes, ['Bergamot Calabria', 'Lemon', 'Pink Pepper']);
  state = bespokeReducer(state, { type: 'TOGGLE_NOTE', tier: 'top', noteName: 'Lemon' });
  assert.deepEqual(state.formula.topNotes, ['Bergamot Calabria', 'Pink Pepper']);

  let navState = { step: 3, maxReachedStep: 3, formula: INITIAL_FORMULA };
  navState = bespokeReducer(navState, { type: 'NEXT_STEP' });
  assert.equal(navState.step, 4);
  navState = bespokeReducer(navState, { type: 'NEXT_STEP' });
  assert.equal(navState.step, 4);

  const switched = bespokeReducer(state, { type: 'SET_VESSEL', size: 35, vesselId: 1 });
  assert.equal(switched.formula.vesselSize, 35);
  assert.equal(switched.formula.vesselId, 1);
});

test('calculateBespokePrice & getIngredientColor: honors dynamic catalog surcharges and custom liquid hex overrides', () => {
  const customCatalog: FragranceNote[] = [
    { id: 'c1', name: 'Bergamot Calabria', olfactoryFamily: 'Citrus', bespokeSurcharge: 0, liquidColor: null },
    { id: 'c2', name: 'Oud', olfactoryFamily: 'Woody', bespokeSurcharge: 80000, liquidColor: '#4A0404' },
    { id: 'c3', name: 'White Musk', olfactoryFamily: 'Musky', bespokeSurcharge: 35000, liquidColor: null },
    { id: 'c4', name: 'Herbal Accord', olfactoryFamily: 'Aromatic', bespokeSurcharge: 0, liquidColor: null },
  ];
  const formula: BespokeFormula = {
    vesselSize: 30,
    concentration: 'EAU_DE_PARFUM',
    topNotes: ['Bergamot Calabria'],
    heartNotes: ['Herbal Accord'],
    baseNotes: ['Oud', 'White Musk'],
    accordProfile: 'BALANCED_HARMONY',
    ratios: { top: 25, heart: 45, base: 30 },
    boxPackaging: 'WOODEN_BOX',
  };
  const pricing = calculateBespokePrice(formula, customCatalog);
  assert.equal(pricing.preciousNotesSurcharges.length, 2);
  assert.equal(pricing.totalPrice, 219000 + 80000 + 35000);
  assert.equal(getIngredientColor('Oud', customCatalog), '#4A0404');
  assert.equal(getIngredientColor('White Musk', customCatalog), '#D6D3D1');
  assert.equal(getIngredientColor('Herbal Accord', customCatalog), '#6366F1');

  const customVessels: BespokeVesselConfig[] = [
    { id: 1, sizeMl: 35, label: '35ml', subtitle: 'Travel Flacon', isAvailable: true, priceEdp: 250000, priceExtrait: 290000 },
    { id: 2, sizeMl: 60, label: '60ml', subtitle: 'Standard Atelier', isAvailable: true, priceEdp: 350000, priceExtrait: 410000 },
  ];
  const dynamicVesselPrice = calculateBespokePrice({ ...formula, vesselId: 2, vesselSize: 60, concentration: 'EXTRAIT_DE_PARFUM' }, [], customVessels);
  assert.equal(dynamicVesselPrice.basePrice, 350000);
  assert.equal(dynamicVesselPrice.concentrationSurcharge, 60000);
  assert.equal(dynamicVesselPrice.totalPrice, 410000);

  const slot1Price = calculateBespokePrice({ ...formula, vesselId: 1, vesselSize: 35, concentration: 'EAU_DE_PARFUM' }, [], customVessels);
  assert.equal(slot1Price.basePrice, 250000);
  assert.equal(slot1Price.totalPrice, 250000);
});

test('filterNotesByTier & isNoteAllowedInTier: filters ALL/TOP/HEART/BASE across bespoke and admin tiers', () => {
  const catalog: FragranceNote[] = [
    { id: 'n-all', name: 'Musk', noteCategory: 'ALL' },
    { id: 'n-default', name: 'Cardamom' },
    { id: 'n-top', name: 'Bergamot', noteCategory: 'TOP' },
    { id: 'n-heart', name: 'Damask Rose', noteCategory: 'HEART' },
    { id: 'n-base', name: 'Oud', noteCategory: 'BASE' },
  ];

  assert.deepEqual(
    filterNotesByTier(catalog, 'top').map((n) => n.name),
    ['Musk', 'Cardamom', 'Bergamot']
  );
  assert.deepEqual(
    filterNotesByTier(catalog, 'heart').map((n) => n.name),
    ['Musk', 'Cardamom', 'Damask Rose']
  );
  assert.deepEqual(
    filterNotesByTier(catalog, 'middle').map((n) => n.name),
    ['Musk', 'Cardamom', 'Damask Rose']
  );
  assert.deepEqual(
    filterNotesByTier(catalog, 'base').map((n) => n.name),
    ['Musk', 'Cardamom', 'Oud']
  );
  assert.equal(isNoteAllowedInTier({ noteCategory: 'BASE' }, 'top'), false);
  assert.equal(isNoteAllowedInTier({ noteCategory: 'BASE' }, 'base'), true);
  assert.equal(isNoteAllowedInTier({}, 'heart'), true);
});
