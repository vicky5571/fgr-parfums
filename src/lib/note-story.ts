import type { NoteStory, NoteLayer, Product } from '../types/index.ts';

const LAYER_LABEL: Record<NoteLayer, string> = {
  top: 'Top',
  middle: 'Heart',
  base: 'Base',
};

const FALLBACK_PARAGRAPH: Record<NoteLayer, string> = {
  top: 'Kesan pertama yang menyapa sebelum aroma mulai berkembang — segar, singkat, dan mudah dikenali di kulit.',
  middle: 'Karakter utama wewangian yang mengambil alih setelah pembukaan, membentuk jantung cerita aroma ini.',
  base: 'Jejak hangat yang tinggal lama di kulit, perlahan mengendap setelah lapisan atas memudar.',
};

/**
 * Returns the curated note story for a product/layer pair, or a generic
 * Indonesian fallback when the story is missing or incomplete.
 */
export function getNoteStory(product: Product, note: string, layer: NoteLayer): NoteStory {
  const target = note.trim().toLowerCase();
  const found = product.noteStories?.find(
    (story) => story.layer === layer && story.note.trim().toLowerCase() === target
  );

  if (found && found.tagline.trim() && found.paragraph.trim()) {
    return found;
  }

  return {
    note,
    layer,
    tagline: `${LAYER_LABEL[layer]} · ${note}`,
    paragraph: FALLBACK_PARAGRAPH[layer],
  };
}
