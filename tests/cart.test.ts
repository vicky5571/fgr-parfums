import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import {
  addItemToCart,
  removeItemFromCart,
  updateCartItemQuantity,
  calculateCartSubtotal,
  calculateCartTotalCount,
  useCart,
} from '../src/lib/cart-store.ts';
import type { CartItem } from '../src/types/index.ts';

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(process.cwd(), relPath), 'utf8');
}

test('addItemToCart: adds new item with default quantity 1', () => {
  const initial: CartItem[] = [];
  const newItem = {
    productId: 'p-1',
    productSlug: 'santal-royal',
    productName: 'Santal Royal',
    variantId: 'v-1',
    variantName: '50ml',
    unitPrice: 289000,
  };

  const result = addItemToCart(initial, newItem);
  assert.equal(result.length, 1);
  assert.equal(result[0].quantity, 1);
  assert.equal(result[0].variantId, 'v-1');
});

test('addItemToCart: adds item with specified quantity', () => {
  const initial: CartItem[] = [];
  const newItem = {
    productId: 'p-1',
    productSlug: 'santal-royal',
    productName: 'Santal Royal',
    variantId: 'v-1',
    variantName: '50ml',
    unitPrice: 289000,
    quantity: 3,
  };

  const result = addItemToCart(initial, newItem);
  assert.equal(result.length, 1);
  assert.equal(result[0].quantity, 3);
});

test('addItemToCart: increments quantity when adding duplicate variant', () => {
  const initial: CartItem[] = [
    {
      productId: 'p-1',
      productSlug: 'santal-royal',
      productName: 'Santal Royal',
      variantId: 'v-1',
      variantName: '50ml',
      unitPrice: 289000,
      quantity: 2,
    },
  ];

  const result = addItemToCart(initial, {
    productId: 'p-1',
    productSlug: 'santal-royal',
    productName: 'Santal Royal',
    variantId: 'v-1',
    variantName: '50ml',
    unitPrice: 289000,
    quantity: 3,
  });

  assert.equal(result.length, 1);
  assert.equal(result[0].quantity, 5);
});

test('removeItemFromCart: removes item matching variantId', () => {
  const initial: CartItem[] = [
    {
      productId: 'p-1',
      productSlug: 'santal-royal',
      productName: 'Santal Royal',
      variantId: 'v-1',
      variantName: '50ml',
      unitPrice: 289000,
      quantity: 2,
    },
    {
      productId: 'p-2',
      productSlug: 'solivagant',
      productName: 'Solivagant',
      variantId: 'v-2',
      variantName: '30ml',
      unitPrice: 199000,
      quantity: 1,
    },
  ];

  const result = removeItemFromCart(initial, 'v-1');
  assert.equal(result.length, 1);
  assert.equal(result[0].variantId, 'v-2');
});

test('updateCartItemQuantity: updates item quantity or removes if <= 0', () => {
  const initial: CartItem[] = [
    {
      productId: 'p-1',
      productSlug: 'santal-royal',
      productName: 'Santal Royal',
      variantId: 'v-1',
      variantName: '50ml',
      unitPrice: 289000,
      quantity: 2,
    },
  ];

  const updated = updateCartItemQuantity(initial, 'v-1', 4);
  assert.equal(updated[0].quantity, 4);

  const removed = updateCartItemQuantity(initial, 'v-1', 0);
  assert.equal(removed.length, 0);

  const negativeRemoved = updateCartItemQuantity(initial, 'v-1', -1);
  assert.equal(negativeRemoved.length, 0);
});

test('calculateCartSubtotal & calculateCartTotalCount: correctly aggregates price and bottle count', () => {
  const items: CartItem[] = [
    {
      productId: 'p-1',
      productSlug: 'santal-royal',
      productName: 'Santal Royal',
      variantId: 'v-1',
      variantName: '50ml',
      unitPrice: 289000,
      quantity: 2,
    },
    {
      productId: 'p-2',
      productSlug: 'solivagant',
      productName: 'Solivagant',
      variantId: 'v-2',
      variantName: '30ml',
      unitPrice: 199000,
      quantity: 1,
    },
  ];

  // 2 * 289.000 + 1 * 199.000 = 578.000 + 199.000 = 777.000
  assert.equal(calculateCartSubtotal(items), 777000);
  assert.equal(calculateCartTotalCount(items), 3);

  assert.equal(calculateCartSubtotal([]), 0);
  assert.equal(calculateCartTotalCount([]), 0);
});

function CartProbe() {
  const { isHydrated, totalCount } = useCart();
  return React.createElement('span', { 'data-hydrated': String(isHydrated) }, String(totalCount));
}

test('useCart preserves SSR snapshot safety without per-mount useState flicker and prefetches /cart links', () => {
  const ssrHtml = renderToString(React.createElement(CartProbe));
  assert.match(ssrHtml, /data-hydrated="false"/);
  assert.match(ssrHtml, />0</);

  const storeSource = readRepoFile('src/lib/cart-store.ts');
  assert.doesNotMatch(storeSource, /useState\s*\(\s*false\s*\)/);
  assert.match(storeSource, /useSyncExternalStore/);

  const headerSource = readRepoFile('src/components/common/Header.tsx');
  const cartLinkMatches = headerSource.match(/href="\/cart"[\s\S]*?prefetch=\{true\}/g) ?? [];
  assert.equal(cartLinkMatches.length, 2, 'Both top bar and drawer /cart links must enable prefetch={true}');
  assert.match(headerSource, /<NavLinkPending\s+variant="ring"\s*\/>/);

  const pendingSource = readRepoFile('src/components/common/NavLinkPending.tsx');
  assert.match(pendingSource, /variant === 'ring'/);
});

test('ADR-0065 WoodenBoxPackagingCard primitive is shared across bespoke, catalog PDP, modal, and cart', () => {
  const cardSource = readRepoFile('src/components/common/WoodenBoxPackagingCard.tsx');
  const lineCount = cardSource.trimEnd().split(/\r?\n/).length;
  assert.ok(lineCount < 80, `WoodenBoxPackagingCard.tsx expected < 80 LOC, got ${lineCount}`);
  assert.match(cardSource, /\/images\/brand\/packaging\.webp/);
  assert.doesNotMatch(cardSource, /[\u{1F300}-\u{1FAFF}]/u);

  const reviewSource = readRepoFile('src/components/bespoke/ReviewStep.tsx');
  assert.match(reviewSource, /<WoodenBoxPackagingCard[\s\S]*?variant="showcase"/);

  const pdpSource = readRepoFile('src/components/product/ProductDetailClient.tsx');
  assert.match(pdpSource, /<WoodenBoxPackagingCard\s+variant="compact"\s*\/>/);

  const cartSummarySource = readRepoFile('src/components/cart/CartSummaryCard.tsx');
  assert.match(cartSummarySource, /<WoodenBoxPackagingCard\s+variant="compact"\s*\/>/);
  assert.match(cartSummarySource, /t\.common\.packaging\.complimentaryLabel/);

  const modalSource = readRepoFile('src/components/product/DirectOrderModal.tsx');
  assert.match(modalSource, /t\.common\.packaging\.title/);
  assert.match(modalSource, /t\.common\.packaging\.includedBadge/);
});
