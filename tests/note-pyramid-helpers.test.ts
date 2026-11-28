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
  damerauLevenshteinDistance,
  findFuzzyMasterMatches,
  resolveEnterMasterMatch,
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
  {
    id: 'n5',
    name: 'Tuberose',
    olfactoryFamily: 'Floral',
    isBespokeActive: true,
    totalUsage: 1,
    topCount: 0,
    middleCount: 1,
    baseCount: 0,
  },
  {
    id: 'n6',
    name: 'Pink Pepper',
    olfactoryFamily: 'Spicy',
    isBespokeActive: true,
    totalUsage: 3,
    topCount: 2,
    middleCount: 1,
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
    'Floral',
    'Spicy',
    'Woody / Oriental',
  ]);

  const allSorted = filterAndSortMasterNotes(MOCK_MASTER, '', 'ALL');
  assert.deepEqual(
    allSorted.map((n) => n.name),
    ['Bergamot', 'Pink Pepper', 'Cardamom', 'Oud', 'Tuberose', 'Damask Rose']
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

test('damerauLevenshteinDistance & findFuzzyMasterMatches: catches typos without short-word false positives', () => {
  assert.equal(damerauLevenshteinDistance('tubeerose', 'tuberose'), 1);
  assert.equal(damerauLevenshteinDistance('tuebrose', 'tuberose'), 1);

  assert.deepEqual(
    findFuzzyMasterMatches(MOCK_MASTER, 'tubeerose', 'ALL').map((n) => n.name),
    ['Tuberose']
  );
  assert.deepEqual(
    findFuzzyMasterMatches(MOCK_MASTER, 'peper', 'ALL').map((n) => n.name),
    ['Pink Pepper']
  );
  // Short queries (< 4 chars) and distant unseen words (Yuzu) do not fuzzy-match
  assert.deepEqual(findFuzzyMasterMatches(MOCK_MASTER, 'oue', 'ALL'), []);
  assert.deepEqual(findFuzzyMasterMatches(MOCK_MASTER, 'yuzu', 'ALL'), []);
});

test('resolveEnterMasterMatch: picks exact, direct, or fuzzy master note and skips already selected', () => {
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'bergamot', 'ALL')?.name, 'Bergamot');
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'berga', 'ALL')?.name, 'Bergamot');
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'tubeerose', 'ALL')?.name, 'Tuberose');
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'tuebrose', 'ALL')?.name, 'Tuberose');
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'peper', 'ALL')?.name, 'Pink Pepper');
  // Skips notes already active in the current layer so Enter picks the next selectable match
  const partialCatalog: FragranceNoteWithStats[] = [
    { id: 'a1', name: 'Benzoin', olfactoryFamily: 'Amber / Resin', totalUsage: 1, topCount: 1, middleCount: 0, baseCount: 0 },
    ...MOCK_MASTER,
  ];
  assert.equal(
    resolveEnterMasterMatch(partialCatalog, 'be', 'ALL', ['Benzoin'])?.name,
    'Bergamot'
  );
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'bergamot', 'ALL', ['Bergamot']), undefined);
  // Truly unseen note returns undefined so Enter never triggers quick note creation
  assert.equal(resolveEnterMasterMatch(MOCK_MASTER, 'Yuzu', 'ALL'), undefined);
});

test('canonicalizePyramidPayload: deduplicates layers case-insensitively and preserves layer stories', () => {
  const stories: NoteStory[] = [
    { note: 'bergamot', layer: 'top', displayName: '  Green Bergamot  ', tagline: 'Bright Zest', paragraph: 'Top story.' },
    { note: 'BERGAMOT', layer: 'base', displayName: '   ', tagline: 'Dry Trail', paragraph: 'Base story.' },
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
    displayName: 'Green Bergamot',
    tagline: 'Bright Zest',
    paragraph: 'Top story.',
  });
  assert.deepEqual(result.noteStories[1], {
    note: 'Bergamot',
    layer: 'base',
    tagline: 'Dry Trail',
    paragraph: 'Base story.',
  });
  assert.equal('displayName' in result.noteStories[1], false);
});
