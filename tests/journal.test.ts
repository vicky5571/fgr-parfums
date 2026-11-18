import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllArticles, getArticleBySlug } from '../src/lib/journal.ts';

test('getAllArticles: returns all articles sorted by date descending', () => {
  const articles = getAllArticles();
  assert.equal(articles.length, 3);
  assert.equal(articles[0].slug, 'seni-ritual-aplikasi-parfum'); // 2026-03-05
  assert.equal(articles[1].slug, 'arsitektur-piramida-wewangian'); // 2026-02-28
  assert.equal(articles[2].slug, 'kemewahan-cendana-nusantara'); // 2026-02-10
});

test('getArticleBySlug: returns matching article or undefined if not found', () => {
  const found = getArticleBySlug('kemewahan-cendana-nusantara');
  assert.ok(found);
  assert.equal(found?.title, 'Menyusuri Jejak Emas Cendana Nusantara');
  assert.equal(found?.category, 'PROVENANCE');

  const notFound = getArticleBySlug('non-existent-article');
  assert.equal(notFound, undefined);
});
