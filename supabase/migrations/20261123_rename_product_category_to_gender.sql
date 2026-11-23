-- Safe transactional migration: Rename column category to gender (ADR-0024)
BEGIN;

ALTER TABLE public.products
  RENAME COLUMN category TO gender;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_category_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_gender_check
  CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN'));

COMMENT ON COLUMN public.products.gender IS 'Wearer gender spectrum: UNISEX, MEN, WOMEN. Aligned with ADR-0024.';

COMMIT;
