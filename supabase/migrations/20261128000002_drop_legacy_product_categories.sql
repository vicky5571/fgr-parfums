-- ==============================================================================
-- Migration: 20261128000002_drop_legacy_product_categories.sql
-- Description: Drop legacy product_categories & categories tables (ADR-0037)
-- ==============================================================================

DROP TABLE IF EXISTS public.product_categories CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
