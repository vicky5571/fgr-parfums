import { DEFAULT_LANGUAGE, type AppLanguage, type NoteLayer, type NoteStory, type Product } from '../types/index.ts';
import { NOTE_STORY_FALLBACK_PARAGRAPH } from './i18n/catalog.ts';

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

function findStoryEntry(
  product: Pick<Product, 'noteStories'>,
  note: string,
  layer: NoteLayer
): NoteStory | undefined {
  const target = note.trim().toLowerCase();
  return product.noteStories?.find(
    (story) => story.layer === layer && story.note.trim().toLowerCase() === target
  );
}

/**
 * Resolves the UI display label for a canonical note on a given product/layer,
 * returning custom `displayName` when non-empty or falling back to canonical `note`.
 */
export function getDisplayedNoteName(
  product: Pick<Product, 'noteStories'>,
  note: string,
  layer: NoteLayer
): string {
  const alias = findStoryEntry(product, note, layer)?.displayName?.trim();
  return alias && alias.length > 0 ? alias : note;
}

/**
 * Returns the curated note story for a product/layer pair, or a localized
 * generic fallback when the story is missing or incomplete.
 */
export function getNoteStory(
  product: Product,
  note: string,
  layer: NoteLayer,
  lang: AppLanguage = DEFAULT_LANGUAGE
): NoteStory {
  const found = findStoryEntry(product, note, layer);
  const customDisplay = found?.displayName?.trim();
  const displayMeta = customDisplay ? { displayName: customDisplay } : {};

  if (found && found.tagline.trim() && found.paragraph.trim()) {
    return { ...found, ...displayMeta };
  }

  return {
    note,
    layer,
    ...displayMeta,
    tagline: `${LAYER_LABEL[layer]} · ${customDisplay || note}`,
    paragraph: NOTE_STORY_FALLBACK_PARAGRAPH[lang][layer],
  };
}
