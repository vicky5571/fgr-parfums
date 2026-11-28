import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllNotesWithUsage,
  saveNoteToDatabase,
  deleteNoteFromDatabase,
  resetMemoryNotes,
  ensureMemoryNotesExist,
} from '../src/lib/notes-data.ts';
import { getAllNoteCategories } from '../src/lib/note-categories.ts';
import { formatPyramidUsageSummary, inferOlfactoryFamily } from '../src/lib/note-defaults.ts';
import { getIngredientColor } from '../src/lib/bespoke-colors.ts';
import { MOCK_PRODUCTS } from '../src/lib/mock-data.ts';
import { persistProductNotes } from '../src/lib/note-persistence.ts';

test('getAllNotesWithUsage: returns curated 10 master notes sorted by name with accurate usage stats and distinct colors', async () => {
  resetMemoryNotes();
  const initialNotes = await getAllNotesWithUsage();
  assert.deepEqual(
    initialNotes.map((n) => n.name),
    [
      'Animalik',
      'Bergamont',
      'Eucalyptus',
      'Green',
      'Guaiacwood',
      'Jasmine',
      'Melon',
      'Patcholi Sumatra Vanila',
      'Skin Scent',
      'Tuberose Absolut',
    ]
  );

  const bergamont = initialNotes.find((n) => n.name === 'Bergamont');
  assert.equal(bergamont?.noteCategory, 'TOP');
  assert.equal(bergamont?.olfactoryFamily, 'Citrus');
  assert.equal(bergamont?.totalUsage, 0);

  const patcholi = initialNotes.find((n) => n.name === 'Patcholi Sumatra Vanila');
  assert.equal(patcholi?.noteCategory, 'BASE');
  assert.equal(inferOlfactoryFamily('Patcholi Sumatra Vanila'), 'Earthy / Gourmand');
  assert.equal(getIngredientColor('Bergamont', initialNotes), '#F59E0B');
  assert.equal(getIngredientColor('Patcholi Sumatra Vanila', initialNotes), '#5C4033');
  assert.equal(getIngredientColor('Animalik', initialNotes), '#451A03');

  const prevNotes = MOCK_PRODUCTS[0].notes;
  try {
    MOCK_PRODUCTS[0].notes = { top: ['Bergamont'], middle: ['Jasmine'], base: ['Guaiacwood'] };
    const linked = await getAllNotesWithUsage();
    const linkedBergamont = linked.find((n) => n.name === 'Bergamont');
    assert.equal(linkedBergamont?.topCount, 1);
    assert.equal(linkedBergamont?.totalUsage, 1);
  } finally {
    MOCK_PRODUCTS[0].notes = prevNotes;
  }
});

test('saveNoteToDatabase: creates new master note', async () => {
  resetMemoryNotes();
  const res = await saveNoteToDatabase({
    name: 'Indonesian Nutmeg',
    olfactoryFamily: 'Spicy',
    description: 'Pala khas Banda dengan aroma hangat memikat.',
  });

  assert.equal(res.success, true);
  assert.ok(res.data?.id);
  assert.equal(res.data?.name, 'Indonesian Nutmeg');

  const notes = await getAllNotesWithUsage();
  assert.ok(notes.some((n) => n.name === 'Indonesian Nutmeg'));
  resetMemoryNotes();
});

test('saveNoteToDatabase: updates note and cascades rename in memory', async () => {
  resetMemoryNotes();
  const notes = await getAllNotesWithUsage();
  const guaiacwood = notes.find((n) => n.name.toLowerCase() === 'guaiacwood');
  assert.ok(guaiacwood);

  const res = await saveNoteToDatabase({
    id: guaiacwood!.id,
    name: 'Smoky Guaiacwood',
    olfactoryFamily: 'Woody / Smoky',
  });
  assert.equal(res.success, true);

  const updatedNotes = await getAllNotesWithUsage();
  assert.ok(updatedNotes.some((n) => n.name === 'Smoky Guaiacwood'));
  resetMemoryNotes();
});

