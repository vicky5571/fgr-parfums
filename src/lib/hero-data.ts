import type { HeroActConfig, HeroActUpdateInput, HeroSaveResult } from '../types/index.ts';
import { buildDefaultHeroActs, cloneHeroAct } from './hero-utils.ts';
import { mapDbRowToHeroAct, normalizeHeroActUpdateInput, type RawHeroActRow } from './hero-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

export let memoryHeroStore: HeroActConfig[] = buildDefaultHeroActs();

export function resetMemoryHeroActs(): void {
  memoryHeroStore = buildDefaultHeroActs();
}

function mergeOrderedHeroActs(rows: HeroActConfig[]): HeroActConfig[] {
  const defaults = buildDefaultHeroActs();
  return defaults.map((def) => {
    const found = rows.find((item) => item.id === def.id);
    return found ? cloneHeroAct(found) : cloneHeroAct(def);
  });
}

export async function getHeroActs(): Promise<HeroActConfig[]> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = createPublicSupabaseClient();
      const { data, error } = await supabase
        .from('hero_acts')
        .select('*')
        .order('id', { ascending: true });
      if (!error && data && data.length > 0) {
        const mapped = (data as RawHeroActRow[]).map(mapDbRowToHeroAct);
        return mergeOrderedHeroActs(mapped);
      }
    } catch {
      // Fall back safely to default / in-memory store
    }
  }
  return memoryHeroStore.map(cloneHeroAct).sort((a, b) => a.id - b.id);
}

export async function saveHeroActInDatabase(input: HeroActUpdateInput): Promise<HeroSaveResult> {
  const normalized = normalizeHeroActUpdateInput(input);
  if (!normalized.valid) {
    return { success: false, error: normalized.error };
  }

  const nextAct = normalized.data;
  if (isSupabaseConfigured()) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('hero_acts')
        .upsert(
          {
            id: nextAct.id,
            eyebrow_en: nextAct.locales.en.eyebrow,
            eyebrow_id: nextAct.locales.id.eyebrow,
            title_en: nextAct.locales.en.title,
            title_id: nextAct.locales.id.title,
            spec_en: nextAct.locales.en.spec,
            spec_id: nextAct.locales.id.spec,
            body_en: nextAct.locales.en.body,
            body_id: nextAct.locales.id.body,
            primary_cta_label_en: nextAct.locales.en.primaryCtaLabel,
            primary_cta_label_id: nextAct.locales.id.primaryCtaLabel,
            primary_cta_href: nextAct.primaryCtaHref,
            secondary_cta_label_en: nextAct.locales.en.secondaryCtaLabel,
            secondary_cta_label_id: nextAct.locales.id.secondaryCtaLabel,
            secondary_cta_href: nextAct.secondaryCtaHref,
            pyramid_rows_en: nextAct.locales.en.pyramidNotes,
            pyramid_rows_id: nextAct.locales.id.pyramidNotes,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || 'Failed to save hero section copy.' };
      }

      const mapped = mapDbRowToHeroAct(data as RawHeroActRow);
      memoryHeroStore = memoryHeroStore.map((item) => (item.id === mapped.id ? cloneHeroAct(mapped) : item));
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Database connection failed.',
      };
    }
  }

  const stamped: HeroActConfig = { ...cloneHeroAct(nextAct), updatedAt: new Date().toISOString() };
  memoryHeroStore = memoryHeroStore.map((item) => (item.id === stamped.id ? cloneHeroAct(stamped) : item));
  return { success: true, data: stamped };
}
