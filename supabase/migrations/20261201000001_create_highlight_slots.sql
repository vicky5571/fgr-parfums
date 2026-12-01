-- ==============================================================================
-- Migration: 20261201000001_create_highlight_slots.sql
-- Description: Fixed 4-slot curated homepage showcase table with FKs to
--              products & journal_articles, RLS for ('admin', 'superadmin'),
--              and idempotent slug-resolved seed defaults.
-- Aligned with: ADR-0055 & Supabase Postgres Best Practices
-- ==============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.highlight_slots (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  chapter_badge_en TEXT NOT NULL DEFAULT '',
  chapter_badge_id TEXT NOT NULL DEFAULT '',
  tagline_en TEXT NOT NULL DEFAULT '',
  tagline_id TEXT NOT NULL DEFAULT '',
  story_prose_en TEXT NOT NULL DEFAULT '',
  story_prose_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_highlight_slots_product_id ON public.highlight_slots(product_id);
CREATE INDEX IF NOT EXISTS idx_highlight_slots_journal_id ON public.highlight_slots(journal_id);

DROP TRIGGER IF EXISTS trg_highlight_slots_updated_at ON public.highlight_slots;
CREATE TRIGGER trg_highlight_slots_updated_at
  BEFORE UPDATE ON public.highlight_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.highlight_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public highlight slots readable by everyone" ON public.highlight_slots;
CREATE POLICY "Public highlight slots readable by everyone"
  ON public.highlight_slots FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice inserts highlight slots"
  ON public.highlight_slots FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice updates highlight slots"
  ON public.highlight_slots FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.highlight_slots FROM anon, authenticated;
GRANT SELECT ON TABLE public.highlight_slots TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.highlight_slots TO authenticated;
GRANT ALL ON TABLE public.highlight_slots TO service_role;

INSERT INTO public.highlight_slots (
  id,
  product_id,
  journal_id,
  is_enabled,
  chapter_badge_en,
  chapter_badge_id,
  tagline_en,
  tagline_id,
  story_prose_en,
  story_prose_id
)
SELECT
  s.id,
  (SELECT p.id FROM public.products p WHERE p.slug = s.product_slug LIMIT 1),
  (SELECT j.id FROM public.journal_articles j WHERE j.slug = s.journal_slug LIMIT 1),
  EXISTS (SELECT 1 FROM public.products p WHERE p.slug = s.product_slug),
  s.chapter_badge_en,
  s.chapter_badge_id,
  s.tagline_en,
  s.tagline_id,
  s.story_prose_en,
  s.story_prose_id
FROM (
  VALUES
    (
      1,
      'sello-cendana',
      'kemewahan-cendana-nusantara',
      'CHAPTER ONE · MEMORY 01',
      'BABAK SATU · CHAPTER ONE',
      'Sacred stillness before the world awakens.',
      'Keheningan sakral sebelum dunia terjaga.',
      'A cool morning slowly warming along the pulse. Resinous calm and sacred sandalwood meet wild cardamom — a serene companion crafted to carry through the day.',
      'Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.'
    ),
    (
      2,
      'noir-mystique',
      'arsitektur-piramida-wewangian',
      'CHAPTER TWO · MEMORY 02',
      'BABAK DUA · CHAPTER TWO',
      'Midnight enigma wrapped in dark oud and aged patchouli.',
      'Misteri malam pekat dalam hembusan oud dan nilam tua.',
      'When dim passageways unfold into the evening stillness. Sharp black pepper melts into smoky leather and Kalimantan oud resting close against bare skin.',
      'Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.'
    ),
    (
      3,
      'crimson-amber',
      'seni-ritual-aplikasi-parfum',
      'CHAPTER THREE · MEMORY 03',
      'BABAK TIGA · CHAPTER THREE',
      'Dewy damask rose held in velvety ambergris.',
      'Sentuhan mawar damask dalam pelukan ambergris beludru.',
      'A glistening rose petal caught in twilight calm. Graceful floral presence softened by saffron and warm ambergris leaves an unforgettable silken trail.',
      'Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.'
    ),
    (
      4,
      'priyayi-heritage',
      'kemewahan-cendana-nusantara',
      'CHAPTER FOUR · MEMORY 04',
      'BABAK EMPAT · CHAPTER FOUR',
      'Sweet nostalgia of wild honey and heirloom Javanese tobacco.',
      'Nostalgia manis madu dan tembakau bangsawan Jawa.',
      'A study steeped in seasoned Javanese teakwood. Cured Virginia leaf meets wild forest honey and Javanese vanilla for composed, understated authority.',
      'Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.'
    )
) AS s(
  id,
  product_slug,
  journal_slug,
  chapter_badge_en,
  chapter_badge_id,
  tagline_en,
  tagline_id,
  story_prose_en,
  story_prose_id
)
ON CONFLICT (id) DO NOTHING;

COMMIT;
