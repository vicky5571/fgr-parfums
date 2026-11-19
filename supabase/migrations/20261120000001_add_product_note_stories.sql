-- Adds editorial storytelling copy to the existing product_notes pivot.
-- Nullable: existing rows stay valid without backfill.
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS story_tagline TEXT,
  ADD COLUMN IF NOT EXISTS story_paragraph TEXT;
