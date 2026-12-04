-- Hard cutover: retire dual bespoke packaging tiers in favor of a single complimentary Wooden Box Packaging.

BEGIN;

DO $$
DECLARE
  constraint_record RECORD;
BEGIN
  FOR constraint_record IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'bespoke_formulas'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%box_packaging%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.bespoke_formulas DROP CONSTRAINT IF EXISTS %I',
      constraint_record.conname
    );
  END LOOP;
END $$;

UPDATE public.bespoke_formulas
SET box_packaging = 'WOODEN_BOX'
WHERE box_packaging IS DISTINCT FROM 'WOODEN_BOX';

ALTER TABLE public.bespoke_formulas
  ALTER COLUMN box_packaging SET DEFAULT 'WOODEN_BOX';

ALTER TABLE public.bespoke_formulas
  DROP CONSTRAINT IF EXISTS bespoke_formulas_box_packaging_check;

ALTER TABLE public.bespoke_formulas
  ADD CONSTRAINT bespoke_formulas_box_packaging_check
  CHECK (box_packaging IN ('WOODEN_BOX'));

COMMIT;
