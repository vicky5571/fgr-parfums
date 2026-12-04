-- ==============================================================================
-- FGR Parfums — Consolidated Idempotent Supabase Bootstrap & Seed Script
-- Run this once in Supabase Dashboard -> SQL Editor on a new project.
-- Aligned with: ADR-0001 through ADR-0044 (Multi-role RBAC + WebP static assets)
-- ==============================================================================

BEGIN;

-- 1. Hardened Trigger Helper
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

-- 2. Catalog Schema
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT,
  description TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN')),
  longevity TEXT,
  sillage TEXT,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Guard: handle legacy column name if an older schema existed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'category'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'gender'
  ) THEN
    ALTER TABLE public.products RENAME COLUMN category TO gender;
    ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
    ALTER TABLE public.products ADD CONSTRAINT products_gender_check CHECK (gender IN ('UNISEX', 'MEN', 'WOMEN'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_gender ON public.products(gender);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON public.products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_is_featured ON public.products(is_featured) WHERE is_featured = true;

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  size_ml INT,
  price INT NOT NULL CHECK (price >= 0),
  status TEXT NOT NULL DEFAULT 'IN_STOCK' CHECK (status IN ('IN_STOCK', 'OUT_OF_STOCK', 'PRE_ORDER')),
  sku TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_status ON public.product_variants(status);

DROP TRIGGER IF EXISTS trg_product_variants_updated_at ON public.product_variants;
CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. Note Categories & Master Fragrance Notes
CREATE TABLE IF NOT EXISTS public.note_categories (
  code TEXT PRIMARY KEY CHECK (code IN ('ALL', 'TOP', 'HEART', 'BASE')),
  label TEXT NOT NULL,
  display_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.fragrance_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  olfactory_family TEXT,
  note_category_code TEXT NOT NULL DEFAULT 'ALL' REFERENCES public.note_categories(code) ON UPDATE CASCADE ON DELETE RESTRICT,
  bespoke_surcharge INT NOT NULL DEFAULT 0 CHECK (bespoke_surcharge >= 0),
  liquid_color TEXT CHECK (liquid_color IS NULL OR liquid_color ~ '^#[0-9A-Fa-f]{6}$'),
  is_bespoke_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_fragrance_notes_name ON public.fragrance_notes(name);
CREATE INDEX IF NOT EXISTS idx_fragrance_notes_note_category_code ON public.fragrance_notes(note_category_code);

CREATE TABLE IF NOT EXISTS public.product_notes (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  note_id UUID NOT NULL REFERENCES public.fragrance_notes(id) ON DELETE CASCADE,
  note_type TEXT NOT NULL CHECK (note_type IN ('TOP', 'MIDDLE', 'BASE')),
  display_name TEXT,
  story_tagline TEXT,
  story_paragraph TEXT,
  PRIMARY KEY (product_id, note_id, note_type)
);

CREATE INDEX IF NOT EXISTS idx_product_notes_product_id ON public.product_notes(product_id);
CREATE INDEX IF NOT EXISTS idx_product_notes_note_id ON public.product_notes(note_id);
CREATE INDEX IF NOT EXISTS idx_product_notes_type ON public.product_notes(note_type);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INT NOT NULL DEFAULT 0,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);

-- 4. Journal & Bespoke Vessels Tables
CREATE TABLE IF NOT EXISTS public.journal_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('PROVENANCE', 'OLFACTIVE_GUIDE', 'RITUAL', 'CRAFT')),
  author TEXT NOT NULL DEFAULT 'Dewan Kurator Aroma FGR',
  reading_time TEXT NOT NULL DEFAULT '4 min baca',
  published_at DATE NOT NULL DEFAULT CURRENT_DATE,
  is_published BOOLEAN NOT NULL DEFAULT true,
  related_product_slugs TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_journal_articles_slug ON public.journal_articles(slug);
CREATE INDEX IF NOT EXISTS idx_journal_articles_is_published ON public.journal_articles(is_published);
CREATE INDEX IF NOT EXISTS idx_journal_articles_category ON public.journal_articles(category);
CREATE INDEX IF NOT EXISTS idx_journal_articles_published_at ON public.journal_articles(published_at DESC);

DROP TRIGGER IF EXISTS trg_journal_articles_updated_at ON public.journal_articles;
CREATE TRIGGER trg_journal_articles_updated_at
  BEFORE UPDATE ON public.journal_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.bespoke_vessels (
  id SMALLINT PRIMARY KEY CHECK (id IN (1, 2)),
  size_ml SMALLINT UNIQUE NOT NULL CHECK (size_ml >= 5 AND size_ml <= 500),
  label TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT true,
  price_edp INT NOT NULL CHECK (price_edp >= 0),
  price_extrait INT NOT NULL CHECK (price_extrait >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_bespoke_vessels_updated_at ON public.bespoke_vessels;
CREATE TRIGGER trg_bespoke_vessels_updated_at
  BEFORE UPDATE ON public.bespoke_vessels
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.hero_acts (
  id SMALLINT PRIMARY KEY CHECK (id IN (1, 2, 3)),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  title_id TEXT NOT NULL DEFAULT '',
  spec_en TEXT NOT NULL DEFAULT '',
  spec_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  primary_cta_label_en TEXT NOT NULL DEFAULT '',
  primary_cta_label_id TEXT NOT NULL DEFAULT '',
  primary_cta_href TEXT NOT NULL DEFAULT '/catalog',
  secondary_cta_label_en TEXT NOT NULL DEFAULT '',
  secondary_cta_label_id TEXT NOT NULL DEFAULT '',
  secondary_cta_href TEXT NOT NULL DEFAULT '',
  pyramid_rows_en JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_en) = 'array'),
  pyramid_rows_id JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_id) = 'array'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS update_hero_acts_updated_at ON public.hero_acts;
CREATE TRIGGER update_hero_acts_updated_at
  BEFORE UPDATE ON public.hero_acts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.highlight_slots (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 1 AND 4),
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  journal_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  chapter_badge_en TEXT NOT NULL DEFAULT '',
  chapter_badge_id TEXT NOT NULL DEFAULT '',
  tagline_en TEXT NOT NULL DEFAULT '',
  tagline_id TEXT NOT NULL DEFAULT '',
  story_prose_en TEXT NOT NULL DEFAULT '',
  story_prose_id TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_highlight_slots_product_id ON public.highlight_slots(product_id);
CREATE INDEX IF NOT EXISTS idx_highlight_slots_journal_id ON public.highlight_slots(journal_id);

DROP TRIGGER IF EXISTS trg_highlight_slots_updated_at ON public.highlight_slots;
CREATE TRIGGER trg_highlight_slots_updated_at
  BEFORE UPDATE ON public.highlight_slots
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.olfactory_guide_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  heading_en TEXT NOT NULL DEFAULT '',
  heading_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  cta_label_en TEXT NOT NULL DEFAULT '',
  cta_label_id TEXT NOT NULL DEFAULT '',
  cta_href TEXT NOT NULL DEFAULT '/journal',
  slot_1_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_2_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  slot_3_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_1 ON public.olfactory_guide_settings(slot_1_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_2 ON public.olfactory_guide_settings(slot_2_article_id);
CREATE INDEX IF NOT EXISTS idx_olfactory_guide_settings_slot_3 ON public.olfactory_guide_settings(slot_3_article_id);

DROP TRIGGER IF EXISTS trg_olfactory_guide_settings_updated_at ON public.olfactory_guide_settings;
CREATE TRIGGER trg_olfactory_guide_settings_updated_at
  BEFORE UPDATE ON public.olfactory_guide_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.editorial_teasers_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  featured_article_id UUID REFERENCES public.journal_articles(id) ON DELETE SET NULL,
  journal_eyebrow_en TEXT NOT NULL DEFAULT '',
  journal_eyebrow_id TEXT NOT NULL DEFAULT '',
  journal_fallback_title_en TEXT NOT NULL DEFAULT '',
  journal_fallback_title_id TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_en TEXT NOT NULL DEFAULT '',
  journal_fallback_excerpt_id TEXT NOT NULL DEFAULT '',
  journal_cta_label_en TEXT NOT NULL DEFAULT '',
  journal_cta_label_id TEXT NOT NULL DEFAULT '',
  journal_cta_href TEXT NOT NULL DEFAULT '/journal',
  bespoke_eyebrow_en TEXT NOT NULL DEFAULT '',
  bespoke_eyebrow_id TEXT NOT NULL DEFAULT '',
  bespoke_title_en TEXT NOT NULL DEFAULT '',
  bespoke_title_id TEXT NOT NULL DEFAULT '',
  bespoke_body_en TEXT NOT NULL DEFAULT '',
  bespoke_body_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_en TEXT NOT NULL DEFAULT '',
  bespoke_cta_label_id TEXT NOT NULL DEFAULT '',
  bespoke_cta_href TEXT NOT NULL DEFAULT '/bespoke',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_editorial_teasers_settings_article_id
  ON public.editorial_teasers_settings(featured_article_id);

DROP TRIGGER IF EXISTS trg_editorial_teasers_settings_updated_at ON public.editorial_teasers_settings;
CREATE TRIGGER trg_editorial_teasers_settings_updated_at
  BEFORE UPDATE ON public.editorial_teasers_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.store_checkout_settings (
  id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  whatsapp_phone TEXT NOT NULL DEFAULT '6282313307542'
    CHECK (whatsapp_phone ~ '^[1-9][0-9]{9,14}$'),
  store_name TEXT NOT NULL DEFAULT 'FGR Parfums Official',
  pre_order_lead_time TEXT NOT NULL DEFAULT '3-7 Hari',
  bespoke_lead_time TEXT NOT NULL DEFAULT '3-7 Hari Kerja',
  single_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan wewangian berikut:',
  cart_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan:',
  retail_order_closing TEXT NOT NULL DEFAULT 'Mohon konfirmasi ketersediaan, ongkir, dan rincian pembayarannya. Terima kasih!',
  bespoke_order_intro TEXT NOT NULL DEFAULT 'saya ingin memesan wewangian racikan kustom:',
  bespoke_order_closing TEXT NOT NULL DEFAULT 'Mohon konfirmasi ketersediaan bahan mentah dan jadwal peracikan botol saya. Terima kasih.',
  bespoke_consult_intro TEXT NOT NULL DEFAULT 'saya ingin berkonsultasi mengenai layanan Bespoke Perfumery untuk pembuatan wewangian kustom.',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_store_checkout_settings_updated_at ON public.store_checkout_settings;
CREATE TRIGGER trg_store_checkout_settings_updated_at
  BEFORE UPDATE ON public.store_checkout_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5. User Profiles Directory & Hardened Auth Sync Trigger
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  phone TEXT,
  default_shipping_address TEXT,
  default_shipping_notes TEXT,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('superadmin', 'admin', 'customer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_address TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5b. Saved Customer Bespoke Formulas Archive
CREATE TABLE IF NOT EXISTS public.customer_bespoke_formulas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  formula_name TEXT NOT NULL CHECK (char_length(btrim(formula_name)) BETWEEN 1 AND 80),
  vessel_id SMALLINT NOT NULL REFERENCES public.bespoke_vessels(id) ON DELETE RESTRICT,
  concentration TEXT NOT NULL CHECK (concentration IN ('EAU_DE_PARFUM', 'EXTRAIT_DE_PARFUM')),
  top_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(top_notes) >= 1),
  heart_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(heart_notes) >= 1),
  base_notes TEXT[] NOT NULL DEFAULT '{}'::TEXT[] CHECK (cardinality(base_notes) >= 1),
  accord_profile TEXT NOT NULL CHECK (accord_profile IN ('FRESH_FORWARD', 'BALANCED_HARMONY', 'DEEP_RESINOUS')),
  ratios JSONB NOT NULL,
  box_packaging TEXT NOT NULL DEFAULT 'WOODEN_BOX' CHECK (box_packaging IN ('WOODEN_BOX')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_bespoke_formulas_user_updated
  ON public.customer_bespoke_formulas(user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_customer_bespoke_formulas_updated_at ON public.customer_bespoke_formulas;
CREATE TRIGGER trg_customer_bespoke_formulas_updated_at
  BEFORE UPDATE ON public.customer_bespoke_formulas
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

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

-- 6. Enable Row Level Security & Hardened Policies (app_metadata.role IN ('admin', 'superadmin'))
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.note_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fragrance_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bespoke_vessels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_acts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.highlight_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.olfactory_guide_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editorial_teasers_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_checkout_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_bespoke_formulas ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Public read active product variants" ON public.product_variants;
CREATE POLICY "Public read active product variants"
  ON public.product_variants FOR SELECT
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.is_active = true));

DROP POLICY IF EXISTS "Public can read note_categories" ON public.note_categories;
CREATE POLICY "Public can read note_categories"
  ON public.note_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public read fragrance notes" ON public.fragrance_notes;
CREATE POLICY "Public read fragrance notes"
  ON public.fragrance_notes FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public read active product notes" ON public.product_notes;
CREATE POLICY "Public read active product notes"
  ON public.product_notes FOR SELECT
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_notes.product_id AND p.is_active = true));

