import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  mutateVariantStatus,
  mutateProductActive,
  saveProductToDatabase,
  deleteProductFromDatabase,
} from '../src/lib/catalog-mutations.ts';
import type { AdminProductInput } from '../src/lib/catalog-mutations.ts';
import { MOCK_PRODUCTS } from '../src/lib/mock-data.ts';
import { getAllNotesWithUsage, resetMemoryNotes } from '../src/lib/notes-data.ts';

test('mutateVariantStatus: successfully updates variant availability status in memory', async () => {
  const targetProduct = MOCK_PRODUCTS[0];
  const targetVariant = targetProduct.variants?.[0];
  assert.ok(targetVariant);

  const initialStatus = targetVariant.status;
  const newStatus = initialStatus === 'IN_STOCK' ? 'OUT_OF_STOCK' : 'IN_STOCK';

  await mutateVariantStatus(targetVariant.id, newStatus);
  assert.equal(targetVariant.status, newStatus);

  // Restore
  await mutateVariantStatus(targetVariant.id, initialStatus);
  assert.equal(targetVariant.status, initialStatus);
});

test('mutateProductActive: toggles active status of a product', async () => {
  const targetProduct = MOCK_PRODUCTS[0];
  const initialActive = targetProduct.isActive;

  await mutateProductActive(targetProduct.id, !initialActive);
  assert.equal(targetProduct.isActive, !initialActive);

  // Restore
  await mutateProductActive(targetProduct.id, initialActive);
  assert.equal(targetProduct.isActive, initialActive);
});

test('saveProductToDatabase & deleteProductFromDatabase: adds and removes product', async () => {
  const initialCount = MOCK_PRODUCTS.length;
  const testInput: AdminProductInput = {
    name: 'Oud Sahara',
    tagline: 'Gurun pasir mistis',
    description: 'Parfum mewah beraroma oud dan rempah.',
    gender: 'UNISEX',
    category: 'UNISEX',
    isFeatured: false,
    isActive: true,
    notes: {
      top: ['Saffron'],
      middle: ['Oud'],
      base: ['Amber'],
    },
    noteStories: [],
    variants: [
      {
        name: '50ml',
        price: 350000,
        status: 'IN_STOCK',
        displayOrder: 1,
      },
    ],
    images: [
      {
        imageUrl: '/images/products/noir-elixir.svg',
        displayOrder: 1,
        isPrimary: true,
      },
    ],
  };

  const testId = 'prod-test-oud-sahara';
  const testSlug = 'oud-sahara';

  await saveProductToDatabase(testInput, testSlug, testId);
  assert.equal(MOCK_PRODUCTS.length, initialCount + 1);

  const found = MOCK_PRODUCTS.find((p) => p.id === testId);
  assert.ok(found);
  assert.equal(found?.name, 'Oud Sahara');
  assert.equal(found?.variants?.length, 1);

  // Clean up with delete
  await deleteProductFromDatabase(testId);
  assert.equal(MOCK_PRODUCTS.length, initialCount);
  assert.equal(MOCK_PRODUCTS.find((p) => p.id === testId), undefined);
});

test('saveProductToDatabase: canonicalizes existing notes and adds unseen notes to memoryNotesStore', async () => {
  resetMemoryNotes();
  const initialProductCount = MOCK_PRODUCTS.length;
  const testId = 'prod-test-yuzu-notes';

  const input: AdminProductInput = {
    name: 'Yuzu Accord',
    description: 'Uji sinkronisasi catatan aroma master secara offline.',
    gender: 'UNISEX',
    category: 'UNISEX',
    isFeatured: false,
    isActive: true,
    notes: {
      top: ['  bergamont ', 'BERGAMONT', '  Yuzu  '],
      middle: ['Jasmine'],
      base: [],
    },
    noteStories: [
      { note: 'bergamont', layer: 'top', displayName: '  Royal Bergamont  ', tagline: 'Fresh Peel', paragraph: 'Citrus lift.' },
    ],
    variants: [{ name: '50ml', price: 299000, status: 'IN_STOCK', displayOrder: 1 }],
    images: [{ imageUrl: '/images/products/noir-elixir.svg', displayOrder: 1, isPrimary: true }],
  };

  await saveProductToDatabase(input, 'yuzu-accord', testId);
  const saved = MOCK_PRODUCTS.find((p) => p.id === testId);
  assert.ok(saved);
  assert.deepEqual(saved?.notes?.top, ['Bergamont', 'Yuzu']);
  assert.equal(saved?.noteStories?.[0].note, 'Bergamont');
  assert.equal(saved?.noteStories?.[0].displayName, 'Royal Bergamont');

  await saveProductToDatabase(
    { ...input, noteStories: [{ note: 'bergamont', layer: 'top', displayName: '   ', tagline: 'Fresh Peel', paragraph: 'Citrus lift.' }] },
    'yuzu-accord',
    testId
  );
  const cleared = MOCK_PRODUCTS.find((p) => p.id === testId);
  assert.equal('displayName' in (cleared?.noteStories?.[0] ?? {}), false);

  const allNotes = await getAllNotesWithUsage();
  assert.ok(allNotes.some((n) => n.name === 'Yuzu'));

  await deleteProductFromDatabase(testId);
  assert.equal(MOCK_PRODUCTS.length, initialProductCount);
  resetMemoryNotes();
});

test('deleteProductFromDatabase: throws when target product does not exist', async () => {
  await assert.rejects(
    () => deleteProductFromDatabase('prod-nonexistent-missing-id'),
    /tidak ditemukan/
  );
});

test('catalog delete guards: action checks backoffice auth, mutations verify deleted row, table surfaces errors, bootstrap guards re-seed', () => {
  const root = process.cwd();
  const actionsSrc = fs.readFileSync(path.join(root, 'src/actions/catalog.ts'), 'utf8');
  const mutationsSrc = fs.readFileSync(path.join(root, 'src/lib/catalog-mutations.ts'), 'utf8');
  const tableSrc = fs.readFileSync(path.join(root, 'src/components/admin/CatalogTable.tsx'), 'utf8');
  const bootstrapSrc = fs.readFileSync(path.join(root, 'supabase/dashboard-bootstrap.sql'), 'utf8');

  assert.match(actionsSrc, /resolveBackofficeActor/);
  assert.match(mutationsSrc, /createAdminClient/);
  assert.match(mutationsSrc, /\.delete\(\)\.eq\('id',\s*productId\)\.select\('id'\)/);
  assert.doesNotMatch(tableSrc, /\bconfirm\(/);
  assert.match(tableSrc, /role="alert"/);
  assert.match(tableSrc, /router\.refresh\(\)/);
  assert.match(bootstrapSrc, /WHERE NOT EXISTS\s*\(\s*SELECT 1 FROM public\.products\s*\)/i);
});