test('deleteNoteFromDatabase: enforces deletion guard when note is used in active perfumes', async () => {
  resetMemoryNotes();
  const notes = await getAllNotesWithUsage();
  const bergamont = notes.find((n) => n.name === 'Bergamont');
  assert.ok(bergamont);

  const prevNotes = MOCK_PRODUCTS[0].notes;
  try {
    MOCK_PRODUCTS[0].notes = { top: ['Bergamont'], middle: [], base: [] };
    const res = await deleteNoteFromDatabase(bergamont!.id);
    assert.equal(res.success, false);
    assert.match(res.error || '', /Aroma note masih terhubung/);
  } finally {
    MOCK_PRODUCTS[0].notes = prevNotes;
  }

  // Unlinked note can be deleted cleanly
  const newNote = await saveNoteToDatabase({
    name: 'Unused Test Note',
    olfactoryFamily: 'Floral',
  });
  assert.ok(newNote.data?.id);

  const delRes = await deleteNoteFromDatabase(newNote.data!.id);
  assert.equal(delRes.success, true);
  resetMemoryNotes();
});

test('saveNoteToDatabase: initializes bespoke defaults to 0/null/true and validates surcharge & hex color', async () => {
  resetMemoryNotes();
  const initialNotes = await getAllNotesWithUsage();
  assert.ok(initialNotes.every((n) => n.bespokeSurcharge === 0 && n.liquidColor === null && n.isBespokeActive === true));

  const negFee = await saveNoteToDatabase({ name: 'Bad Fee', bespokeSurcharge: -5000 });
  assert.equal(negFee.success, false);
  assert.match(negFee.error || '', /tidak boleh negatif/);

  const badHex = await saveNoteToDatabase({ name: 'Bad Color', liquidColor: 'red' });
  assert.equal(badHex.success, false);
  assert.match(badHex.error || '', /#RRGGBB/);

  const created = await saveNoteToDatabase({
    name: 'Taif Rose Reserve',
    olfactoryFamily: 'Floral',
    bespokeSurcharge: 45000,
    liquidColor: '#9f1239',
    isBespokeActive: false,
  });
  assert.equal(created.success, true);
  assert.equal(created.data?.bespokeSurcharge, 45000);
  assert.equal(created.data?.liquidColor, '#9F1239');
  assert.equal(created.data?.isBespokeActive, false);

  // Partial update without bespoke fields preserves existing bespoke values
  const renamed = await saveNoteToDatabase({ id: created.data!.id, name: 'Taif Rose Extra' });
  assert.equal(renamed.data?.bespokeSurcharge, 45000);
  assert.equal(renamed.data?.isBespokeActive, false);

  // Explicit null resets liquidColor to automatic
  const resetColor = await saveNoteToDatabase({ id: created.data!.id, name: 'Taif Rose Extra', liquidColor: null });
  assert.equal(resetColor.data?.liquidColor, null);
});

test('persistProductNotes: reuses existing master notes case-insensitively before inserting new names', async () => {
  const existingMaster = [{ id: 'db-bergamot', name: 'Bergamot' }];
  const upsertedBatches: Array<Array<{ name: string }>> = [];
  const insertedPivots: Array<Record<string, unknown>> = [];
  let deletedProductId = '';

  const fakeSupabase = {
    from(table: string) {
      if (table === 'product_notes') {
        return {
          delete() {
            return {
              async eq(_col: string, val: string) {
                deletedProductId = val;
                return { error: null };
              },
            };
          },
          async insert(rows: Array<Record<string, unknown>>) {
            insertedPivots.push(...rows);
            return { error: null };
          },
        };
      }
      if (table === 'fragrance_notes') {
        return {
          select() {
            return {
              in(_col: string, names: string[]) {
                return Promise.resolve({
                  data: existingMaster.filter((r) => names.includes(r.name)),
                  error: null,
                });
              },
              then(resolve: (value: { data: typeof existingMaster; error: null }) => void) {
                return Promise.resolve({ data: existingMaster, error: null }).then(resolve);
              },
            };
          },
          async upsert(rows: Array<{ name: string }>) {
            upsertedBatches.push(rows);
            for (const row of rows) {
              if (!existingMaster.some((m) => m.name === row.name)) {
                existingMaster.push({ id: `db-${row.name.toLowerCase()}`, name: row.name });
              }
            }
            return { error: null };
          },
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  };

  await persistProductNotes(
    fakeSupabase as never,
    'prod-1',
    { top: ['bergamot', 'BERGAMOT'], middle: ['Yuzu'], base: [] },
    [{ note: 'BERGAMOT', layer: 'top', displayName: '  Bright Bergamot  ', tagline: 'Bright Zest', paragraph: 'Sparkling opening.' }]
  );

  assert.equal(deletedProductId, 'prod-1');
  assert.equal(upsertedBatches.length, 1);
  assert.deepEqual(upsertedBatches[0], [{ name: 'Yuzu' }]);
  assert.deepEqual(insertedPivots, [
    {
      product_id: 'prod-1',
      note_id: 'db-bergamot',
      note_type: 'TOP',
      display_name: 'Bright Bergamot',
      story_tagline: 'Bright Zest',
      story_paragraph: 'Sparkling opening.',
    },
    {
      product_id: 'prod-1',
      note_id: 'db-yuzu',
      note_type: 'MIDDLE',
      display_name: null,
      story_tagline: null,
      story_paragraph: null,
    },
  ]);
});

test('getAllNoteCategories & saveNoteToDatabase: manages fixed ALL/TOP/HEART/BASE category defaults and validation', async () => {
  resetMemoryNotes();
  const categories = await getAllNoteCategories();
  assert.deepEqual(
    categories.map((c) => c.code),
    ['ALL', 'TOP', 'HEART', 'BASE']
  );

  const initialNotes = await getAllNotesWithUsage();
  assert.deepEqual(
    initialNotes.filter((n) => n.noteCategory === 'TOP').map((n) => n.name),
    ['Bergamont', 'Eucalyptus', 'Green', 'Melon']
  );
  assert.deepEqual(
    initialNotes.filter((n) => n.noteCategory === 'HEART').map((n) => n.name),
    ['Jasmine', 'Tuberose Absolut']
  );
  assert.deepEqual(
    initialNotes.filter((n) => n.noteCategory === 'BASE').map((n) => n.name),
    ['Animalik', 'Guaiacwood', 'Patcholi Sumatra Vanila', 'Skin Scent']
  );

  const invalidRes = await saveNoteToDatabase({
    name: 'Invalid Tier',
    noteCategory: 'INVALID' as never,
  });
  assert.equal(invalidRes.success, false);
  assert.match(invalidRes.error || '', /All, Top, Heart, atau Base/);

  const baseRes = await saveNoteToDatabase({
    name: 'Siam Benzoin',
    olfactoryFamily: 'Amber / Resin',
    noteCategory: 'BASE',
  });
  assert.equal(baseRes.success, true);
  assert.equal(baseRes.data?.noteCategory, 'BASE');

  // Partial edit without noteCategory preserves BASE
  const renamed = await saveNoteToDatabase({
    id: baseRes.data!.id,
    name: 'Siam Benzoin Extra',
  });
  assert.equal(renamed.data?.noteCategory, 'BASE');

  ensureMemoryNotesExist(['Yuzu']);
  const afterEnsure = await getAllNotesWithUsage();
  const yuzu = afterEnsure.find((n) => n.name === 'Yuzu');
  assert.equal(yuzu?.noteCategory, 'ALL');
  resetMemoryNotes();
});

test('formatPyramidUsageSummary: displays T, H, B for ALL and single tier for TOP/HEART/BASE', () => {
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: 'ALL', topCount: 1, middleCount: 2, baseCount: 3 }),
    '(T:1 · H:2 · B:3)'
  );
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: undefined, topCount: 0, middleCount: 1, baseCount: 0 }),
    '(T:0 · H:1 · B:0)'
  );
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: 'TOP', topCount: 2, middleCount: 0, baseCount: 0 }),
    '(T:2)'
  );
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: 'HEART', topCount: 0, middleCount: 4, baseCount: 0 }),
    '(H:4)'
  );
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: 'BASE', topCount: 0, middleCount: 0, baseCount: 1 }),
    '(B:1)'
  );
  assert.equal(
    formatPyramidUsageSummary({ noteCategory: 'BASE', topCount: 1, middleCount: 0, baseCount: 2 }),
    '(B:2 · +1 other)'
  );
  assert.equal(
    formatPyramidUsageSummary(
      { noteCategory: 'BASE', topCount: 1, middleCount: 0, baseCount: 2 },
      'id'
    ),
    '(B:2 · +1 lain)'
  );
});
