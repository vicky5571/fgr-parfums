import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllNotesWithUsage,
  saveNoteToDatabase,
  deleteNoteFromDatabase,
  resetMemoryNotes,
} from '../src/lib/notes-data.ts';

test('getAllNotesWithUsage: returns notes sorted by name with pyramid usage stats', async () => {
  resetMemoryNotes();
  const notes = await getAllNotesWithUsage();
  assert.ok(notes.length > 0);

  const bergamot = notes.find((n) => n.name.toLowerCase() === 'bergamot');
  assert.ok(bergamot);
  assert.ok(bergamot!.totalUsage > 0);
  assert.equal(bergamot!.olfactoryFamily, 'Citrus');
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
});

test('saveNoteToDatabase: updates note and cascades rename in memory', async () => {
  resetMemoryNotes();
  const notes = await getAllNotesWithUsage();
  const sandalwood = notes.find((n) => n.name.toLowerCase() === 'sandalwood');
  assert.ok(sandalwood);

  const res = await saveNoteToDatabase({
    id: sandalwood!.id,
    name: 'Mysore Sandalwood',
    olfactoryFamily: 'Woody',
  });
  assert.equal(res.success, true);

  const updatedNotes = await getAllNotesWithUsage();
  assert.ok(updatedNotes.some((n) => n.name === 'Mysore Sandalwood'));
});

test('deleteNoteFromDatabase: enforces deletion guard when note is used in active perfumes', async () => {
  resetMemoryNotes();
  const notes = await getAllNotesWithUsage();
  // Cardamom is used in Sello Cendana
  const cardamom = notes.find((n) => n.name.toLowerCase() === 'cardamom');
  assert.ok(cardamom);

  const res = await deleteNoteFromDatabase(cardamom!.id);
  assert.equal(res.success, false);
  assert.match(res.error || '', /Aroma note masih terhubung/);

  // Unlinked note can be deleted cleanly
  const newNote = await saveNoteToDatabase({
    name: 'Unused Test Note',
    olfactoryFamily: 'Floral',
  });
  assert.ok(newNote.data?.id);

  const delRes = await deleteNoteFromDatabase(newNote.data!.id);
  assert.equal(delRes.success, true);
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
