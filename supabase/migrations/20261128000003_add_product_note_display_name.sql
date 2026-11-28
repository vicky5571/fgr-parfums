-- Per-product custom display label override for canonical fragrance notes (ADR-0038).
ALTER TABLE public.product_notes
  ADD COLUMN IF NOT EXISTS display_name TEXT;

COMMENT ON COLUMN public.product_notes.display_name IS
  'Optional product-specific label rendered in catalog/PDP UI instead of canonical fragrance_notes.name (NULL = canonical).';
