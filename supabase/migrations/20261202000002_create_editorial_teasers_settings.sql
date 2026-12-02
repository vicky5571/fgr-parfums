-- Isolated singleton settings for Homepage Editorial Teasers (/admin/teasers -> /)
BEGIN;

CREATE TABLE IF NOT EXISTS public.editorial_teasers_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  journal_eyebrow_en TEXT NOT NULL DEFAULT '',
  journal_eyebrow_id TEXT NOT NULL DEFAULT '',
  journal_fallback_title_en TEXT NOT NULL DEFAULT '',
  journal_fallback_title_id TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_en TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_id TEXT NOT NULL DEFAULT '',
  journal_cta_label_en TEXT NOT NULL DEFAULT '',
  journal_cta_label_id TEXT NOT NULL DEFAULT '',
  journal_cta_href TEXT NOT NULL DEFAULT '/journal',
  bespoke_eyebrow_en TEXT NOT NULL DEFAULT '',
  bespoke_eyebrow_id TEXT NOT NULL DEFAULT '',
  bespoke_title_en TEXT NOT NULL DEFAULT '',
  bespoke_title_id TEXT NOT NULL DEFAULT '',
  bespoke_body_en TEXT NOT NULL DEFAULT '',
  bespoke_body_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_en TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_href TEXT NOT NULL DEFAULT '/bespoke',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_editorial_teasers_settings_article_id
  ON public.editorial_teasers_settings(featured_article_id);

DROP TRIGGER IF EXISTS trg_editorial_teasers_settings_updated_at ON public.editorial_teasers_settings;
CREATE TRIGGER trg_editorial_teasers_settings_updated_at
  BEFORE UPDATE ON public.editorial_teasers_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.editorial_teasers_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public editorial teasers settings readable by everyone" ON public.editorial_teasers_settings;
CREATE POLICY "Public editorial teasers settings readable by everyone"
  ON public.editorial_teasers_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice inserts editorial teasers settings"
  ON public.editorial_teasers_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice updates editorial teasers settings"
  ON public.editorial_teasers_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.editorial_teasers_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.editorial_teasers_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.editorial_teasers_settings TO authenticated;
GRANT ALL ON TABLE public.editorial_teasers_settings TO service_role;

INSERT INTO public.editorial_teasers_settings (
  id, featured_article_id,
  journal_eyebrow_en, journal_eyebrow_id,
  journal_fallback_title_en, journal_fallback_title_id,
  journal_fallback_excerpt_en, journal_fallback_excerpt_id,
  journal_cta_label_en, journal_cta_label_id, journal_cta_href,
  bespoke_eyebrow_en, bespoke_eyebrow_id,
  bespoke_title_en, bespoke_title_id,
  bespoke_body_en, bespoke_body_id,
  bespoke_cta_label_en, bespoke_cta_label_id, bespoke_cta_href
)
SELECT
  1,
  NULL,
  'Olfactory Journal',
  'Jurnal Olfaktori',
  'Botanical Stories of the Archipelago',
  'Narasi Bahan Mentah Nusantara',
  'Deep explorations into heirloom sandalwood sourcing, aged patchouli maceration, and the architecture of scent pyramids.',
  'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.',
  'Open journal archive',
  'Buka arsip jurnal',
  '/journal',
  'Private Atelier',
  'Layanan Privat',
  'Bespoke Perfumery',
  'Bespoke Perfumery',
  'Collaborate directly with our master perfumers to compose an original, small-batch signature scent crafted exclusively for you.',
  'Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.',
  'Explore bespoke service',
  'Pelajari layanan bespoke',
  '/bespoke'
ON CONFLICT (id) DO NOTHING;

COMMIT;
