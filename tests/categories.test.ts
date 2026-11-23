import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllCategories,
  saveCategoryToDatabase,
  mutateCategoryActive,
  deleteCategoryFromDatabase,
  resetMemoryCategories,
} from '../src/lib/categories.ts';

test('getAllCategories: returns initial categories with product count', async () => {
  resetMemoryCategories();
  const categories = await getAllCategories();
  assert.ok(categories.length >= 3);
  assert.equal(categories[0].slug, 'unisex');
  assert.ok((categories[0].productCount ?? 0) > 0);
});

test('saveCategoryToDatabase: adds new category and auto-generates slug', async () => {
  resetMemoryCategories();
  const res = await saveCategoryToDatabase({
    name: 'Discovery Set',
    description: 'Paket sampel wewangian mini.',
    displayOrder: 10,
    isActive: true,
  });

  assert.equal(res.success, true);
  assert.ok(res.data);
  assert.equal(res.data?.name, 'Discovery Set');
  assert.equal(res.data?.slug, 'discovery-set');

  const all = await getAllCategories();
  assert.ok(all.some((c) => c.slug === 'discovery-set'));
});

test('mutateCategoryActive: toggles category active status', async () => {
  resetMemoryCategories();
  await mutateCategoryActive('cat-unisex', false);
  const categories = await getAllCategories();
  const unisex = categories.find((c) => c.id === 'cat-unisex');
  assert.equal(unisex?.isActive, false);

  await mutateCategoryActive('cat-unisex', true);
  const restored = await getAllCategories();
  const unisexRestored = restored.find((c) => c.id === 'cat-unisex');
  assert.equal(unisexRestored?.isActive, true);
});

test('deleteCategoryFromDatabase: enforces deletion guard when category has active products', async () => {
  resetMemoryCategories();
  // 'cat-unisex' is linked to multiple mock products
  const res = await deleteCategoryFromDatabase('cat-unisex');
  assert.equal(res.success, false);
  assert.match(res.error || '', /Kategori masih digunakan/);

  // Non-linked category can be safely deleted
  const added = await saveCategoryToDatabase({
    name: 'Seasonal Spring',
    displayOrder: 99,
  });
  assert.ok(added.data?.id);

  const delRes = await deleteCategoryFromDatabase(added.data!.id);
  assert.equal(delRes.success, true);
});
