import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAllProducts,
  getProductBySlug,
  getAllFragranceNotes,
  getFragranceNotesFromProducts,
  filterProducts,
  mapSupabaseRowToProduct,
  getHighlightStories,
  type SupabaseProductRow,
} from '../src/lib/catalog.ts';
import { MOCK_PRODUCTS } from '../src/lib/mock-data.ts';

test('getAllProducts: returns all active products', () => {
  const products = getAllProducts();
  assert.equal(products.length, 6);
  assert.ok(products.every((p) => p.isActive));
});

test('getProductBySlug: retrieves specific product or undefined if missing', () => {
  const sello = getProductBySlug('sello-cendana');
  assert.ok(sello);
  assert.equal(sello?.name, 'Sello Cendana');
  assert.equal(sello?.variants?.length, 2);

  const missing = getProductBySlug('non-existent-perfume');
  assert.equal(missing, undefined);
});

test('getAllFragranceNotes: returns deduplicated sorted list of notes', () => {
  assert.deepEqual(getAllFragranceNotes(), []);

  const prev0 = MOCK_PRODUCTS[0].notes;
  const prev1 = MOCK_PRODUCTS[1].notes;
  try {
    MOCK_PRODUCTS[0].notes = { top: ['Bergamont', 'Melon'], middle: ['Jasmine'], base: ['Guaiacwood'] };
    MOCK_PRODUCTS[1].notes = { top: ['Bergamont'], middle: ['Tuberose Absolut'], base: ['Animalik'] };

    const notes = getAllFragranceNotes();
    assert.deepEqual(notes, ['Animalik', 'Bergamont', 'Guaiacwood', 'Jasmine', 'Melon', 'Tuberose Absolut']);
    const sortedCopy = [...notes].sort();
    assert.deepEqual(notes, sortedCopy);
  } finally {
    MOCK_PRODUCTS[0].notes = prev0;
    MOCK_PRODUCTS[1].notes = prev1;
  }
});

test('filterProducts: filters by category and note properly', () => {
  const unisex = filterProducts('UNISEX');
  assert.equal(unisex.length, 4);
  assert.ok(unisex.every((p) => p.gender === 'UNISEX' && p.category === 'UNISEX'));

  const women = filterProducts('WOMEN');
  assert.equal(women.length, 1);
  assert.equal(women[0].slug, 'crimson-amber');
  assert.equal(women[0].gender, 'WOMEN');

  const prev0 = MOCK_PRODUCTS[0].notes;
  const prev2 = MOCK_PRODUCTS[2].notes;
  try {
    MOCK_PRODUCTS[0].notes = { top: ['Bergamont'], middle: [], base: [] };
    MOCK_PRODUCTS[2].notes = { top: ['Bergamont'], middle: [], base: [] };
    const bergamontProducts = filterProducts('ALL', 'Bergamont');
    assert.equal(bergamontProducts.length, 2); // Sello Cendana & Priyayi Heritage
  } finally {
    MOCK_PRODUCTS[0].notes = prev0;
    MOCK_PRODUCTS[2].notes = prev2;
  }
});

test('mapSupabaseRowToProduct: correctly maps relational row to domain entity', () => {
  const mockRow: SupabaseProductRow = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    slug: 'amber-oud',
    name: 'Amber Oud',
    tagline: 'Deep Oriental Resin',
    description: 'A rich scent of amber and smoky agarwood.',
    category: 'UNISEX',
    longevity: '8-10 Hours',
    sillage: 'Strong',
    is_featured: true,
    is_active: true,
    created_at: '2026-11-16T00:00:00Z',
    updated_at: '2026-11-16T00:00:00Z',
    variants: [
      {
        id: 'var-1',
        product_id: '123e4567-e89b-12d3-a456-426614174000',
        name: '50ml',
        size_ml: 50,
        price: 299000,
        status: 'IN_STOCK',
        sku: 'AO-50',
        display_order: 1,
      },
    ],
    images: [
      {
        id: 'img-1',
        product_id: '123e4567-e89b-12d3-a456-426614174000',
        image_url: '/images/products/amber-oud.svg',
        alt_text: 'Amber Oud Bottle',
        display_order: 1,
        is_primary: true,
      },
    ],
    product_notes: [
      {
        note_type: 'TOP',
        fragrance_notes: { id: 'n1', name: 'Saffron' },
        story_tagline: 'Kesan pertama',
        story_paragraph: 'Pedas manis yang menyapa.',
      },
      {
        note_type: 'MIDDLE',
        fragrance_notes: { id: 'n2', name: 'Rose' },
        story_tagline: null,
        story_paragraph: null,
      },
      {
        note_type: 'BASE',
        fragrance_notes: { id: 'n3', name: 'Oud' },
        story_tagline: 'Akar gelap',
        story_paragraph: 'Jejak yang tinggal lama.',
      },
    ],
  };

  const domain = mapSupabaseRowToProduct(mockRow);
  assert.equal(domain.name, 'Amber Oud');
  assert.equal(domain.gender, 'UNISEX');
  assert.equal(domain.category, 'UNISEX');
  assert.equal(domain.variants?.length, 1);
  assert.equal(domain.variants?.[0].price, 299000);
  assert.deepEqual(domain.notes?.top, ['Saffron']);
  assert.deepEqual(domain.notes?.middle, ['Rose']);
  assert.deepEqual(domain.notes?.base, ['Oud']);
  assert.equal(domain.images?.length, 1);
});

