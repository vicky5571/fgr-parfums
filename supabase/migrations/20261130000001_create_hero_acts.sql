-- ==============================================================================
-- Migration: 20261130000001_create_hero_acts.sql
-- Description: Fixed 3-slot bilingual scrollytelling hero text CMS table
--              with RLS for ('admin', 'superadmin') and seeded defaults.
-- Aligned with: ADR-0047 & Supabase Postgres Best Practices
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.hero_acts (
  id SMALLINT PRIMARY KEY CHECK (id IN (1, 2, 3)),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  title_id TEXT NOT NULL DEFAULT '',
  spec_en TEXT NOT NULL DEFAULT '',
  spec_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  primary_cta_label_en TEXT NOT NULL DEFAULT '',
  primary_cta_label_id TEXT NOT NULL DEFAULT '',
  primary_cta_href TEXT NOT NULL DEFAULT '/catalog',
  secondary_cta_label_en TEXT NOT NULL DEFAULT '',
  secondary_cta_label_id TEXT NOT NULL DEFAULT '',
  secondary_cta_href TEXT NOT NULL DEFAULT '',
  pyramid_rows_en JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_en) = 'array'),
  pyramid_rows_id JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_id) = 'array'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS update_hero_acts_updated_at ON public.hero_acts;
CREATE TRIGGER update_hero_acts_updated_at
  BEFORE UPDATE ON public.hero_acts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.hero_acts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public hero acts readable by everyone" ON public.hero_acts;
CREATE POLICY "Public hero acts readable by everyone"
  ON public.hero_acts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice manages hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice manages hero acts"
  ON public.hero_acts FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice updates hero acts"
  ON public.hero_acts FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.hero_acts FROM anon, authenticated;
GRANT SELECT ON TABLE public.hero_acts TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.hero_acts TO authenticated;
GRANT ALL ON TABLE public.hero_acts TO service_role;

INSERT INTO public.hero_acts (
  id,
  eyebrow_en, eyebrow_id,
  title_en, title_id,
  spec_en, spec_id,
  body_en, body_id,
  primary_cta_label_en, primary_cta_label_id, primary_cta_href,
  secondary_cta_label_en, secondary_cta_label_id, secondary_cta_href,
  pyramid_rows_en, pyramid_rows_id
)
VALUES
  (
    1,
    '', '',
    'Scents that hold memory.', 'Wangi yang menyimpan ingatan.',
    '', '',
    'FRG Parfume crafts fragrances from quiet Indonesian moments worth keeping. Each bottle preserves one enduring memory.',
    'FRG Parfume meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog',
    '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    2,
    'Memory Line 01', 'Memory Line 01',
    'After Sunrise', 'After Sunrise',
    'Eau de Parfum, 50 ml', 'Eau de Parfum, 50 ml',
    'One morning in the blue hour, from crisp air before sunrise to lingering warmth that settles into skin.',
    'Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog',
    '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    3,
    '', '',
    'From chilled citrus to warm musk.', 'Dari citrus dingin sampai musk.',
    '', '',
    '', '',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog',
    'Trace the Scent Journey', 'Lihat Perjalanan Wanginya', '/journal',
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb,
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;
