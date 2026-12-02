import type {
  EditorialTeasersConfig,
  EditorialTeasersLoadResult,
  EditorialTeasersSaveResult,
  EditorialTeasersUpdateInput,
} from '../types/index.ts';
import { buildDefaultEditorialTeasersConfig } from './teasers-defaults.ts';
import {
  cloneTeasersConfig,
  mapDbRowToEditorialTeasers,
  normalizeEditorialTeasersInput,
  type RawEditorialTeasersRow,
} from './teasers-validation.ts';
import { isSupabaseConfigured } from './supabase/env.ts';
import { createPublicSupabaseClient } from './supabase/public.ts';

export let memoryTeasersStore: EditorialTeasersConfig = buildDefaultEditorialTeasersConfig();
export let memoryTeasersSaved = false;

export function resetMemoryEditorialTeasers(): void {
  memoryTeasersStore = buildDefaultEditorialTeasersConfig();
  memoryTeasersSaved = false;
}

export function isMissingTeasersTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = error.message || '';
  return /editorial_teasers_settings/i.test(msg) && /schema cache|does not exist/i.test(msg);
}

export async function loadEditorialTeasersWithMeta(): Promise<EditorialTeasersLoadResult> {
  if (!isSupabaseConfigured()) {
    return {
      config: cloneTeasersConfig(memoryTeasersStore),
      fromFallback: !memoryTeasersSaved,
      migrationMissing: false,
    };
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from('editorial_teasers_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      return {
        config: mapDbRowToEditorialTeasers(data as RawEditorialTeasersRow),
        fromFallback: false,
        migrationMissing: false,
      };
    }

    if (error) {
      console.warn('editorial_teasers_settings query fallback:', error.message);
      return {
        config: buildDefaultEditorialTeasersConfig(),
        fromFallback: true,
        migrationMissing: isMissingTeasersTableError(error),
      };
    }
  } catch (err) {
    console.warn('editorial_teasers_settings connection fallback:', err);
  }

  return {
    config: buildDefaultEditorialTeasersConfig(),
    fromFallback: true,
    migrationMissing: false,
  };
}

export async function getEditorialTeasersWithStatus(): Promise<EditorialTeasersLoadResult> {
  return loadEditorialTeasersWithMeta();
}

export async function saveEditorialTeasersInDatabase(
  input: EditorialTeasersUpdateInput
): Promise<EditorialTeasersSaveResult> {
  const liveSupabase = isSupabaseConfigured();
  const normalized = normalizeEditorialTeasersInput(input, { requireUuid: liveSupabase });
  if (!normalized.valid) {
    return { success: false, error: normalized.error };
  }
  const next = normalized.data;

  if (liveSupabase) {
    try {
      const { createServerSupabaseClient } = await import('./supabase/server.ts');
      const supabase = await createServerSupabaseClient();
      const { data, error } = await supabase
        .from('editorial_teasers_settings')
        .upsert(
          {
            id: 1,
            featured_article_id: next.featuredArticleId,
            journal_eyebrow_en: next.locales.en.journal.eyebrow,
            journal_eyebrow_id: next.locales.id.journal.eyebrow,
            journal_fallback_title_en: next.locales.en.journal.fallbackTitle,
            journal_fallback_title_id: next.locales.id.journal.fallbackTitle,
            journal_fallback_excerpt_en: next.locales.en.journal.fallbackExcerpt,
            journal_fallback_excerpt_id: next.locales.id.journal.fallbackExcerpt,
            journal_cta_label_en: next.locales.en.journal.ctaLabel,
            journal_cta_label_id: next.locales.id.journal.ctaLabel,
            journal_cta_href: next.journalCtaHref,
            bespoke_eyebrow_en: next.locales.en.bespoke.eyebrow,
            bespoke_eyebrow_id: next.locales.id.bespoke.eyebrow,
            bespoke_title_en: next.locales.en.bespoke.title,
            bespoke_title_id: next.locales.id.bespoke.title,
            bespoke_body_en: next.locales.en.bespoke.body,
            bespoke_body_id: next.locales.id.bespoke.body,
            bespoke_cta_label_en: next.locales.en.bespoke.ctaLabel,
            bespoke_cta_label_id: next.locales.id.bespoke.ctaLabel,
            bespoke_cta_href: next.bespokeCtaHref,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        const msg = isMissingTeasersTableError(error)
          ? 'Table public.editorial_teasers_settings is missing in Supabase. Run supabase/migrations/20261202000002_create_editorial_teasers_settings.sql in your Supabase SQL Editor first.'
          : error?.message || 'Failed to save Editorial Teasers settings.';
        return { success: false, error: msg };
      }

      const mapped = mapDbRowToEditorialTeasers(data as RawEditorialTeasersRow);
      memoryTeasersStore = cloneTeasersConfig(mapped);
      memoryTeasersSaved = true;
      return { success: true, data: mapped };
    } catch (err: unknown) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Database connection failed.',
      };
    }
  }

  const stamped: EditorialTeasersConfig = {
    ...cloneTeasersConfig(next),
    updatedAt: new Date().toISOString(),
  };
  memoryTeasersStore = cloneTeasersConfig(stamped);
  memoryTeasersSaved = true;
  return { success: true, data: stamped };
}