DROP POLICY IF EXISTS "Public read active product images" ON public.product_images;
CREATE POLICY "Public read active product images"
  ON public.product_images FOR SELECT
  TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.is_active = true));

DROP POLICY IF EXISTS "Public articles are viewable by everyone" ON public.journal_articles;
CREATE POLICY "Public articles are viewable by everyone"
  ON public.journal_articles FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public can read bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Public can read bespoke_vessels"
  ON public.bespoke_vessels FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public hero acts readable by everyone" ON public.hero_acts;
CREATE POLICY "Public hero acts readable by everyone"
  ON public.hero_acts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public highlight slots readable by everyone" ON public.highlight_slots;
CREATE POLICY "Public highlight slots readable by everyone"
  ON public.highlight_slots FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public olfactory guide settings readable by everyone" ON public.olfactory_guide_settings;
CREATE POLICY "Public olfactory guide settings readable by everyone"
  ON public.olfactory_guide_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public editorial teasers settings readable by everyone" ON public.editorial_teasers_settings;
CREATE POLICY "Public editorial teasers settings readable by everyone"
  ON public.editorial_teasers_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public store checkout settings readable by everyone" ON public.store_checkout_settings;
CREATE POLICY "Public store checkout settings readable by everyone"
  ON public.store_checkout_settings FOR SELECT
  TO anon, authenticated
  USING (true);

