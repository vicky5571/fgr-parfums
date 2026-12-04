import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatArticleDate,
  formatArticleReadingTime,
  getAllArticles,
  getArticleBySlug,
  parseArticleContent,
  formatArticleContentToRaw,
  mapSupabaseRowToJournalArticle,
  saveArticleToDatabase,
  mutateArticlePublishedStatus,
  deleteArticleFromDatabase,
  selectGuideArticles,
} from '../src/lib/journal.ts';

test('getAllArticles: returns all articles sorted by date descending', () => {
  const articles = getAllArticles();
  assert.ok(articles.length >= 3);
  const dates = articles.map((a) => new Date(a.publishedAt).getTime());
  for (let i = 0; i < dates.length - 1; i++) {
    assert.ok(dates[i] >= dates[i + 1]);
  }
});

test('getArticleBySlug: returns matching article or undefined if not found', () => {
  const found = getArticleBySlug('kemewahan-cendana-nusantara');
  assert.ok(found);
  assert.equal(found?.title, 'Menyusuri Jejak Emas Cendana Nusantara');
  assert.equal(found?.category, 'PROVENANCE');

  const notFound = getArticleBySlug('non-existent-article');
  assert.equal(notFound, undefined);
});

test('parseArticleContent: separates multiline string by double newlines into trimmed paragraphs', () => {
  const raw = `
    Paragraf pertama esai wewangian.
    Baris kedua dari paragraf pertama.

    Paragraf kedua tentang aroma cendana.


    Paragraf ketiga penutup narasi.
  `;

  const parsed = parseArticleContent(raw);
  assert.equal(parsed.length, 3);
  assert.match(parsed[0], /^Paragraf pertama esai wewangian/);
  assert.match(parsed[1], /^Paragraf kedua tentang aroma cendana/);
  assert.equal(parsed[2], 'Paragraf ketiga penutup narasi.');
});

test('formatArticleContentToRaw: joins array of paragraphs into double newline text', () => {
  const paragraphs = ['Paragraf satu.', 'Paragraf dua.', 'Paragraf tiga.'];
  const raw = formatArticleContentToRaw(paragraphs);
  assert.equal(raw, 'Paragraf satu.\n\nParagraf dua.\n\nParagraf tiga.');
});

test('mapSupabaseRowToJournalArticle: maps raw database row to SSOT JournalArticle', () => {
  const mockRow = {
    id: 'b1234567-89ab-cdef-0123-456789abcdef',
    slug: 'jejak-atsiri-flores',
    title: 'Jejak Minyak Atsiri Flores',
    subtitle: 'Eksplorasi tanaman aromatik timur nusantara',
    excerpt: 'Catatan perjalanan kurator aroma di daratan Flores.',
    content: 'Paragraf pembuka.\n\nParagraf isi tentang cengkeh dan pala.',
    cover_image: '/images/journal/flores.jpg',
    category: 'PROVENANCE',
    author: 'Kurator Ekspedisi',
    reading_time: '6 min baca',
    published_at: '2026-04-01',
    is_published: true,
    related_product_slugs: ['sello-cendana'],
    created_at: '2026-04-01T10:00:00Z',
    updated_at: '2026-04-01T10:00:00Z',
  };

  const article = mapSupabaseRowToJournalArticle(mockRow);
  assert.equal(article.id, 'b1234567-89ab-cdef-0123-456789abcdef');
  assert.equal(article.slug, 'jejak-atsiri-flores');
  assert.equal(article.title, 'Jejak Minyak Atsiri Flores');
  assert.equal(article.subtitle, 'Eksplorasi tanaman aromatik timur nusantara');
  assert.equal(article.content.length, 2);
  assert.equal(article.content[0], 'Paragraf pembuka.');
  assert.equal(article.content[1], 'Paragraf isi tentang cengkeh dan pala.');
  assert.equal(article.category, 'PROVENANCE');
  assert.equal(article.isPublished, true);
  assert.deepEqual(article.relatedProductSlugs, ['sello-cendana']);
});

