-- ==============================================================================
-- Migration: 20261129000003_multi_role_rbac_and_profiles.sql
-- Description: Introduce public.profiles mirrored from auth.users via hardened
--              SECURITY DEFINER trigger, extend RBAC claims to ('admin',
--              'superadmin', 'customer'), and backfill existing accounts.
-- Aligned with: ADR-0043 (Option 1) & Supabase Postgres Best Practices
-- ==============================================================================

BEGIN;

-- 1. Queryable User Profiles Directory (synced from auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Hardened Auth Sync Trigger Function (SET search_path = '')
CREATE OR REPLACE FUNCTION public.sync_profile_from_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_raw_role TEXT := COALESCE(NEW.raw_app_meta_data ->> 'role', 'customer');
  v_role TEXT := CASE
    WHEN v_raw_role IN ('superadmin', 'admin', 'customer') THEN v_raw_role
    ELSE 'customer'
  END;
  v_full_name TEXT := NULLIF(pg_catalog.btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
  v_is_active BOOLEAN := (NEW.banned_until IS NULL OR NEW.banned_until <= pg_catalog.now());
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, is_active, created_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    v_full_name,
    v_role,
    v_is_active,
    COALESCE(NEW.created_at, pg_catalog.now())
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active,
    updated_at = pg_catalog.now();

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_profile_from_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_sync_profile ON auth.users;
CREATE TRIGGER on_auth_user_sync_profile
  AFTER INSERT OR UPDATE OF email, raw_app_meta_data, raw_user_meta_data, banned_until ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_profile_from_auth_user();

-- 3. Idempotent Backfill from Pre-Existing auth.users Rows
INSERT INTO public.profiles (id, email, full_name, role, is_active, created_at)
SELECT
  u.id,
  COALESCE(u.email, ''),
  NULLIF(pg_catalog.btrim(COALESCE(u.raw_user_meta_data ->> 'full_name', '')), ''),
  CASE
    WHEN COALESCE(u.raw_app_meta_data ->> 'role', 'customer') IN ('superadmin', 'admin', 'customer')
      THEN COALESCE(u.raw_app_meta_data ->> 'role', 'customer')
    ELSE 'customer'
  END,
  (u.banned_until IS NULL OR u.banned_until <= pg_catalog.now()),
  COALESCE(u.created_at, pg_catalog.now())
FROM auth.users u
ON CONFLICT (id) DO UPDATE
SET
  email = EXCLUDED.email,
  full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = pg_catalog.now();

-- 4. Update Backoffice & Storage Policies to Accept ('admin', 'superadmin')
DROP POLICY IF EXISTS "Admin full access to products" ON public.products;
CREATE POLICY "Admin full access to products"
  ON public.products FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admin full access to variants" ON public.product_variants;
CREATE POLICY "Admin full access to variants"
  ON public.product_variants FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admin full access to fragrance notes" ON public.fragrance_notes;
CREATE POLICY "Admin full access to fragrance notes"
  ON public.fragrance_notes FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admin full access to product notes" ON public.product_notes;
CREATE POLICY "Admin full access to product notes"
  ON public.product_notes FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admin full access to product images" ON public.product_images;
CREATE POLICY "Admin full access to product images"
  ON public.product_images FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admins can manage all articles" ON public.journal_articles;
CREATE POLICY "Admins can manage all articles"
  ON public.journal_articles FOR ALL TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admins can insert bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can insert bespoke_vessels"
  ON public.bespoke_vessels FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admins can update bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can update bespoke_vessels"
  ON public.bespoke_vessels FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Admin insert product images" ON storage.objects;
CREATE POLICY "Admin insert product images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  );

DROP POLICY IF EXISTS "Admin update product images" ON storage.objects;
CREATE POLICY "Admin update product images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  );

DROP POLICY IF EXISTS "Admin delete product images" ON storage.objects;
CREATE POLICY "Admin delete product images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  );

-- 5. Enable RLS & Least-Privilege Grants on public.profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Backoffice read all profiles" ON public.profiles;
CREATE POLICY "Backoffice read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON TABLE
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.note_categories,
  public.profiles
TO service_role;

COMMIT;
