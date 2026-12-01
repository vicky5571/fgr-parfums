import type {
  OlfactoryGuideConfig,
  OlfactoryGuideLoadResult,
  OlfactoryGuideSaveResult,
  OlfactoryGuideUpdateInput,
} from '../types/index.ts';
import { buildDefaultOlfactoryGuideConfig } from './guide-defaults.ts';
import {
  cloneGuideConfig,
  mapDbRowToOlfactoryGuide,
  normalizeOlfactoryGuideInput,
  type RawOlfactoryGuideRow,
} from './guide-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

export let memoryGuideStore: OlfactoryGuideConfig = buildDefaultOlfactoryGuideConfig();
export let memoryGuideSaved = false;

export function resetMemoryOlfactoryGuide(): void {
  memoryGuideStore = buildDefaultOlfactoryGuideConfig();
  memoryGuideSaved = false;
}

export function isMissingGuideTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = error.message || '';
  return /olfactory_guide_settings/i.test(msg) && /schema cache|does not exist/i.test(msg);
}

export async function loadOlfactoryGuideWithMeta(): Promise<OlfactoryGuideLoadResult> {
  if (!isSupabaseConfigured()) {
    return {
      config: cloneGuideConfig(memoryGuideStore),
      fromFallback: !memoryGuideSaved,
      migrationMissing: false,
    };
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('olfactory_guide_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      return {
        config: mapDbRowToOlfactoryGuide(data as RawOlfactoryGuideRow),
        fromFallback: false,
        migrationMissing: false,
      };
    }

    if (error) {
      console.warn('olfactory_guide_settings query fallback:', error.message);
      return {
        config: buildDefaultOlfactoryGuideConfig(),
        fromFallback: true,
        migrationMissing: isMissingGuideTableError(error),
      };
    }
  } catch (err) {
    console.warn('olfactory_guide_settings connection fallback:', err);
  }

  return {
    config: buildDefaultOlfactoryGuideConfig(),
    fromFallback: true,
    migrationMissing: false,
  };
}

export async function getOlfactoryGuideWithStatus(): Promise<OlfactoryGuideLoadResult> {
  return loadOlfactoryGuideWithMeta();
}

export async function saveOlfactoryGuideInDatabase(
  input: OlfactoryGuideUpdateInput
): Promise<OlfactoryGuideSaveResult> {
  const liveSupabase = isSupabaseConfigured();
  const normalized = normalizeOlfactoryGuideInput(input, { requireUuidSlots: liveSupabase });
  if (!normalized.valid) {
    return { success: false, error: normalized.error };
  }
  const next = normalized.data;

  if (liveSupabase) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('olfactory_guide_settings')
        .upsert(
          {
            id: 1,
            eyebrow_en: next.locales.en.eyebrow,
            eyebrow_id: next.locales.id.eyebrow,
            heading_en: next.locales.en.heading,
            heading_id: next.locales.id.heading,
            body_en: next.locales.en.body,
            body_id: next.locales.id.body,
            cta_label_en: next.locales.en.ctaLabel,
            cta_label_id: next.locales.id.ctaLabel,
            cta_href: next.ctaHref,
            slot_1_article_id: next.slot1ArticleId,
            slot_2_article_id: next.slot2ArticleId,
            slot_3_article_id: next.slot3ArticleId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        const msg = isMissingGuideTableError(error)
          ? 'Table public.olfactory_guide_settings is missing in Supabase. Run supabase/migrations/20261202000001_create_olfactory_guide_settings.sql in your Supabase SQL Editor first.'
          : error?.message || 'Failed to save Olfactory Guide settings.';
        return { success: false, error: msg };
      }

      const mapped = mapDbRowToOlfactoryGuide(data as RawOlfactoryGuideRow);
      memoryGuideStore = cloneGuideConfig(mapped);
      memoryGuideSaved = true;
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Database connection failed.',
      };
    }
  }

  const stamped: OlfactoryGuideConfig = {
    ...cloneGuideConfig(next),
    updatedAt: new Date().toISOString(),
  };
  memoryGuideStore = cloneGuideConfig(stamped);
  memoryGuideSaved = true;
  return { success: true, data: stamped };
}
