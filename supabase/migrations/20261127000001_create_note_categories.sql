-- Normalized Note Categories Lookup Table & Tier Foreign Key (ADR-0032)
BEGIN;

CREATE TABLE IF NOT EXISTS public.note_categories (
  code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE')),
  label TEXT NOT NULL,
  display_order SMALLINT NOT NULL DEFAULT 0
);

ALTER TABLE public.note_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read note_categories" ON public.note_categories;
CREATE POLICY "Public can read note_categories"
  ON public.note_categories FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

ALTER TABLE public.fragrance_notes
  ADD COLUMN IF NOT EXISTS note_category_code TEXT NOT NULL DEFAULT 'ALL';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_note_category_fk'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_note_category_fk
      FOREIGN KEY (note_category_code)
      REFERENCES public.note_categories(code)
      ON UPDATE CASCADE
      ON DELETE RESTRICT;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_fragrance_notes_note_category_code
  ON public.fragrance_notes(note_category_code);

COMMIT;
