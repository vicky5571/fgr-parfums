import { cacheTag } from 'next/cache';
import { getHeroActs } from './hero-data.ts';
import { fetchLiveHighlightStories } from './highlight-data.ts';
import { loadOlfactoryGuideWithMeta } from './guide-data.ts';
import { loadEditorialTeasersWithMeta } from './teasers-data.ts';
import { loadStoreCheckoutSettingsWithMeta } from './store-settings-data.ts';
import { fetchLiveProducts, fetchLiveProductBySlug } from './catalog.ts';
import { fetchLiveArticles, fetchLiveArticleBySlug } from './journal.ts';
import { getAllNotesWithUsage } from './notes-data.ts';
import { getAllBespokeVessels } from './bespoke-vessels.ts';

/** Cached cookie-less hero acts reader for storefront homepage. */
export async function getCachedHeroActs() {
  'use cache';
  cacheTag('hero-acts');
  return getHeroActs();
}

/** Cached cookie-less curated highlight stories reader for storefront homepage. */
export async function getCachedHighlightStories() {
  'use cache';
  cacheTag('highlights', 'products', 'journal');
  return fetchLiveHighlightStories();
}

/** Cached cookie-less live product catalog reader for storefront routes. */
export async function getCachedLiveProducts() {
  'use cache';
  cacheTag('products');
  return fetchLiveProducts();
}

/** Cached cookie-less product reader keyed cleanly under products cache tag. */
export async function getCachedLiveProductBySlug(slug: string) {
  'use cache';
  cacheTag('products');
  return fetchLiveProductBySlug(slug);
}

/** Cached cookie-less journal feed reader for storefront routes. */
export async function getCachedLiveArticles() {
  'use cache';
  cacheTag('journal');
  return fetchLiveArticles();
}

/** Cached cookie-less Olfactory Guide curation & bilingual intro reader. */
export async function getCachedOlfactoryGuideConfig() {
  'use cache';
  cacheTag('olfactory-guide');
  return loadOlfactoryGuideWithMeta();
}

/** Cached cookie-less Editorial Teasers curation & bilingual copy reader. */
export async function getCachedEditorialTeasersConfig() {
  'use cache';
  cacheTag('editorial-teasers');
  return loadEditorialTeasersWithMeta();
}

/** Cached cookie-less Store Checkout & WhatsApp settings reader. */
export async function getCachedStoreCheckoutSettings() {
  'use cache';
  cacheTag('store-settings');
  return loadStoreCheckoutSettingsWithMeta();
}

/** Cached cookie-less single journal article reader. */
export async function getCachedLiveArticleBySlug(slug: string) {
  'use cache';
  cacheTag('journal');
  return fetchLiveArticleBySlug(slug);
}

/** Cached cookie-less master fragrance notes reader for bespoke formulation. */
export async function getCachedPublicNotesWithUsage() {
  'use cache';
  cacheTag('notes');
  return getAllNotesWithUsage();
}

/** Cached cookie-less bespoke vessel configurations reader. */
export async function getCachedBespokeVessels() {
  'use cache';
  cacheTag('bespoke-vessels');
  return getAllBespokeVessels();
}
