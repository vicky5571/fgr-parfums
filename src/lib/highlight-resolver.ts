import type {
  HighlightSlotConfig,
  JournalArticle,
  Product,
  ProductHighlightStory,
} from '../types/index.ts';
import { formatRupiah, getProductThemeColor, getStartingPrice } from './formatters.ts';
import { getPrimaryProductImage } from './image-order.ts';
import { DEFAULT_CHAPTER_BADGES, deriveDarkCanvasFromAccent } from './highlight-validation.ts';

export function resolveLiveHighlightStories(params: {
  slots: ReadonlyArray<HighlightSlotConfig>;
  products: ReadonlyArray<Product>;
  articles: ReadonlyArray<JournalArticle>;
}): ProductHighlightStory[] {
  const productMap = new Map(params.products.map((p) => [p.id, p]));
  const articleMap = new Map(params.articles.map((a) => [a.id, a]));

  const visible = [...params.slots]
    .sort((a, b) => a.id - b.id)
    .flatMap((slot) => {
      if (!slot.isEnabled || !slot.productId) return [];
      const product = productMap.get(slot.productId);
      if (!product || !product.isActive) return [];
      return [{ slot, product }];
    });

  const total = visible.length;
  return visible.map(({ slot, product }, idx) => {
    const uniqueNotes = Array.from(
      new Set(
        [...(product.notes?.top ?? []), ...(product.notes?.middle ?? []), ...(product.notes?.base ?? [])]
          .map((n) => n.trim())
          .filter(Boolean)
      )
    );
    const primaryVariant = [...(product.variants || [])].sort(
      (a, b) => (a.sizeMl ?? Number.MAX_SAFE_INTEGER) - (b.sizeMl ?? Number.MAX_SAFE_INTEGER)
    )[0];
    const primaryImg = getPrimaryProductImage(product.images)?.imageUrl || '';
    const ambientAccent = getProductThemeColor(product);
    const linkedArticle = slot.journalId ? articleMap.get(slot.journalId) : undefined;
    const journalSlug = linkedArticle && linkedArticle.isPublished !== false ? linkedArticle.slug : undefined;

    const resolveLocale = (lang: 'en' | 'id') => ({
      chapterBadge: slot.locales[lang].chapterBadge.trim() || DEFAULT_CHAPTER_BADGES[slot.id][lang],
      tagline: slot.locales[lang].tagline.trim() || product.tagline?.trim() || '',
      storyProse: slot.locales[lang].storyProse.trim() || product.description.trim(),
    });
    const locales = { en: resolveLocale('en'), id: resolveLocale('id') };

    const volumeLabel = primaryVariant
      ? primaryVariant.sizeMl
        ? `EAU DE PARFUM · ${primaryVariant.sizeMl} ML`
        : `EAU DE PARFUM · ${primaryVariant.name.toUpperCase()}`
      : 'EAU DE PARFUM · 50 ML';

    return {
      id: `hl-${slot.id}`,
      slotId: slot.id,
      slug: product.slug,
      chapterNumber: `0${idx + 1} / 0${total}`,
      chapterBadge: locales.en.chapterBadge,
      name: product.name,
      tagline: locales.en.tagline,
      storyProse: locales.en.storyProse,
      accords: uniqueNotes.slice(0, 3).join(' · '),
      priceFormatted: formatRupiah(getStartingPrice(product.variants)),
      volumeLabel,
      heroImage: primaryImg,
      thumbnailImage: primaryImg,
      ambientBg: deriveDarkCanvasFromAccent(ambientAccent),
      ambientAccent,
      journalSlug,
      locales,
    };
  });
}
