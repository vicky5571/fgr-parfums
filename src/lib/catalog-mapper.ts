import type {
  Product,
  Gender,
  ProductVariant,
  ProductImage,
  FragrancePyramid,
  NoteLayer,
  NoteStory,
} from '../types/index.ts';

export const PRODUCT_SELECT_FIELDS = `
  *,
  variants:product_variants(*),
  images:product_images(*),
  product_notes(
    note_type,
    display_name,
    story_tagline,
    story_paragraph,
    fragrance_notes(id, name)
  )
`;

/**
 * Type interface for Supabase raw catalog response.
 */
export interface SupabaseProductRow {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string;
  gender?: 'UNISEX' | 'MEN' | 'WOMEN';
  category?: 'UNISEX' | 'MEN' | 'WOMEN';
  longevity: string | null;
  sillage: string | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  variants?: Array<{
    id: string;
    product_id: string;
    name: string;
    size_ml: number | null;
    price: number;
    status: 'IN_STOCK' | 'OUT_OF_STOCK' | 'PRE_ORDER';
    sku: string | null;
    display_order: number;
  }>;
  images?: Array<{
    id: string;
    product_id: string;
    image_url: string;
    alt_text: string | null;
    display_order: number;
    is_primary: boolean;
  }>;
  product_notes?: Array<{
    note_type: 'TOP' | 'MIDDLE' | 'BASE';
    display_name?: string | null;
    fragrance_notes: {
      id: string;
      name: string;
    } | null;
    story_tagline: string | null;
    story_paragraph: string | null;
  }>;
}

/**
 * Maps Supabase relational query output to SSOT Product domain model.
 */
export function mapSupabaseRowToProduct(row: SupabaseProductRow): Product {
  const notes: FragrancePyramid = { top: [], middle: [], base: [] };
  const storyMap = new Map<string, NoteStory>();

  if (row.product_notes) {
    for (const item of row.product_notes) {
      if (item.fragrance_notes?.name) {
        const note = item.fragrance_notes.name;
        const layer: NoteLayer =
          item.note_type === 'TOP' ? 'top' :
          item.note_type === 'MIDDLE' ? 'middle' : 'base';
        notes[layer].push(note);
        const displayName = item.display_name?.trim();
        storyMap.set(`${note.toLowerCase()}|${layer}`, {
          note,
          layer,
          ...(displayName ? { displayName } : {}),
          tagline: item.story_tagline ?? '',
          paragraph: item.story_paragraph ?? '',
        });
      }
    }
  }

  const noteStories: NoteStory[] = [];
  for (const layer of ['top', 'middle', 'base'] as const) {
    for (const note of notes[layer]) {
      const story = storyMap.get(`${note.toLowerCase()}|${layer}`);
      if (story) noteStories.push(story);
    }
  }

  const variants: ProductVariant[] = (row.variants || [])
    .map((v) => ({
      id: v.id,
      productId: v.product_id,
      name: v.name,
      sizeMl: v.size_ml ?? undefined,
      price: v.price,
      status: v.status,
      sku: v.sku ?? undefined,
      displayOrder: v.display_order,
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const images: ProductImage[] = (row.images || [])
    .map((img) => ({
      id: img.id,
      productId: img.product_id,
      imageUrl: img.image_url,
      altText: img.alt_text ?? undefined,
      displayOrder: img.display_order,
      isPrimary: img.is_primary,
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const gender = (row.gender || row.category || 'UNISEX') as Gender;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline ?? undefined,
    description: row.description,
    gender,
    category: gender,
    longevity: row.longevity ?? undefined,
    sillage: row.sillage ?? undefined,
    isFeatured: row.is_featured,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    variants,
    images,
    notes,
    noteStories,
  };
}