-- Hardened Backoffice Write / Draft-Read & Profile Policies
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

DROP POLICY IF EXISTS "Backoffice manages hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice manages hero acts"
  ON public.hero_acts FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice updates hero acts"
  ON public.hero_acts FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice inserts highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice inserts highlight slots"
  ON public.highlight_slots FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates highlight slots" ON public.highlight_slots;
CREATE POLICY "Backoffice updates highlight slots"
  ON public.highlight_slots FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice inserts olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice inserts olfactory guide settings"
  ON public.olfactory_guide_settings FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates olfactory guide settings" ON public.olfactory_guide_settings;
CREATE POLICY "Backoffice updates olfactory guide settings"
  ON public.olfactory_guide_settings FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice inserts editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice inserts editorial teasers settings"
  ON public.editorial_teasers_settings FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates editorial teasers settings" ON public.editorial_teasers_settings;
CREATE POLICY "Backoffice updates editorial teasers settings"
  ON public.editorial_teasers_settings FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice inserts store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice inserts store checkout settings"
  ON public.store_checkout_settings FOR INSERT TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice updates store checkout settings"
  ON public.store_checkout_settings FOR UPDATE TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Users read own profile" ON public.profiles;
CREATE POLICY "Users read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);

