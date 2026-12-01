import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { getDictionary } from '../src/lib/i18n/index.ts';
import { useIsBackofficeUser } from '../src/lib/use-backoffice-auth.ts';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('useIsBackofficeUser is shared cleanly by AdminNavButton and AdminProductEditButton', () => {
  const hook = readRepoFile('src/lib/use-backoffice-auth.ts');
  const navBtn = readRepoFile('src/components/common/AdminNavButton.tsx');
  const editBtn = readRepoFile('src/components/product/AdminProductEditButton.tsx');
  const detailHeader = readRepoFile('src/components/product/ProductDetailHeader.tsx');
  const productPage = readRepoFile('src/app/(storefront)/products/[slug]/page.tsx');

  assert.match(hook, /export function useIsBackofficeUser\(\): boolean/);
  assert.match(hook, /onAuthStateChange[\s\S]*fgr-auth-changed/);
  assert.match(navBtn, /useIsBackofficeUser\(/);
  assert.doesNotMatch(navBtn, /fgr-auth-changed/);
  assert.match(editBtn, /useIsBackofficeUser\(/);
  assert.match(editBtn, /href=\{`\/admin\/products\/\$\{productId\}\/edit`\}/);
  assert.match(editBtn, /target="_blank"[\s\S]*rel="noopener noreferrer"/);
  assert.match(editBtn, /touch-target/);
  assert.doesNotMatch(editBtn, /[\u{1F300}-\u{1FAFF}]/u);
  assert.match(detailHeader, /flex items-start justify-between gap-4[\s\S]*min-w-0[\s\S]*<AdminProductEditButton/);
  assert.doesNotMatch(productPage, /next\/headers/);

  assert.equal(getDictionary('en').catalog.card.editProductAria('Sello Cendana'), 'Edit Sello Cendana in backoffice');
  assert.equal(getDictionary('id').catalog.card.editProductAria('Sello Cendana'), 'Edit Sello Cendana di backoffice');
});

function AuthProbe() {
  const isAdmin = useIsBackofficeUser();
  return React.createElement('span', { 'data-admin': String(isAdmin) });
}

test('ProductCard mounts compact AdminProductEditButton beside title via shared singleton auth store without nested <a>', () => {
  const ssrHtml = renderToString(React.createElement(AuthProbe));
  assert.match(ssrHtml, /data-admin="false"/);

  const hook = readRepoFile('src/lib/use-backoffice-auth.ts');
  const editBtn = readRepoFile('src/components/product/AdminProductEditButton.tsx');
  const card = readRepoFile('src/components/catalog/ProductCard.tsx');

  assert.match(hook, /useSyncExternalStore/);
  assert.match(editBtn, /variant\s*=\s*'detail'/);
  assert.match(editBtn, /relative z-20/);
  assert.match(card, /return\s*\(\s*<article\b[\s\S]*<\/article>/);
  assert.match(card, /after:absolute after:inset-0 after:z-10/);
  assert.match(card, /<\/Link>\s*<\/h3>\s*<AdminProductEditButton[\s\S]*variant="card"/);
  assert.doesNotMatch(card, /return\s*\(\s*<Link\b/);
});
