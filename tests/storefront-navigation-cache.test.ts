import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { BespokeVesselConfig, FragranceNote } from '../src/types/index.ts';
import { sanitizeBespokeDraft } from '../src/lib/bespoke-draft-store.ts';
import { bespokeReducer, createInitialBespokeState } from '../src/lib/bespoke-reducer.ts';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

const SAMPLE_NOTES: FragranceNote[] = [
  { id: 'n1', name: 'Bergamot', olfactoryFamily: 'Citrus', noteCategory: 'TOP', isBespokeActive: true, bespokeSurcharge: 0 },
  { id: 'n2', name: 'Melati Keraton', olfactoryFamily: 'Floral', noteCategory: 'HEART', isBespokeActive: true, bespokeSurcharge: 0 },
  { id: 'n3', name: 'Cendana Jawa', olfactoryFamily: 'Woody', noteCategory: 'BASE', isBespokeActive: true, bespokeSurcharge: 15000 },
  { id: 'n4', name: 'Archived Oud', olfactoryFamily: 'Woody', noteCategory: 'ALL', isBespokeActive: false, bespokeSurcharge: 0 },
];

const SAMPLE_VESSELS: BespokeVesselConfig[] = [
  { id: 1, sizeMl: 30, label: '30ml', subtitle: 'Travel', isAvailable: true, priceEdp: 200000, priceExtrait: 230000 },
  { id: 2, sizeMl: 50, label: '50ml', subtitle: 'Atelier', isAvailable: false, priceEdp: 300000, priceExtrait: 350000 },
];

test('sanitizeBespokeDraft validates active notes per tier, clamps step, and replaces unavailable vessels', () => {
  const sanitized = sanitizeBespokeDraft(
    {
      step: 4,
      maxReachedStep: 4,
      formula: {
        vesselId: 2,
        vesselSize: 50,
        concentration: 'EAU_DE_PARFUM',
        topNotes: ['Bergamot', 'Melati Keraton'],
        heartNotes: ['Archived Oud'],
        baseNotes: ['Cendana Jawa'],
        accordProfile: 'DEEP_RESINOUS',
        ratios: { top: 20, heart: 35, base: 45 },
        boxPackaging: 'MAHOGANY_WOOD',
      },
    },
    SAMPLE_NOTES,
    SAMPLE_VESSELS
  );

  assert.ok(sanitized);
  assert.equal(sanitized.formula.vesselId, 1);
  assert.equal(sanitized.formula.vesselSize, 30);
  assert.deepEqual(sanitized.formula.topNotes, ['Bergamot']);
  assert.deepEqual(sanitized.formula.heartNotes, []);
  assert.deepEqual(sanitized.formula.baseNotes, ['Cendana Jawa']);
  assert.equal(sanitized.step, 2);
  assert.equal(sanitized.maxReachedStep, 2);
  assert.equal(sanitized.formula.boxPackaging, 'MAHOGANY_WOOD');
});

test('bespokeReducer RESTORE_STATE replaces formula and step atomically', () => {
  const initial = createInitialBespokeState(SAMPLE_VESSELS);
  const restored = {
    ...initial,
    step: 3,
    maxReachedStep: 4,
    formula: {
      ...initial.formula,
      topNotes: ['Bergamot'],
      heartNotes: ['Melati Keraton'],
      baseNotes: ['Cendana Jawa'],
    },
  };

  assert.deepEqual(bespokeReducer(initial, { type: 'RESTORE_STATE', state: restored }), restored);
});

test('Storefront shell keeps pure lib modules free of next/cache and uses useLinkStatus in navigation', () => {
  const layout = readRepoFile('src/app/(storefront)/layout.tsx');
  const adminLayout = readRepoFile('src/app/admin/layout.tsx');
  const catalogLib = readRepoFile('src/lib/catalog.ts');
  const journalLib = readRepoFile('src/lib/journal.ts');
  const storefrontCache = readRepoFile('src/lib/storefront-cache.ts');
  const pendingComp = readRepoFile('src/components/common/NavLinkPending.tsx');
  const dock = readRepoFile('src/components/common/MobileBottomDock.tsx');
  const header = readRepoFile('src/components/common/Header.tsx');

  assert.match(layout, /<Header\s*\/>[\s\S]*<SiteFooter\s*\/>/);
  assert.doesNotMatch(adminLayout, /StorefrontSurface|SiteFooter|<Header/);
  assert.doesNotMatch(catalogLib, /from\s+['"]next\/cache['"]/);
  assert.doesNotMatch(journalLib, /from\s+['"]next\/cache['"]/);
  assert.match(storefrontCache, /use cache/);
  assert.match(pendingComp, /useLinkStatus/);
  assert.match(dock, /<NavLinkPending\s+variant="dock"\s*\/>/);
  assert.match(header, /<NavLinkPending\s+variant="underline"\s*\/>/);
  assert.doesNotMatch(header, /<nav[^>]*>[\s\S]*?<NavLinkPending[\s\S]*?<\/nav>/);
  assert.doesNotMatch(pendingComp, /[\u{1F300}-\u{1FAFF}]/u);
});