test('saveArticleToDatabase, mutateArticlePublishedStatus, & deleteArticleFromDatabase: memory fallback CRUD', async () => {
  const newArticle = {
    title: 'Uji Coba Artikel Baru',
    excerpt: 'Ringkasan singkat uji coba.',
    content: ['Paragraf satu testing.', 'Paragraf dua testing.'],
    category: 'CRAFT' as const,
  };

  // 1. Create
  const saveResult = await saveArticleToDatabase(newArticle);
  assert.equal(saveResult.success, true);
  assert.ok(saveResult.data?.id);
  const createdId = saveResult.data!.id;
  const createdSlug = saveResult.data!.slug;

  const foundArticle = getArticleBySlug(createdSlug, { includeDrafts: true });
  assert.ok(foundArticle);
  assert.equal(foundArticle?.title, 'Uji Coba Artikel Baru');
  assert.equal(foundArticle?.isPublished, true);

  // 2. Toggle published to false (draft)
  await mutateArticlePublishedStatus(createdId, false);
  const asDraft = getArticleBySlug(createdSlug, { includeDrafts: false });
  assert.equal(asDraft, undefined); // Hidden from public
  const inDraftAdmin = getArticleBySlug(createdSlug, { includeDrafts: true });
  assert.equal(inDraftAdmin?.isPublished, false);

  // 3. Delete
  const deleteResult = await deleteArticleFromDatabase(createdId);
  assert.equal(deleteResult.success, true);
  const afterDelete = getArticleBySlug(createdSlug, { includeDrafts: true });
  assert.equal(afterDelete, undefined);
});

test('selectGuideArticles: prioritizes OLFACTIVE_GUIDE and RITUAL, excludes drafts, backfills to limit', () => {
  const mixed = getAllArticles({ includeDrafts: true });
  const selected = selectGuideArticles(mixed, 3);
  assert.equal(selected.length, 3);
  assert.equal(selected[0].slug, 'memilih-edp-vs-extrait');
  assert.equal(selected[1].slug, 'arsitektur-piramida-wewangian');
  assert.equal(selected[2].slug, 'seni-ritual-aplikasi-parfum');

  const withoutGuides = mixed.map((a) =>
    a.category === 'PROVENANCE' ? a : { ...a, isPublished: false }
  );
  const fallbackOnly = selectGuideArticles(withoutGuides, 3);
  assert.equal(fallbackOnly.length, 1);
  assert.equal(fallbackOnly[0].category, 'PROVENANCE');

  assert.deepEqual(selectGuideArticles([], 3), []);
  assert.deepEqual(selectGuideArticles(mixed, 0), []);
});

test('formatArticleDate & formatArticleReadingTime: formats dates and reading duration across en and id', () => {
  assert.equal(formatArticleDate('2026-03-14'), '14 March 2026');
  assert.equal(formatArticleDate('2026-03-14', 'id'), '14 Maret 2026');
  assert.equal(formatArticleReadingTime('4 min baca', 'en'), '4 min read');
  assert.equal(formatArticleReadingTime('4 min read', 'id'), '4 min baca');
});

test('deleteArticleFromDatabase: returns failure when target article ID does not exist', async () => {
  const result = await deleteArticleFromDatabase('art-nonexistent-id');
  assert.equal(result.success, false);
  assert.ok(result.error && result.error.length > 0);
});

test('journal deletion contract: enforces backoffice auth, admin client, FK unlinking, row verification, and inline confirm UI', () => {
  const actionsSrc = fs.readFileSync(path.join(process.cwd(), 'src/actions/journal.ts'), 'utf8');
  assert.match(actionsSrc, /resolveBackofficeActor/);

  const mutationsSrc = fs.readFileSync(path.join(process.cwd(), 'src/lib/journal-mutations.ts'), 'utf8');
  assert.match(mutationsSrc, /createAdminClient/);
  assert.match(mutationsSrc, /highlight_slots/);
  assert.match(mutationsSrc, /olfactory_guide_settings/);
  assert.match(mutationsSrc, /editorial_teasers_settings/);
  assert.match(mutationsSrc, /\.delete\(\)\s*\.eq\('id',\s*id\)\s*\.select\('id'\)/);

  const tableSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/journal/JournalTable.tsx'),
    'utf8'
  );
  const rowSrc = fs.readFileSync(
    path.join(process.cwd(), 'src/components/admin/journal/JournalTableRow.tsx'),
    'utf8'
  );
  assert.doesNotMatch(tableSrc, /\bconfirm\(/);
  assert.doesNotMatch(rowSrc, /\bconfirm\(/);
  assert.match(tableSrc, /role="alert"/);
  assert.match(tableSrc, /router\.refresh\(\)/);
});