DROP POLICY IF EXISTS "Backoffice read all profiles" ON public.profiles;
CREATE POLICY "Backoffice read all profiles"
  ON public.profiles FOR SELECT TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Users manage own saved bespoke formulas" ON public.customer_bespoke_formulas;
CREATE POLICY "Users manage own saved bespoke formulas"
  ON public.customer_bespoke_formulas
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- 7. Storage Bucket & Hardened Object Policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admin insert product images" ON storage.objects;
CREATE POLICY "Admin insert product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  );

DROP POLICY IF EXISTS "Admin update product images" ON storage.objects;
CREATE POLICY "Admin update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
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
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')
  );

-- 8. Explicit Data API Privileges
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

REVOKE ALL ON TABLE
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.hero_acts,
  public.highlight_slots,
  public.olfactory_guide_settings,
  public.editorial_teasers_settings,
  public.store_checkout_settings,
  public.note_categories,
  public.profiles,
  public.customer_bespoke_formulas
FROM anon;

REVOKE ALL ON TABLE public.profiles, public.customer_bespoke_formulas, public.hero_acts, public.highlight_slots, public.olfactory_guide_settings, public.editorial_teasers_settings, public.store_checkout_settings FROM authenticated;

GRANT SELECT ON
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.hero_acts,
  public.highlight_slots,
  public.olfactory_guide_settings,
  public.editorial_teasers_settings,
  public.store_checkout_settings,
  public.note_categories
TO anon, authenticated;

GRANT SELECT ON public.profiles, public.customer_bespoke_formulas TO authenticated;

GRANT INSERT, UPDATE, DELETE ON
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.customer_bespoke_formulas
TO authenticated;

GRANT INSERT, UPDATE ON public.bespoke_vessels, public.hero_acts, public.highlight_slots, public.olfactory_guide_settings, public.editorial_teasers_settings, public.store_checkout_settings TO authenticated;

GRANT ALL ON TABLE
  public.products,
  public.product_variants,
  public.fragrance_notes,
  public.product_notes,
  public.product_images,
  public.journal_articles,
  public.bespoke_vessels,
  public.hero_acts,
  public.highlight_slots,
  public.olfactory_guide_settings,
  public.editorial_teasers_settings,
  public.store_checkout_settings,
  public.note_categories,
  public.profiles,
  public.customer_bespoke_formulas
TO service_role;

-- 9. Seed Initial Data (4 categories, 10 notes, 6 showcase products, 2 vessels, 4 essays)
INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.fragrance_notes (
  name, olfactory_family, description, note_category_code, bespoke_surcharge, liquid_color, is_bespoke_active
)
VALUES
  ('Bergamont', 'Citrus', 'Catatan aroma Bergamont berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Melon', 'Fruity / Fresh', 'Catatan aroma Melon berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Eucalyptus', 'Aromatic / Fresh', 'Catatan aroma Eucalyptus berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Green', 'Earthy / Green', 'Catatan aroma Green berkualitas tinggi.', 'TOP', 0, NULL, true),
  ('Jasmine', 'Floral', 'Catatan aroma Jasmine berkualitas tinggi.', 'HEART', 0, NULL, true),
  ('Tuberose Absolut', 'Floral', 'Catatan aroma Tuberose Absolut berkualitas tinggi.', 'HEART', 0, NULL, true),
  ('Guaiacwood', 'Woody / Smoky', 'Catatan aroma Guaiacwood berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Patcholi Sumatra Vanila', 'Earthy / Gourmand', 'Catatan aroma Patcholi Sumatra Vanila berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Skin Scent', 'Musky', 'Catatan aroma Skin Scent berkualitas tinggi.', 'BASE', 0, NULL, true),
  ('Animalik', 'Animalic', 'Catatan aroma Animalik berkualitas tinggi.', 'BASE', 0, NULL, true)
ON CONFLICT (name) DO UPDATE
SET
  olfactory_family = EXCLUDED.olfactory_family,
  description = EXCLUDED.description,
  note_category_code = EXCLUDED.note_category_code,
  bespoke_surcharge = EXCLUDED.bespoke_surcharge,
  liquid_color = EXCLUDED.liquid_color,
  is_bespoke_active = EXCLUDED.is_bespoke_active;

