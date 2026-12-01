import type {
  HighlightSlotConfig,
  HighlightSlotUpdateInput,
  HighlightSaveResult,
  ProductHighlightStory,
} from '../types/index.ts';
import { HIGHLIGHT_STORIES, SEED_SLOT_LINKS, buildSeedHighlightSlots } from './highlight-defaults.ts';
import { resolveLiveHighlightStories } from './highlight-resolver.ts';
import {
  cloneHighlightSlot,
  mapDbRowToHighlightSlot,
  normalizeHighlightSlotUpdateInput,
  type RawHighlightSlotRow,
} from './highlight-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { isValidUuid } from './supabase/ids.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

export { HIGHLIGHT_STORIES, buildSeedHighlightSlots, resolveLiveHighlightStories };

export function getHighlightStories(): ProductHighlightStory[] {
  return HIGHLIGHT_STORIES;
}

export let memoryHighlightStore: HighlightSlotConfig[] = buildSeedHighlightSlots();

export function resetMemoryHighlightSlots(): void {
  memoryHighlightStore = buildSeedHighlightSlots();
}

async function loadHighlightSlotsWithMeta(): Promise<{ slots: HighlightSlotConfig[]; fromFallback: boolean }> {
  if (!isSupabaseConfigured()) {
    return { slots: memoryHighlightStore.map(cloneHighlightSlot), fromFallback: false };
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase.from('highlight_slots').select('*').order('id', { ascending: true });
    if (!error && data && data.length > 0) {
      const mapped = (data as RawHighlightSlotRow[]).map(mapDbRowToHighlightSlot);
      const defaults = buildSeedHighlightSlots();
      const merged = defaults.map((def) => {
        const found = mapped.find((s) => s.id === def.id);
        return found ? cloneHighlightSlot(found) : { ...cloneHighlightSlot(def), productId: null, journalId: null, isEnabled: false };
      });
      return { slots: merged, fromFallback: false };
    }
    if (error) console.warn('highlight_slots query fallback:', error.message);
  } catch (err) {
    console.warn('highlight_slots connection fallback:', err);
  }
  return { slots: memoryHighlightStore.map(cloneHighlightSlot), fromFallback: true };
}

export async function getHighlightSlotConfigs(): Promise<HighlightSlotConfig[]> {
  const { slots } = await loadHighlightSlotsWithMeta();
  return slots;
}

export async function fetchLiveHighlightStories(): Promise<ProductHighlightStory[]> {
  const { fetchLiveProducts } = await import('./catalog.ts');
  const { fetchLiveArticles } = await import('./journal.ts');
  const [{ slots, fromFallback }, products, articles] = await Promise.all([
    loadHighlightSlotsWithMeta(),
    fetchLiveProducts(),
    fetchLiveArticles(),
  ]);

  if (!fromFallback) {
    return resolveLiveHighlightStories({ slots, products, articles });
  }

  const productBySlug = new Map(products.map((p) => [p.slug, p]));
  const articleBySlug = new Map(articles.map((a) => [a.slug, a]));
  const slugRemapped = slots.map((slot) => {
    const link = SEED_SLOT_LINKS[slot.id];
    const liveProd = productBySlug.get(link.productSlug);
    const liveArt = articleBySlug.get(link.journalSlug);
    return { ...slot, productId: liveProd?.id ?? slot.productId, journalId: liveArt?.id ?? slot.journalId };
  });
  return resolveLiveHighlightStories({ slots: slugRemapped, products, articles });
}

export async function saveHighlightSlotInDatabase(input: HighlightSlotUpdateInput): Promise<HighlightSaveResult> {
  const normalized = normalizeHighlightSlotUpdateInput(input);
  if (!normalized.valid) return { success: false, error: normalized.error };
  const next = normalized.data;

  if (isSupabaseConfigured()) {
    if ((next.productId && !isValidUuid(next.productId)) || (next.journalId && !isValidUuid(next.journalId))) {
      return { success: false, error: 'Selected fragrance and journal essay must use valid database UUIDs.' };
    }
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('highlight_slots')
        .upsert(
          {
            id: next.id,
            product_id: next.productId,
            journal_id: next.journalId,
            is_enabled: next.isEnabled,
            chapter_badge_en: next.locales.en.chapterBadge,
            chapter_badge_id: next.locales.id.chapterBadge,
            tagline_en: next.locales.en.tagline,
            tagline_id: next.locales.id.tagline,
            story_prose_en: next.locales.en.storyProse,
            story_prose_id: next.locales.id.storyProse,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        const msg = error?.code === '42P01'
          ? 'Highlight slots table is missing. Run 20261201000001_create_highlight_slots.sql in Supabase first.'
          : error?.message || 'Failed to save highlight slot.';
        return { success: false, error: msg };
      }
      const mapped = mapDbRowToHighlightSlot(data as RawHighlightSlotRow);
      memoryHighlightStore = memoryHighlightStore.map((s) => (s.id === mapped.id ? cloneHighlightSlot(mapped) : s));
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return { success: false, error: err instanceof Error ? err.message : 'Database connection failed.' };
    }
  }

  const stamped: HighlightSlotConfig = { ...cloneHighlightSlot(next), updatedAt: new Date().toISOString() };
  memoryHighlightStore = memoryHighlightStore.map((s) => (s.id === stamped.id ? cloneHighlightSlot(stamped) : s));
  return { success: true, data: stamped };
}
