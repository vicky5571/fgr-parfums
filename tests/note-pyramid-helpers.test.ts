import test from 'node:test';
import assert from 'node:assert/strict';
import type { FragranceNoteWithStats } from '../src/lib/notes-data.ts';
import type { NoteStory } from '../src/types/index.ts';
import {
  normalizeNoteKey,
  findExactMasterMatch,
  resolveCanonicalNoteName,
  hasNoteInLayer,
  getCrossLayerUsage,
  extractOlfactoryFamilies,
  filterAndSortMasterNotes,
  canonicalizePyramidPayload,
} from '../src/lib/note-pyramid-helpers.ts';

const MOCK_MASTER: FragranceNoteWithStats[] = [
  {
    id: 'n1',
    name: 'Bergamot',
    olfactoryFamily: 'Citrus',
    isBespokeActive: true,
    totalUsage: 5,
    topCount: 5,
    middleCount: 0,
    baseCount: 0,
  },
  {
    id: 'n2',
    name: 'Oud',
    olfactoryFamily: 'Woody / Oriental',
    isBespokeActive: false,
    totalUsage: 2,
    topCount: 0,
    middleCount: 0,
    baseCount: 2,
  },
  {
    id: 'n3',
    name: 'Cardamom',
    olfactoryFamily: 'Spicy',
    isBespokeActive: true,
    totalUsage: 2,
    topCount: 1,
    middleCount: 1,
    baseCount: 0,
  },
  {
    id: 'n4',
    name: 'Damask Rose',
    olfactoryFamily: undefined,
    isBespokeActive: true,
    totalUsage: 0,
    topCount: 0,
    middleCount: 0,
    baseCount: 0,
  },
];

test('normalizeNoteKey & resolveCanonicalNoteName: resolves master casing cleanly', () => {
  assert.equal(normalizeNoteKey('  BerGaMot  '), 'bergamot');
  assert.equal(resolveCanonicalNoteName('  bergamot ', MOCK_MASTER), 'Bergamot');
  assert.equal(resolveCanonicalNoteName('  Yuzu  ', MOCK_MASTER), 'Yuzu');
  assert.equal(resolveCanonicalNoteName('   ', MOCK_MASTER), '');
  assert.equal(findExactMasterMatch('oud', MOCK_MASTER)?.id, 'n2');
  assert.equal(findExactMasterMatch('Unknown', MOCK_MASTER), undefined);
});

test('hasNoteInLayer & getCrossLayerUsage: detects layer presence case-insensitively', () => {
  const pyramid = {
    top: ['Bergamot', 'Cardamom'],
    middle: ['Damask Rose'],
    base: ['bergamot', 'Oud'],
  };

  assert.equal(hasNoteInLayer(pyramid.top, 'BERGAMOT'), true);
  assert.equal(hasNoteInLayer(pyramid.middle, 'Oud'), false);
  assert.deepEqual(getCrossLayerUsage('Bergamot', 'top', pyramid), ['base']);
  assert.deepEqual(getCrossLayerUsage('bergamot', 'middle', pyramid), ['top', 'base']);
});

test('extractOlfactoryFamilies & filterAndSortMasterNotes: sorts by usage desc then alphabetical', () => {
  assert.deepEqual(extractOlfactoryFamilies(MOCK_MASTER), [
    'Aromatic',
    'Citrus',
    'Spicy',
    'Woody / Oriental',
  ]);

  const allSorted = filterAndSortMasterNotes(MOCK_MASTER, '', 'ALL');
  assert.deepEqual(
    allSorted.map((n) => n.name),
    ['Bergamot', 'Cardamom', 'Oud', 'Damask Rose']
  );

  // Filter by family name via substring search & explicit family pill
  assert.deepEqual(
    filterAndSortMasterNotes(MOCK_MASTER, 'woody', 'ALL').map((n) => n.name),
    ['Oud']
  );
  assert.deepEqual(
    filterAndSortMasterNotes(MOCK_MASTER, '', 'Aromatic').map((n) => n.name),
    ['Damask Rose']
  );
  // Notes with isBespokeActive === false remain included (ADR-0028)
  assert.ok(allSorted.some((n) => n.name === 'Oud' && n.isBespokeActive === false));
});

test('canonicalizePyramidPayload: deduplicates layers case-insensitively and preserves layer stories', () => {
  const stories: NoteStory[] = [
    { note: 'bergamot', layer: 'top', tagline: 'Bright Zest', paragraph: 'Top story.' },
    { note: 'BERGAMOT', layer: 'base', tagline: 'Dry Trail', paragraph: 'Base story.' },
    { note: '   ', layer: 'middle', tagline: 'Ignored', paragraph: '' },
  ];

  const result = canonicalizePyramidPayload(
    {
      top: ['bergamot', 'BERGAMOT', '  Yuzu  ', '   '],
      middle: ['damask rose'],
      base: ['BERGAMOT'],
    },
    stories,
    MOCK_MASTER
  );

  assert.deepEqual(result.notes.top, ['Bergamot', 'Yuzu']);
  assert.deepEqual(result.notes.middle, ['Damask Rose']);
  assert.deepEqual(result.notes.base, ['Bergamot']);
  assert.equal(result.noteStories.length, 2);
  assert.deepEqual(result.noteStories[0], {
    note: 'Bergamot',
    layer: 'top',
    tagline: 'Bright Zest',
    paragraph: 'Top story.',
  });
  assert.deepEqual(result.noteStories[1], {
    note: 'Bergamot',
    layer: 'base',
    tagline: 'Dry Trail',
    paragraph: 'Base story.',
  });
});
