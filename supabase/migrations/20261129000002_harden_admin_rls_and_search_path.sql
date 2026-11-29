-- ==============================================================================
-- Migration: 20261129000002_harden_admin_rls_and_search_path.sql
-- Description: Enforce app_metadata.role = 'admin' across all write & storage RLS
--              policies, harden trigger search_path, and set least-privilege grants.
-- Aligned with: ADR-0042 (Option 3) & Supabase Postgres Best Practices
-- ==============================================================================

BEGIN;

-- 1. Harden trigger function search_path against schema shadowing
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$;

-- Supporting index for public catalog sort order
CREATE INDEX IF NOT EXISTS idx_products_created_at
  ON public.products(created_at DESC);

-- 2. Rewrite Admin RLS Policies using immutable app_metadata.role = 'admin'
--    (SELECT ...)-wrapped for per-statement planner initPlan evaluation.

-- 2.1 public.products
DROP POLICY IF EXISTS "Admin full access to products" ON public.products;
CREATE POLICY "Admin full access to products"
  ON public.products FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.2 public.product_variants
DROP POLICY IF EXISTS "Admin full access to variants" ON public.product_variants;
CREATE POLICY "Admin full access to variants"
  ON public.product_variants FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.3 public.fragrance_notes
DROP POLICY IF EXISTS "Admin full access to fragrance notes" ON public.fragrance_notes;
CREATE POLICY "Admin full access to fragrance notes"
  ON public.fragrance_notes FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.4 public.product_notes
DROP POLICY IF EXISTS "Admin full access to product notes" ON public.product_notes;
CREATE POLICY "Admin full access to product notes"
  ON public.product_notes FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.5 public.product_images
DROP POLICY IF EXISTS "Admin full access to product images" ON public.product_images;
CREATE POLICY "Admin full access to product images"
  ON public.product_images FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.6 public.journal_articles
DROP POLICY IF EXISTS "Public articles are viewable by everyone" ON public.journal_articles;
CREATE POLICY "Public articles are viewable by everyone"
  ON public.journal_articles FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Admins can manage all articles" ON public.journal_articles;
CREATE POLICY "Admins can manage all articles"
  ON public.journal_articles FOR ALL
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 2.7 public.bespoke_vessels
DROP POLICY IF EXISTS "Admins can insert bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can insert bespoke_vessels"
  ON public.bespoke_vessels FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

DROP POLICY IF EXISTS "Admins can update bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can update bespoke_vessels"
  ON public.bespoke_vessels FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin')
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin');

-- 3. Storage bucket policies (product-images)
DROP POLICY IF EXISTS "Admin insert product images" ON storage.objects;
CREATE POLICY "Admin insert product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
  );

DROP POLICY IF EXISTS "Admin update product images" ON storage.objects;
CREATE POLICY "Admin update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
  );

DROP POLICY IF EXISTS "Admin delete product images" ON storage.objects;
CREATE POLICY "Admin delete product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') = 'admin'
  );

-- 4. Explicit Data API role grants (Principle of Least Privilege)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

REVOKE ALL ON TABLE
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.note_categories
FROM anon;

GRANT SELECT ON
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.note_categories
TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles
TO authenticated;

GRANT INSERT, UPDATE ON public.bespoke_vessels TO authenticated;

COMMIT;
