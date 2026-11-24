-- Extend master fragrance_notes with description/olfactory_family parity + bespoke fields (ADR-0028)
BEGIN;

ALTER TABLE public.fragrance_notes
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS olfactory_family TEXT,
  ADD COLUMN IF NOT EXISTS bespoke_surcharge INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS liquid_color TEXT,
  ADD COLUMN IF NOT EXISTS is_bespoke_active BOOLEAN NOT NULL DEFAULT true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_bespoke_surcharge_check'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_bespoke_surcharge_check
      CHECK (bespoke_surcharge >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'fragrance_notes_liquid_color_check'
      AND conrelid = 'public.fragrance_notes'::regclass
  ) THEN
    ALTER TABLE public.fragrance_notes
      ADD CONSTRAINT fragrance_notes_liquid_color_check
      CHECK (liquid_color IS NULL OR liquid_color ~ '^#[0-9A-Fa-f]{6}$');
  END IF;
END $$;

COMMIT;