INSERT INTO public.products (slug, name, tagline, description, gender, longevity, sillage, is_featured, is_active)
SELECT v.slug, v.name, v.tagline, v.description, v.gender, v.longevity, v.sillage, v.is_featured, v.is_active
FROM (
  VALUES
    ('sello-cendana', 'Sello Cendana', 'Kehangatan damar dan kayu cendana sakral berstempel lilin merah', 'Sello Cendana merajut kemewahan kayu cendana Jawa, kapulaga liar, dan kelembutan violet leaf yang ditutup dengan kemegahan resin kemenyan alami. Diracik tangan untuk mereka yang menatap dunia dengan ketenangan sakral.', 'UNISEX', '8-12 Jam', 'Moderate to Strong', true, true),
    ('noir-mystique', 'Noir Mystique', 'Misteri malam pekat dalam hembusan oud dan nilam basah', 'Wewangian oriental gelap yang memikat indra. Dibuka dengan lada hitam tajam, melarut ke dalam kemewahan smoky leather, dan berakar pada kemurnian oud Kalimantan serta nilam tua.', 'UNISEX', '10-14 Jam', 'Enormous', true, true),
    ('priyayi-heritage', 'Priyayi Heritage', 'Aroma tembang macapat, tembakau manis, dan melati keraton', 'Sebuah penghormatan pada wibawa bangsawan Nusantara. Perpaduan daun tembakau kering, cengkeh Maluku, dan keanggunan melati putih yang diikat oleh kehangatan madu dan kayu jati tua.', 'MEN', '8-10 Jam', 'Moderate', false, true),
    ('akar-bumi', 'Akar Bumi', 'Kesegaran lumut hutan hujan dan vetiver tanah tropis', 'Napas alam liar setelah hujan lebat. Kesegaran lumut basah, vetiver akar wangi Garut, dan petrichor yang menenangkan jiwa, menyatu harmonis dengan sentuhan kayu cemara purba.', 'UNISEX', '6-8 Jam', 'Intimate to Moderate', false, true),
    ('crimson-amber', 'Crimson Amber', 'Kehangatan rempah pala Banda dan vanila Bourbon memikat', 'Pesona sensualitas hangat yang merona. Dibuka dengan kesegaran mandarin dan pala Banda, disambut kelopak mawar merah yang ranum, dan bersemayam dalam kelembutan vanila Bourbon serta amber emas.', 'WOMEN', '8-12 Jam', 'Strong', true, true),
    ('dharma-surya', 'Dharma Surya', 'Kilau matahari tropis, sedap malam, dan seduhan teh melati', 'Pancaran cahaya fajar khatulistiwa yang menghangatkan sukma. Keharuman sedap malam Jawa berpadu dengan segarnya jeruk purut dan aroma teh melati hangat yang abadi.', 'UNISEX', '7-9 Jam', 'Moderate', false, true)
) AS v(slug, name, tagline, description, gender, longevity, sillage, is_featured, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.products)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT p.id, v.name, v.size_ml, v.price, v.status, v.sku, v.display_order
FROM public.products p
JOIN (
  VALUES
    ('sello-cendana', '30ml', 30, 195000, 'IN_STOCK', 'FGR-SC-30', 1),
    ('sello-cendana', '50ml', 50, 295000, 'IN_STOCK', 'FGR-SC-50', 2),
    ('noir-mystique', '30ml', 30, 215000, 'IN_STOCK', 'FGR-NM-30', 1),
    ('noir-mystique', '50ml', 50, 325000, 'IN_STOCK', 'FGR-NM-50', 2),
    ('priyayi-heritage', '30ml', 30, 189000, 'IN_STOCK', 'FGR-PH-30', 1),
    ('priyayi-heritage', '50ml', 50, 289000, 'IN_STOCK', 'FGR-PH-50', 2),
    ('akar-bumi', '30ml', 30, 179000, 'IN_STOCK', 'FGR-AB-30', 1),
    ('akar-bumi', '50ml', 50, 269000, 'IN_STOCK', 'FGR-AB-50', 2),
    ('crimson-amber', '30ml', 30, 199000, 'IN_STOCK', 'FGR-CA-30', 1),
    ('crimson-amber', '50ml', 50, 299000, 'IN_STOCK', 'FGR-CA-50', 2),
    ('dharma-surya', '30ml', 30, 189000, 'IN_STOCK', 'FGR-DS-30', 1),
    ('dharma-surya', '50ml', 50, 289000, 'IN_STOCK', 'FGR-DS-50', 2)
) AS v(slug, name, size_ml, price, status, sku, display_order)
  ON v.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_variants pv WHERE pv.product_id = p.id
);

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, img.image_url, img.alt_text, img.display_order, img.is_primary
FROM public.products p
JOIN (
  VALUES
    ('sello-cendana', '/images/products/sello-cendana-01.webp', 'Sello Cendana Botol Utama', 1, true),
    ('sello-cendana', '/images/products/sello-cendana-02.webp', 'Sello Cendana Sudut Dekat', 2, false),
    ('sello-cendana', '/images/products/sello-cendana-03.webp', 'Sello Cendana Di Lemari Kayu', 3, false),
    ('noir-mystique', '/images/products/noir-mystique-01.webp', 'Noir Mystique Botol Utama', 1, true),
    ('noir-mystique', '/images/products/noir-mystique-02.webp', 'Noir Mystique Sudut Artistik', 2, false),
    ('priyayi-heritage', '/images/products/priyayi-heritage-01.webp', 'Priyayi Heritage Botol Utama', 1, true),
    ('priyayi-heritage', '/images/products/priyayi-heritage-02.webp', 'Priyayi Heritage Pada Kayu Alami', 2, false),
    ('akar-bumi', '/images/products/akar-bumi-01.webp', 'Akar Bumi Botol Utama', 1, true),
    ('akar-bumi', '/images/products/akar-bumi-02.webp', 'Akar Bumi Flat Lay', 2, false),
    ('crimson-amber', '/images/products/crimson-amber-01.webp', 'Crimson Amber Botol Utama', 1, true),
    ('crimson-amber', '/images/products/crimson-amber-02.webp', 'Crimson Amber Pada Latar Merah', 2, false),
    ('dharma-surya', '/images/products/dharma-surya-01.webp', 'Dharma Surya Botol Utama', 1, true),
    ('dharma-surya', '/images/products/dharma-surya-02.webp', 'Dharma Surya Sudut Cerah', 2, false)
) AS img(slug, image_url, alt_text, display_order, is_primary)
  ON img.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);

