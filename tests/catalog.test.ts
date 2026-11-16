import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllProducts,
  getProductBySlug,
  getAllFragranceNotes,
  filterProducts,
} from '../src/lib/catalog.ts';

test('getAllProducts: returns all active products', () => {
  const products = getAllProducts();
  assert.equal(products.length, 4);
  assert.ok(products.every((p) => p.isActive));
});

test('getProductBySlug: retrieves specific product or undefined if missing', () => {
  const santal = getProductBySlug('santal-royal');
  assert.ok(santal);
  assert.equal(santal?.name, 'Santal Royal');
  assert.equal(santal?.variants?.length, 2);

  const missing = getProductBySlug('non-existent-perfume');
  assert.equal(missing, undefined);
});

test('getAllFragranceNotes: returns deduplicated sorted list of notes', () => {
  const notes = getAllFragranceNotes();
  assert.ok(notes.length > 0);
  assert.ok(notes.includes('Bergamot'));
  assert.ok(notes.includes('Sandalwood'));
  assert.ok(notes.includes('Cardamom'));
  // Check sorting
  const sortedCopy = [...notes].sort();
  assert.deepEqual(notes, sortedCopy);
});

test('filterProducts: filters by category and note properly', () => {
  const unisex = filterProducts('UNISEX');
  assert.equal(unisex.length, 2);
  assert.ok(unisex.every((p) => p.category === 'UNISEX'));

  const women = filterProducts('WOMEN');
  assert.equal(women.length, 1);
  assert.equal(women[0].slug, 'velvet-rose');

  const bergamotProducts = filterProducts('ALL', 'Bergamot');
  assert.equal(bergamotProducts.length, 2); // Velvet Rose & Citrus Mirage
});