test('mapSupabaseRowToProduct: maps note stories in pyramid order with null fallback values', () => {
  const row: SupabaseProductRow = {
    id: 'row-story',
    slug: 'story-product',
    name: 'Story Product',
    tagline: null,
    description: 'A product with note stories.',
    category: 'UNISEX',
    longevity: null,
    sillage: null,
    is_featured: false,
    is_active: true,
    created_at: '2026-11-20T00:00:00Z',
    updated_at: '2026-11-20T00:00:00Z',
    product_notes: [
      {
        note_type: 'BASE',
        fragrance_notes: { id: 'n3', name: 'Oud' },
        story_tagline: 'Base story',
        story_paragraph: 'Base paragraph.',
      },
      {
        note_type: 'TOP',
        fragrance_notes: { id: 'n1', name: 'Bergamot' },
        story_tagline: 'Top story',
        story_paragraph: 'Top paragraph.',
      },
      {
        note_type: 'MIDDLE',
        fragrance_notes: { id: 'n2', name: 'Iris' },
        story_tagline: null,
        story_paragraph: null,
      },
    ],
  };

  const domain = mapSupabaseRowToProduct(row);
  assert.deepEqual(
    domain.noteStories?.map((s) => `${s.layer}:${s.note}`),
    ['top:Bergamot', 'middle:Iris', 'base:Oud']
  );
  assert.equal(domain.noteStories?.[1].tagline, '');
  assert.equal(domain.noteStories?.[2].paragraph, 'Base paragraph.');
});

test('mapSupabaseRowToProduct & getFragranceNotesFromProducts: maps display_name without polluting canonical pyramid notes', () => {
  const row: SupabaseProductRow = {
    id: 'row-alias',
    slug: 'imperial-wedding-solo',
    name: 'Imperial Wedding Solo',
    tagline: null,
    description: 'Signature wedding blend.',
    gender: 'UNISEX',
    longevity: null,
    sillage: null,
    is_featured: false,
    is_active: true,
    created_at: '2026-11-28T00:00:00Z',
    updated_at: '2026-11-28T00:00:00Z',
    product_notes: [
      {
        note_type: 'MIDDLE',
        display_name: '  Dark Tuberose  ',
        fragrance_notes: { id: 'n1', name: 'Tuberose' },
        story_tagline: null,
        story_paragraph: null,
      },
      {
        note_type: 'BASE',
        display_name: '   ',
        fragrance_notes: { id: 'n2', name: 'Animalik' },
        story_tagline: null,
        story_paragraph: null,
      },
    ],
  };

  const domain = mapSupabaseRowToProduct(row);
  assert.deepEqual(domain.notes?.middle, ['Tuberose']);
  assert.deepEqual(domain.notes?.base, ['Animalik']);
  assert.equal(domain.noteStories?.[0].displayName, 'Dark Tuberose');
  assert.equal('displayName' in (domain.noteStories?.[1] ?? {}), false);

  const notesList = getFragranceNotesFromProducts([
    domain,
    { ...domain, id: 'inactive', isActive: false, notes: { top: ['HiddenNote'], middle: [], base: [] } },
  ]);
  assert.deepEqual(notesList, ['Animalik', 'Tuberose']);
});

test('getHighlightStories: returns 4 curated chapters with narrative copy and styling', () => {
  const stories = getHighlightStories();
  assert.equal(stories.length, 4);
  assert.equal(stories[0].slug, 'sello-cendana');
  assert.equal(stories[0].chapterNumber, '01 / 04');
  assert.equal(stories[1].slug, 'noir-mystique');
  assert.equal(stories[2].slug, 'crimson-amber');
  assert.equal(stories[3].slug, 'priyayi-heritage');
  assert.ok(stories.every((s) => s.ambientBg && s.ambientAccent && s.heroImage && s.priceFormatted));
});
