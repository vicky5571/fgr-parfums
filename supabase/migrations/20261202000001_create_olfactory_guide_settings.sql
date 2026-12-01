-- ==============================================================================
-- Migration: 20261202000001_create_olfactory_guide_settings.sql
-- Description: Singleton Homepage Olfactory Guide configuration table (id = 1)
--              storing bilingual intro copy, CTA route, and 3 nullable FKs to
--              journal_articles with ON DELETE SET NULL and admin/superadmin RLS.
-- Aligned with: ADR-0056 & Supabase Postgres Best Practices
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.olfactory_guide_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  heading_en TEXT NOT NULL DEFAULT '',
  heading_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  cta_label_en TEXT NOT NULL DEFAULT '',
  cta_label_id TEXT NOT NULL DEFAULT '',
  cta_href TEXT NOT NULL DEFAULT '/journal',
  slot_1_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_2_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_3_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_1 ON public.olfactory_guide_settings(slot_1_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_2 ON public.olfactory_guide_settings(slot_2_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_3 ON public.olfactory_guide_settings(slot_3_article_id);

DROP TRIGGER IF EXISTS trg_olfactory_guide_settings_updated_at ON public.olfactory_guide_settings;
CREATE TRIGGER trg_olfactory_guide_settings_updated_at
  BEFORE UPDATE ON public.olfactory_guide_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.olfactory_guide_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public olfactory guide settings readable by everyone" ON public.olfactory_guide_settings;
CREATE POLICY "Public olfactory guide settings readable by everyone"
  ON public.olfactory_guide_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice inserts olfactory guide settings"
  ON public.olfactory_guide_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice updates olfactory guide settings"
  ON public.olfactory_guide_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.olfactory_guide_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.olfactory_guide_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.olfactory_guide_settings TO authenticated;
GRANT ALL ON TABLE public.olfactory_guide_settings TO service_role;

INSERT INTO public.olfactory_guide_settings (
  id,
  eyebrow_en,
  eyebrow_id,
  heading_en,
  heading_id,
  body_en,
  body_id,
  cta_label_en,
  cta_label_id,
  cta_href,
  slot_1_article_id,
  slot_2_article_id,
  slot_3_article_id
)
SELECT
  1,
  'Olfactory Guide',
  'Panduan Olfaktori',
  'New to fine perfumery?',
  'Baru mengenal dunia parfum?',
  'Explore the difference between Eau de Parfum & Extrait, the fragrance pyramid structure, and the art of choosing a signature scent that melts seamlessly into your skin.',
  'Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.',
  'Open Fragrance Guide',
  'Buka Panduan Parfum',
  '/journal',
  (SELECT id FROM public.journal_articles WHERE slug = 'memilih-edp-vs-extrait' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'arsitektur-piramida-wewangian' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'seni-ritual-aplikasi-parfum' LIMIT 1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
