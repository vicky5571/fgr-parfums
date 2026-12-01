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

test('AdminQuickEditButton is shared cleanly by AdminNavButton and AdminProductEditButton', () => {
  const hook = readRepoFile('src/lib/use-backoffice-auth.ts');
  const navBtn = readRepoFile('src/components/common/AdminNavButton.tsx');
  const quickBtn = readRepoFile('src/components/common/AdminQuickEditButton.tsx');
  const editBtn = readRepoFile('src/components/product/AdminProductEditButton.tsx');
  const detailHeader = readRepoFile('src/components/product/ProductDetailHeader.tsx');
  const productPage = readRepoFile('src/app/(storefront)/products/[slug]/page.tsx');

  assert.match(hook, /export function useIsBackofficeUser\(\): boolean/);
  assert.match(hook, /onAuthStateChange[\s\S]*fgr-auth-changed/);
  assert.match(navBtn, /useIsBackofficeUser\(/);
  assert.doesNotMatch(navBtn, /fgr-auth-changed/);

  assert.match(quickBtn, /useIsBackofficeUser\(/);
  assert.match(quickBtn, /variant\s*=\s*'detail'/);
  assert.match(quickBtn, /section:\s*\{/);
  assert.match(quickBtn, /card:\s*\{[\s\S]*relative z-20/);
  assert.match(quickBtn, /target="_blank"[\s\S]*rel="noopener noreferrer"/);
  assert.match(quickBtn, /touch-target/);
  assert.doesNotMatch(quickBtn, /[\u{1F300}-\u{1FAFF}]/u);

  assert.match(editBtn, /<AdminQuickEditButton/);
  assert.match(editBtn, /href=\{`\/admin\/products\/\$\{productId\}\/edit`\}/);
  assert.doesNotMatch(editBtn, /useIsBackofficeUser/);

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
  const quickBtn = readRepoFile('src/components/common/AdminQuickEditButton.tsx');
  const card = readRepoFile('src/components/catalog/ProductCard.tsx');

  assert.match(hook, /useSyncExternalStore/);
  assert.match(quickBtn, /card:\s*\{[\s\S]*relative z-20/);
  assert.match(card, /return\s*\(\s*<article\b[\s\S]*<\/article>/);
  assert.match(card, /after:absolute after:inset-0 after:z-10/);
  assert.match(card, /<\/Link>\s*<\/h3>\s*<AdminProductEditButton[\s\S]*variant="card"/);
  assert.doesNotMatch(card, /return\s*\(\s*<Link\b/);
});

test('JournalArticleClient and JournalFeedClient mount shared AdminQuickEditButton without nested <a>', () => {
  const articleClient = readRepoFile('src/components/journal/JournalArticleClient.tsx');
  const feedClient = readRepoFile('src/components/journal/JournalFeedClient.tsx');
  const journalPage = readRepoFile('src/app/(storefront)/journal/page.tsx');
  const journalSlugPage = readRepoFile('src/app/(storefront)/journal/[slug]/page.tsx');

  assert.equal(
    getDictionary('en').journalCart.journal.editArticleAria('Ritual Pemakaian'),
    'Edit Ritual Pemakaian in backoffice'
  );
  assert.equal(
    getDictionary('id').journalCart.journal.editArticleAria('Ritual Pemakaian'),
    'Edit Ritual Pemakaian di backoffice'
  );

  assert.match(
    articleClient,
    /flex items-start justify-between gap-4[\s\S]*min-w-0[\s\S]*<AdminQuickEditButton[\s\S]*variant="section"/
  );
  assert.match(articleClient, /href=\{`\/admin\/journal\/\$\{article\.id\}\/edit`\}/);

  assert.match(feedClient, /<article\b[\s\S]*<\/Link>\s*<\/h2>\s*<AdminQuickEditButton[\s\S]*variant="card"/);
  assert.match(feedClient, /<article\b[\s\S]*<\/Link>\s*<\/h3>\s*<AdminQuickEditButton[\s\S]*variant="card"/);
  assert.doesNotMatch(
    feedClient,
    /className="[^"]*\brelative\b[^"]*\b(lg:col-span-5|sm:col-span-8)\b|className="[^"]*\b(lg:col-span-5|sm:col-span-8)\b[^"]*\brelative\b/
  );
  assert.doesNotMatch(feedClient, /<Link\b[\s\S]{0,160}\bgrid\b/);
  assert.doesNotMatch(journalPage, /next\/headers/);
  assert.doesNotMatch(journalSlugPage, /next\/headers/);
});

test('HeroStoryActs mounts tone="hero" AdminQuickEditButton per Act while keeping VideoStoryHero lean and / static', () => {
  const quickBtn = readRepoFile('src/components/common/AdminQuickEditButton.tsx');
  const heroActs = readRepoFile('src/components/home/HeroStoryActs.tsx');
  const videoHero = readRepoFile('src/components/home/VideoStoryHero.tsx');
  const homePage = readRepoFile('src/app/(storefront)/page.tsx');

  assert.match(quickBtn, /hero:\s*\{/);
  assert.match(quickBtn, /tone\s*=\s*'surface'/);
  assert.match(quickBtn, /TONE_CLASSES[\s\S]*border-white\/25 bg-black\/45/);

  for (const actNum of [1, 2, 3]) {
    assert.match(heroActs, new RegExp(`href="/admin/hero\\?act=${actNum}"[\\s\\S]*variant="hero"[\\s\\S]*tone="hero"`));
  }
  assert.match(heroActs, /<div className="grid grid-cols-1 w-full my-auto">/);
  assert.match(heroActs, /flex w-full items-start justify-between gap-4[\s\S]*min-w-0 max-w-2xl/);

  assert.match(videoHero, /<HeroStoryActs/);
  assert.match(videoHero, /opacity\s*>\s*0\.5\s*\?\s*'auto'\s*:\s*'none'/);
  assert.ok(videoHero.split('\n').length < 250);
  assert.doesNotMatch(homePage, /next\/headers|searchParams/);
});

test('HighlightSlideStage mounts AdminQuickEditButton for live slots and ProductHighlightShowcase hides cleanly when empty', () => {
  const stage = readRepoFile('src/components/home/HighlightSlideStage.tsx');
  const showcase = readRepoFile('src/components/home/ProductHighlightShowcase.tsx');
  const homePage = readRepoFile('src/app/(storefront)/page.tsx');

  assert.match(stage, /hideQuickEdit\s*=\s*false/);
  assert.match(stage, /!hideQuickEdit && story\.slotId/);
  assert.match(stage, /href=\{`\/admin\/highlights\?slot=\$\{story\.slotId\}`\}/);
  assert.match(stage, /variant="detail"[\s\S]*tone="hero"/);
  assert.match(stage, /flex items-start justify-between gap-4[\s\S]*min-w-0/);
  assert.match(stage, /story\.heroImage\s*\?/);

  assert.match(showcase, /propStories !== undefined \? propStories : HIGHLIGHT_STORIES/);
  assert.match(showcase, /if \(stories\.length === 0 \|\| !activeStory\)\s*\{\s*return null;/);

  assert.match(homePage, /getCachedHighlightStories\(/);
  assert.match(homePage, /<HomeHighlightsSection \/>/);
  assert.doesNotMatch(homePage, /next\/headers|searchParams/);
});
