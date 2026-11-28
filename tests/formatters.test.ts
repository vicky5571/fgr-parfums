import test from 'node:test';
import assert from 'node:assert/strict';
import { formatRupiah, getStartingPrice, getOverallProductStatus, getProductThemeColor, matchesProductSearch } from '../src/lib/formatters.ts';
import type { ProductVariant } from '../src/types/index.ts';

test('formatRupiah: correctly formats currency to Indonesian Rupiah', () => {
  const formattedZero = formatRupiah(0);
  assert.match(formattedZero, /Rp\s?0/);

  const formatted189k = formatRupiah(189000);
  assert.match(formatted189k, /Rp\s?189\.000/);

  const formatted325k = formatRupiah(325000);
  assert.match(formatted325k, /Rp\s?325\.000/);
});

test('getStartingPrice: returns 0 for empty or undefined variants', () => {
  assert.equal(getStartingPrice(), 0);
  assert.equal(getStartingPrice([]), 0);
});

test('getStartingPrice: returns the minimum price among variants', () => {
  const variants: ProductVariant[] = [
    {
      id: 'v-1',
      productId: 'p-1',
      name: '50ml',
      sizeMl: 50,
      price: 299000,
      status: 'IN_STOCK',
      displayOrder: 2,
    },
    {
      id: 'v-2',
      productId: 'p-1',
      name: '30ml',
      sizeMl: 30,
      price: 189000,
      status: 'IN_STOCK',
      displayOrder: 1,
    },
  ];

  assert.equal(getStartingPrice(variants), 189000);
});

test('getOverallProductStatus: correctly derives status from variant list', () => {
  assert.equal(getOverallProductStatus(), 'OUT_OF_STOCK');
  assert.equal(getOverallProductStatus([]), 'OUT_OF_STOCK');

  const allOutOfStock: ProductVariant[] = [
    { id: '1', productId: 'p1', name: '30ml', price: 100, status: 'OUT_OF_STOCK', displayOrder: 1 },
  ];
  assert.equal(getOverallProductStatus(allOutOfStock), 'OUT_OF_STOCK');

  const withPreOrder: ProductVariant[] = [
    { id: '1', productId: 'p1', name: '30ml', price: 100, status: 'OUT_OF_STOCK', displayOrder: 1 },
    { id: '2', productId: 'p1', name: '50ml', price: 200, status: 'PRE_ORDER', displayOrder: 2 },
  ];
  assert.equal(getOverallProductStatus(withPreOrder), 'PRE_ORDER');

  const withInStock: ProductVariant[] = [
    { id: '1', productId: 'p1', name: '30ml', price: 100, status: 'OUT_OF_STOCK', displayOrder: 1 },
    { id: '2', productId: 'p1', name: '50ml', price: 200, status: 'IN_STOCK', displayOrder: 2 },
  ];
  assert.equal(getOverallProductStatus(withInStock), 'IN_STOCK');
});

test('getProductThemeColor: returns chromatic theme colors matching olfactory notes', () => {
  // Fallback when no notes
  assert.equal(getProductThemeColor({}), '#1F3BD6');

  // Rose / Crimson
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Rose', 'Bergamot'], middle: ['Damask Rose'], base: ['Musk'] },
    }),
    '#9E2A2B'
  );

  // Oud / Violet
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Cardamom'], middle: ['Incense'], base: ['Cambodian Oud'] },
    }),
    '#6E44B8'
  );

  // Tobacco / Spiced
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Cinnamon'], middle: ['Honey'], base: ['Virginia Tobacco'] },
    }),
    '#8C4320'
  );

  // Sandalwood / Amber
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Cardamom'], middle: ['Iris'], base: ['Sandalwood', 'Amber'] },
    }),
    '#C57A24'
  );

  // Vetiver / Moss
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Grapefruit'], middle: ['Pink Pepper'], base: ['Haitian Vetiver', 'Oakmoss'] },
    }),
    '#336B4D'
  );

  // Citrus / Bergamot
  assert.equal(
    getProductThemeColor({
      notes: { top: ['Calabrian Bergamot', 'Neroli'], middle: ['Tea'], base: ['Musk'] },
    }),
    '#D48B28'
  );
});

test('matchesProductSearch: matches queries across name, slug, tagline, description, and pyramid notes', () => {
  const mockProduct = {
    name: 'Sello Cendana',
    slug: 'sello-cendana',
    tagline: 'Kemewahan Cendana Nusantara',
    description: 'Aroma kayu cendana autentik berpadu dengan rempah eksotis.',
    notes: {
      top: ['Cardamom', 'Bergamot'],
      middle: ['Iris', 'Violet'],
      base: ['Sandalwood', 'Amber'],
    },
  };

  // Name match (case-insensitive & trimmed)
  assert.equal(matchesProductSearch(mockProduct, '  sello  '), true);
  // Slug match
  assert.equal(matchesProductSearch(mockProduct, 'cendana'), true);
  // Tagline match
  assert.equal(matchesProductSearch(mockProduct, 'nusantara'), true);
  // Description match
  assert.equal(matchesProductSearch(mockProduct, 'rempah eksotis'), true);
  // Pyramid notes matches across layers
  assert.equal(matchesProductSearch(mockProduct, 'cardamom'), true);
  assert.equal(matchesProductSearch(mockProduct, 'violet'), true);
  assert.equal(matchesProductSearch(mockProduct, 'sandalwood'), true);
  // Empty or whitespace-only query returns true
  assert.equal(matchesProductSearch(mockProduct, ''), true);
  assert.equal(matchesProductSearch(mockProduct, '   '), true);
  // Non-matching query returns false
  assert.equal(matchesProductSearch(mockProduct, 'vanilla-oud-nonexistent'), false);
});

test('matchesProductSearch: matches custom note displayName aliases alongside canonical notes', () => {
  const customProduct = {
    name: 'Imperial Wedding Solo',
    slug: 'imperial-wedding-solo',
    description: 'Floral gelap dan kayu sakral.',
    notes: { top: ['Bergamont'], middle: ['Tuberose'], base: ['Animalik'] },
    noteStories: [
      { note: 'Tuberose', layer: 'middle' as const, displayName: 'Dark Tuberose', tagline: '', paragraph: '' },
      { note: 'Animalik', layer: 'base' as const, displayName: 'Woody Animalik', tagline: '', paragraph: '' },
    ],
  };

  assert.equal(matchesProductSearch(customProduct, 'dark tuberose'), true);
  assert.equal(matchesProductSearch(customProduct, 'woody animalik'), true);
  assert.equal(matchesProductSearch(customProduct, 'tuberose'), true);
  assert.equal(matchesProductSearch(customProduct, 'citrus'), false);
});
