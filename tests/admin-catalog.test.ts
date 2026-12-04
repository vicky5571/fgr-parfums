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
import { mapSupabaseRowToProduct, type SupabaseProductRow } from '../src/lib/catalog-mapper.ts';
import {
  reorderImageItems,
  removeImageItem,
  getPrimaryProductImage,
  getPrimaryProductImageIndex,
} from '../src/lib/image-order.ts';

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

test('reorderImageItems & removeImageItem: reorders gallery items cleanly and re-indexes displayOrder', () => {
  const sample = [
    { id: 'img-1', imageUrl: '/a.webp', displayOrder: 1, isPrimary: false },
    { id: 'img-2', imageUrl: '/b.webp', displayOrder: 2, isPrimary: false },
    { id: 'img-3', imageUrl: '/c.webp', displayOrder: 3, isPrimary: true },
  ];

  const moved = reorderImageItems(sample, 2, 0);
  assert.deepEqual(
    moved.map((img) => ({ id: img.id, order: img.displayOrder, isPrimary: img.isPrimary })),
    [
      { id: 'img-3', order: 1, isPrimary: true },
      { id: 'img-1', order: 2, isPrimary: false },
      { id: 'img-2', order: 3, isPrimary: false },
    ]
  );

  // Removing primary promotes first remaining item to primary and re-indexes displayOrder
  const afterRemove = removeImageItem(moved, 0);
  assert.deepEqual(
    afterRemove.map((img) => ({ id: img.id, order: img.displayOrder, isPrimary: img.isPrimary })),
    [
      { id: 'img-1', order: 1, isPrimary: true },
      { id: 'img-2', order: 2, isPrimary: false },
    ]
  );
});

test('mapSupabaseRowToProduct: sorts images and variants by displayOrder ascending', () => {
  const row: SupabaseProductRow = {
    id: 'prod-1',
    slug: 'solo-imperial',
    name: 'Solo Imperial',
    tagline: null,
    description: 'Test description',
    gender: 'UNISEX',
    longevity: null,
    sillage: null,
    is_featured: false,
    is_active: true,
    created_at: '2026-12-04T00:00:00Z',
    updated_at: '2026-12-04T00:00:00Z',
    images: [
      { id: 'i-3', product_id: 'prod-1', image_url: '/3.webp', alt_text: null, display_order: 3, is_primary: true },
      { id: 'i-1', product_id: 'prod-1', image_url: '/1.webp', alt_text: null, display_order: 1, is_primary: false },
      { id: 'i-2', product_id: 'prod-1', image_url: '/2.webp', alt_text: null, display_order: 2, is_primary: false },
    ],
    variants: [
      { id: 'v-2', product_id: 'prod-1', name: '50ml', size_ml: 50, price: 400000, status: 'IN_STOCK', sku: null, display_order: 2 },
      { id: 'v-1', product_id: 'prod-1', name: '30ml', size_ml: 30, price: 250000, status: 'IN_STOCK', sku: null, display_order: 1 },
    ],
  };

  const mapped = mapSupabaseRowToProduct(row);
  assert.deepEqual(mapped.images?.map((i) => i.id), ['i-1', 'i-2', 'i-3']);
  assert.deepEqual(mapped.variants?.map((v) => v.id), ['v-1', 'v-2']);
});

test('ImageUploader drag-and-drop & keyboard reorder contract', () => {
  const src = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/form/ImageUploader.tsx'),
    'utf8'
  );
  assert.doesNotMatch(src, /key=\{idx\}/);
  assert.match(src, /onPointerDown/);
  assert.match(src, /elementsFromPoint/);
  assert.match(src, /role="status"/);
  assert.match(src, /touch-none/);
});

test('getPrimaryProductImage & storefront callers: always prefer isPrimary image over index 0', () => {
  const nonFirstPrimary = [
    { id: 'img-1', imageUrl: '/box1.webp', displayOrder: 1, isPrimary: false },
    { id: 'img-2', imageUrl: '/box2.webp', displayOrder: 2, isPrimary: false },
    { id: 'img-3', imageUrl: '/bottle.webp', displayOrder: 3, isPrimary: true },
  ];

  assert.equal(getPrimaryProductImage(nonFirstPrimary)?.imageUrl, '/bottle.webp');
  assert.equal(getPrimaryProductImageIndex(nonFirstPrimary), 2);
  assert.equal(getPrimaryProductImage([{ imageUrl: '/only.webp', isPrimary: false }])?.imageUrl, '/only.webp');
  assert.equal(getPrimaryProductImageIndex([]), 0);
  assert.equal(getPrimaryProductImage(undefined), undefined);

  const root = process.cwd();
  const detailSrc = fs.readFileSync(path.join(root, 'src/components/product/ProductDetailClient.tsx'), 'utf8');
  assert.match(detailSrc, /getPrimaryProductImage\s*\(\s*product\.images\s*\)/);
  assert.doesNotMatch(detailSrc, /product\.images\?\.\[0\]/);

  const gallerySrc = fs.readFileSync(path.join(root, 'src/components/product/ProductGallery.tsx'), 'utf8');
  assert.match(gallerySrc, /getPrimaryProductImageIndex/);
  assert.doesNotMatch(gallerySrc, /useState\s*\(\s*0\s*\)/);
});
