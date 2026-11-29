-- ==============================================================================
-- Migration: 20261129000004_migrate_seeded_images_to_webp.sql
-- Description: Idempotent migration updating seeded /images/ URLs in
--              product_images and journal_articles to .webp (ADR-0044)
-- ==============================================================================

BEGIN;

UPDATE public.product_images
SET image_url = regexp_replace(image_url, '^(/images/.+)\.(jpe?g|png)$', '\1.webp', 'i')
WHERE image_url ~* '^/images/.+\.(jpe?g|png)$';

UPDATE public.journal_articles
SET cover_image = regexp_replace(cover_image, '^(/images/.+)\.(jpe?g|png)$', '\1.webp', 'i')
WHERE cover_image ~* '^/images/.+\.(jpe?g|png)$';

COMMIT;