INSERT INTO public.bespoke_vessels (id, size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (1, 30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (2, 50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.journal_articles (
  slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs
)
SELECT j.slug, j.title, j.subtitle, j.excerpt, j.content, j.cover_image, j.category, j.author, j.reading_time, j.published_at::date, j.is_published, j.related_product_slugs
FROM (
  VALUES
    ('kemewahan-cendana-nusantara', 'Menyusuri Jejak Emas Cendana Nusantara', 'Dari hutan tropis Timor hingga distilasi aromatik berkelas dunia', 'Eksplorasi mendalam kayu cendana (Santalum album) sebagai jantung formulasi wewangian hangat dan meditatif yang menjadi identitas kemewahan oriental.', E'Kayu cendana bukan sekadar bahan baku wewangian; ia adalah simbol keabadian dan ketenangan spiritual yang telah mengakar dalam peradaban Nusantara selama ribuan tahun. Di kepulauan Nusa Tenggara, pohon cendana tumbuh di tanah kapur yang kering, menyerap mineral alami perlahan selama berpuluh-puluh tahun sebelum inti kayunya menghasilkan minyak atsiri bernilai emas.\n\nDalam seni haute parfumerie, distilasi uap dari inti kayu cendana menghasilkan aroma kayu yang lembut, kaya susu, dengan sentuhan hangat rempah yang tidak dapat direplikasi oleh senyawa sintetis mana pun. Ia berfungsi sebagai pengikat memori yang menetap berjam-jam di kulit, meluluhkan batas antara aroma tubuh dan aroma alamiah semesta.\n\nPada karya Santal Royal dan Sello Cendana, kami menggabungkan minyak cendana Nusantara ini dengan kapulaga Jawa dan damar amber putih, menciptakan siluet aroma yang anggun, intim, dan bersahaja.', '/images/products/sello-cendana-01.webp', 'PROVENANCE', 'Dewan Kurator Aroma FGR', '4 min baca', '2026-02-10', true, ARRAY['santal-royal', 'sello-cendana']),
    ('arsitektur-piramida-wewangian', 'Membedah Arsitektur Piramida Wewangian', 'Panduan memahami transisi Top, Heart, dan Base notes pada kulit Anda', 'Mengapa sebuah parfum dapat berubah aroma setelah 30 menit pemakaian? Pelajari mekanisme volatilitas molekul aromatik dan evolusi piramida olfaktori.', E'Satu semprotan parfum bukanlah sensasi statis, melainkan sebuah simfoni tiga babak yang berevolusi seiring waktu dan panas tubuh Anda. Struktur ini dikenal sebagai piramida wewangian (olfactive pyramid), sebuah kerangka arsitektural yang dirancang oleh perfumer berdasarkan tingkat penguapan molekul minyak esensial.\n\nBabak pertama adalah Top Notes — nada pembuka yang meledak segar seperti sitrus, bergamot, atau herbal ringan. Molekulnya kecil dan menguap dalam 15 hingga 30 menit pertama untuk memberi sambutan yang memikat. Di baliknya tersembunyi Heart Notes, jiwa sejati dari wewangian yang merekah dari bunga, rempah, atau daun aromatik, bertahan selama 2 hingga 4 jam berikutnya.\n\nPuncaknya berlabuh pada Base Notes — fondasi damar, oud, kayu, dan amber yang molekulnya berat dan lambat terlepas. Inilah impresi abadi yang tertinggal pada syal, kemeja, dan ingatan orang-orang yang Anda temui sepanjang hari.', '/images/products/noir-mystique-01.webp', 'OLFACTIVE_GUIDE', 'Master Perfumer FGR', '5 min baca', '2026-02-28', true, ARRAY['noir-mystique', 'velvet-rose']),
    ('seni-ritual-aplikasi-parfum', 'Seni dan Ritual Pemakaian Parfum Berdaya Tahan Lama', 'Teknik aplikasi titik nadi, hidrasi kulit, dan manajemen sillage', 'Menghidupkan aroma bukan hanya soal seberapa banyak Anda menyemprotkannya. Temukan ritual harian para penikmat parfum untuk proyeksi sillage yang elegan.', E'Kemewahan wewangian haute parfumerie ditentukan bukan oleh kerasnya suara aroma yang dipancarkan, melainkan oleh kehalusan jejak sillage yang ditinggalkan di udara saat Anda melangkah. Keahlian mengenakan parfum adalah seni menciptakan aura pribadi yang hanya terungkap dalam jarak intim.\n\nKunci utama ketahanan wewangian bertumpu pada kelembapan kulit. Minyak esensial membutuhkan lipid alami untuk mengikat molekul wewangian; kulit yang kering akan menyerap dan menguapkan aroma lebih cepat. Mengaplikasikan pelembap tanpa aroma sebelum menyemprotkan parfum pada titik nadi — pergelangan tangan, lekuk leher, dan belakang telinga — akan memperpanjang umur wewangian hingga dua kali lipat.\n\nHindari menggosok kedua pergelangan tangan setelah menyemprot. Gesekan menghasilkan panas berlebih yang memecah molekul halus top notes, mengacaukan transisi alami formula yang telah diracik dengan presisi oleh sang perfumer.', '/images/products/crimson-amber-01.webp', 'RITUAL', 'Atelier Fragrance Specialist', '3 min baca', '2026-03-05', true, ARRAY['dharma-surya', 'akar-bumi']),
    ('memilih-edp-vs-extrait', 'Eau de Parfum atau Extrait? Memahami Konsentrasi Aroma', 'Panduan memilih kepadatan minyak esensial sesuai ritme keseharian Anda', 'Memahami perbedaan struktur Eau de Parfum (20%) dan Extrait de Parfum (35%) dalam proyeksi udara, daya tahan di kulit, dan karakter keintiman wewangian.', E'Saat memilih botol parfum pertama atau merancang formula privat di atelier FGR Parfums, istilah Eau de Parfum dan Extrait de Parfum sering menjadi pertanyaan paling awal. Perbedaan keduanya bukan semata soal harga atau intensitas semprotan, melainkan proporsi konsentrasi minyak esensial murni yang dilarutkan dalam pelarut berkelas tinggi.\n\nEau de Parfum dengan kepadatan sekitar 20% menawarkan proyeksi udara yang lapang dan segar. Karakter volatilitasnya terasa seimbang untuk penggunaan sepanjang hari kerja maupun aktivitas di ruang terbuka, bertahan anggun sekitar 6 hingga 8 jam pada kulit lembap.\n\nSementara itu, Extrait de Parfum berada pada puncak keahlian haute parfumerie dengan konsentrasi 35%. Kandungan minyak aromatik yang lebih pekat membuat aroma menempel lebih intim di kulit, bertransisi lebih perlahan dari top notes ke base notes, dan meninggalkan jejak keharuman melebihi 12 jam.', '/images/products/dharma-surya-01.webp', 'OLFACTIVE_GUIDE', 'Dewan Kurator Aroma FGR', '4 min baca', '2026-03-02', true, ARRAY['dharma-surya', 'noir-mystique'])
) AS j(slug, title, subtitle, excerpt, content, cover_image, category, author, reading_time, published_at, is_published, related_product_slugs)
WHERE NOT EXISTS (SELECT 1 FROM public.journal_articles)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.hero_acts (
  id, eyebrow_en, eyebrow_id, title_en, title_id, spec_en, spec_id,
  body_en, body_id, primary_cta_label_en, primary_cta_label_id, primary_cta_href,
  secondary_cta_label_en, secondary_cta_label_id, secondary_cta_href,
  pyramid_rows_en, pyramid_rows_id
)
VALUES
  (
    1, '', '', 'Scents that hold memory.', 'Wangi yang menyimpan ingatan.', '', '',
    'FGR Parfums crafts fragrances from quiet Indonesian moments worth keeping. Each bottle preserves one enduring memory.',
    'FGR Parfums meracik wewangian dari momen-momen kecil Nusantara yang ingin kita simpan. Setiap botol membawa satu memori abadi.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog', '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    2, 'Memory Line 01', 'Memory Line 01', 'After Sunrise', 'After Sunrise',
    'Eau de Parfum, 50 ml', 'Eau de Parfum, 50 ml',
    'One morning in the blue hour, from crisp air before sunrise to lingering warmth that settles into skin.',
    'Satu pagi di blue hour, dari udara dingin sebelum matahari muncul sampai hangat yang menetap di kulit.',
    'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog', '', '', '',
    '[]'::jsonb, '[]'::jsonb
  ),
  (
    3, '', '', 'From chilled citrus to warm musk.', 'Dari citrus dingin sampai musk.', '', '',
    '', '', 'Explore Full Collection', 'Jelajahi Seluruh Koleksi', '/catalog',
    'Trace the Scent Journey', 'Lihat Perjalanan Wanginya', '/journal',
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb,
    '[{"level":"Top","notes":"Frosted Citrus, Bergamot"},{"level":"Heart","notes":"White Floral, Rose Petal"},{"level":"Base","notes":"Sandalwood, Tonka Bean, Musk"}]'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.highlight_slots (
  id, product_id, journal_id, is_enabled,
  chapter_badge_en, chapter_badge_id, tagline_en, tagline_id, story_prose_en, story_prose_id
)
SELECT
  s.id,
  (SELECT p.id FROM public.products p WHERE p.slug = s.product_slug LIMIT 1),
  (SELECT j.id FROM public.journal_articles j WHERE j.slug = s.journal_slug LIMIT 1),
  EXISTS (SELECT 1 FROM public.products p WHERE p.slug = s.product_slug),
  s.chapter_badge_en, s.chapter_badge_id, s.tagline_en, s.tagline_id, s.story_prose_en, s.story_prose_id
FROM (
  VALUES
    (
      1, 'sello-cendana', 'kemewahan-cendana-nusantara',
      'CHAPTER ONE · MEMORY 01', 'BABAK SATU · CHAPTER ONE',
      'Sacred stillness before the world awakens.',
      'Keheningan sakral sebelum dunia terjaga.',
      'A cool morning slowly warming along the pulse. Resinous calm and sacred sandalwood meet wild cardamom — a serene companion crafted to carry through the day.',
      'Sejuknya pagi yang pelan-pelan merayap hangat. Kehangatan damar dan kayu cendana sakral berpadu dengan kapulaga liar, sebuah awal yang tenang untuk dibawa sepanjang hari.'
    ),
    (
      2, 'noir-mystique', 'arsitektur-piramida-wewangian',
      'CHAPTER TWO · MEMORY 02', 'BABAK DUA · CHAPTER TWO',
      'Midnight enigma wrapped in dark oud and aged patchouli.',
      'Misteri malam pekat dalam hembusan oud dan nilam tua.',
      'When dim passageways unfold into the evening stillness. Sharp black pepper melts into smoky leather and Kalimantan oud resting close against bare skin.',
      'Ketika pintu masuk membuka lorong malam temaram. Aroma lada hitam tajam melarut ke dalam kemewahan kulit berasap dan oud Kalimantan yang tinggal dekat di kulit.'
    ),
    (
      3, 'crimson-amber', 'seni-ritual-aplikasi-parfum',
      'CHAPTER THREE · MEMORY 03', 'BABAK TIGA · CHAPTER THREE',
      'Dewy damask rose held in velvety ambergris.',
      'Sentuhan mawar damask dalam pelukan ambergris beludru.',
      'A glistening rose petal caught in twilight calm. Graceful floral presence softened by saffron and warm ambergris leaves an unforgettable silken trail.',
      'Satu gigitan kelopak mawar basah di tengah hening senja. Kelembutan bunga yang anggun, melunak oleh safron dan ambergris hangat, menciptakan jejak yang tak terlupakan.'
    ),
    (
      4, 'priyayi-heritage', 'kemewahan-cendana-nusantara',
      'CHAPTER FOUR · MEMORY 04', 'BABAK EMPAT · CHAPTER FOUR',
      'Sweet nostalgia of wild honey and heirloom Javanese tobacco.',
      'Nostalgia manis madu dan tembakau bangsawan Jawa.',
      'A study steeped in seasoned Javanese teakwood. Cured Virginia leaf meets wild forest honey and Javanese vanilla for composed, understated authority.',
      'Aroma ruang kerja berkayu jati tua. Asap tembakau Virginia berpadu madu hutan liar dan vanila Jawa, menghadirkan wibawa yang tenang dan bersahaja.'
    )
) AS s(
  id, product_slug, journal_slug,
  chapter_badge_en, chapter_badge_id, tagline_en, tagline_id, story_prose_en, story_prose_id
)
WHERE NOT EXISTS (SELECT 1 FROM public.highlight_slots)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.olfactory_guide_settings (
  id, eyebrow_en, eyebrow_id, heading_en, heading_id, body_en, body_id,
  cta_label_en, cta_label_id, cta_href,
  slot_1_article_id, slot_2_article_id, slot_3_article_id
)
SELECT
  1,
  'Olfactory Guide',
  'Panduan Olfaktori',
  'New to fine perfumery?',
  'Baru mengenal dunia parfum?',
  'Explore the difference between Eau de Parfum & Extrait, the fragrance pyramid structure, and the art of choosing a signature scent that melts seamlessly into your skin.',
  'Pelajari perbedaan Eau de Parfum & Extrait, struktur piramida aroma, serta seni memilih wangi yang paling menyatu dengan kulitmu.',
  'Open Fragrance Guide',
  'Buka Panduan Parfum',
  '/journal',
  (SELECT id FROM public.journal_articles WHERE slug = 'memilih-edp-vs-extrait' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'arsitektur-piramida-wewangian' LIMIT 1),
  (SELECT id FROM public.journal_articles WHERE slug = 'seni-ritual-aplikasi-parfum' LIMIT 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.editorial_teasers_settings (
  id, featured_article_id,
  journal_eyebrow_en, journal_eyebrow_id,
  journal_fallback_title_en, journal_fallback_title_id,
  journal_fallback_excerpt_en, journal_fallback_excerpt_id,
  journal_cta_label_en, journal_cta_label_id, journal_cta_href,
  bespoke_eyebrow_en, bespoke_eyebrow_id,
  bespoke_title_en, bespoke_title_id,
  bespoke_body_en, bespoke_body_id,
  bespoke_cta_label_en, bespoke_cta_label_id, bespoke_cta_href
)
SELECT
  1,
  NULL,
  'Olfactory Journal',
  'Jurnal Olfaktori',
  'Botanical Stories of the Archipelago',
  'Narasi Bahan Mentah Nusantara',
  'Deep explorations into heirloom sandalwood sourcing, aged patchouli maceration, and the architecture of scent pyramids.',
  'Eksplorasi mendalam mengenai asal-usul kayu cendana, maserasi minyak nilam, dan panduan piramida wewangian.',
  'Open journal archive',
  'Buka arsip jurnal',
  '/journal',
  'Private Atelier',
  'Layanan Privat',
  'Bespoke Perfumery',
  'Bespoke Perfumery',
  'Collaborate directly with our master perfumers to compose an original, small-batch signature scent crafted exclusively for you.',
  'Konsultasi eksklusif bersama master perfumer kami untuk merancang formula aroma pribadi yang diciptakan khusus hanya untuk Anda.',
  'Explore bespoke service',
  'Pelajari layanan bespoke',
  '/bespoke'
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.store_checkout_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- ==============================================================================
-- INITIAL SUPERADMIN PROMOTION (Create first user in Authentication -> Users,
-- then run this SQL once to grant superadmin privileges):
--
-- UPDATE auth.users
-- SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role":"superadmin"}'::jsonb
-- WHERE email = 'your-superadmin@example.com';
-- ==============================================================================
