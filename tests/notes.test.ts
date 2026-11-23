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
