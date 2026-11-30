-- ==============================================================================
-- Migration: 20261130000002_rebrand_fgr_parfums.sql
-- Description: Forward-only idempotent rebrand from FRG Parfume to FGR Parfums
-- Refs: ADR-0048
-- ==============================================================================

BEGIN;

-- 1. Update schema column default on journal_articles
ALTER TABLE public.journal_articles
  ALTER COLUMN author SET DEFAULT 'Dewan Kurator Aroma FGR';

-- 2. Rebrand seeded Hero Acts copy safely (idempotent)
UPDATE public.hero_acts
SET
  title_en = replace(title_en, 'FRG Parfume', 'FGR Parfums'),
  title_id = replace(title_id, 'FRG Parfume', 'FGR Parfums'),
  body_en = replace(body_en, 'FRG Parfume', 'FGR Parfums'),
  body_id = replace(body_id, 'FRG Parfume', 'FGR Parfums')
WHERE title_en LIKE '%FRG Parfume%'
   OR title_id LIKE '%FRG Parfume%'
   OR body_en LIKE '%FRG Parfume%'
   OR body_id LIKE '%FRG Parfume%';

-- 3. Rebrand journal authors and essay prose cleanly
UPDATE public.journal_articles
SET
  author = CASE
    WHEN author = 'Dewan Kurator Aroma FRG' THEN 'Dewan Kurator Aroma FGR'
    WHEN author = 'Master Perfumer FRG' THEN 'Master Perfumer FGR'
    ELSE author
  END,
  content = replace(content, 'FRG Parfume', 'FGR Parfums'),
  excerpt = replace(excerpt, 'FRG Parfume', 'FGR Parfums')
WHERE author IN ('Dewan Kurator Aroma FRG', 'Master Perfumer FRG')
   OR content LIKE '%FRG Parfume%'
   OR excerpt LIKE '%FRG Parfume%';

-- 4. Rebrand FRG-* SKUs cleanly without colliding with any manually created FGR-* SKU
UPDATE public.product_variants pv
SET sku = regexp_replace(pv.sku, '^FRG-', 'FGR-')
WHERE pv.sku LIKE 'FRG-%'
  AND NOT EXISTS (
    SELECT 1
    FROM public.product_variants existing
    WHERE existing.sku = regexp_replace(pv.sku, '^FRG-', 'FGR-')
      AND existing.id <> pv.id
  );

-- 5. Rebrand seeded image alt text cleanly
UPDATE public.product_images
SET alt_text = replace(alt_text, 'FRG Parfume', 'FGR Parfums')
WHERE alt_text LIKE '%FRG Parfume%';

COMMIT;
