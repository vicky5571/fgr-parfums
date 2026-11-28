-- ==============================================================================
-- Seed Data: supabase/seed.sql
-- Description: Signature initial perfumes, master notes, and variants for FRG Parfume
-- ==============================================================================

-- 1. Seed Fixed Note Categories (must exist before fragrance_notes FK insert)
INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

-- 2. Replace Master Fragrance Notes (Top / Heart / Base curated list)
DELETE FROM public.product_notes;
DELETE FROM public.fragrance_notes;

INSERT INTO public.fragrance_notes (
  name,
  olfactory_family,
  description,
  note_category_code,
  bespoke_surcharge,
  liquid_color,
  is_bespoke_active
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

-- 3. Insert Products
INSERT INTO public.products (slug, name, tagline, description, category, longevity, sillage, is_featured, is_active)
VALUES
  (
    'santal-royal',
    'Santal Royal',
    'Warm, Woody, and Timeless Elegance',
    'Komposisi wewangian mewah berkarakter kayu cendana Mysore berpadu dengan rempah hangat Cardamom dan kelembutan Iris. Menghadirkan aura kharismatik yang tenang namun membekas mendalam.',
    'UNISEX',
    '8-10 Jam',
    'Moderate to Strong',
    true,
    true
  ),
  (
    'velvet-rose',
    'Velvet Rose',
    'Sensual Dark Rose with Honeyed Amber',
    'Wewangian oriental floral yang menggoda. Membuka dengan kesegaran Bergamot cerah sebelum tenggelam ke dalam kelopak Damask Rose merah pekat dan sentuhan manis Ambergris & Vanilla bourbon.',
    'WOMEN',
    '7-9 Jam',
    'Intimate to Moderate',
    true,
    true
  ),
  (
    'citrus-mirage',
    'Citrus Mirage',
    'Crisp Mediterranean Sea Breeze',
    'Kesegaran citrus alami berpadu aroma garam laut dan dedaunan Sage aromatik. Pilihan sempurna untuk menemani aktivitas harian dengan kesegaran maskulin yang bersih dan membangkitkan energi.',
    'MEN',
    '6-8 Jam',
    'Moderate',
    false,
    true
  ),
  (
    'noir-elixir',
    'Noir Elixir',
    'Hypnotic Smoky Amber & Dark Saffron',
    'Edisi eksklusif wewangian malam. Menampilkan kepekatan resin Saffron hitam, kemewahan kayu Gaharu (Oud), dan aroma hangat Leather yang misterius dan memikat.',
    'UNISEX',
    '10-12 Jam',
    'Enormous',
    true,
    true
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Insert Product Variants
-- Santal Royal Variants
INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '30ml', 30, 189000, 'IN_STOCK', 'SR-30', 1 FROM public.products WHERE slug = 'santal-royal'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '50ml', 50, 279000, 'IN_STOCK', 'SR-50', 2 FROM public.products WHERE slug = 'santal-royal'
ON CONFLICT DO NOTHING;

-- Velvet Rose Variants
INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '30ml', 30, 199000, 'IN_STOCK', 'VR-30', 1 FROM public.products WHERE slug = 'velvet-rose'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '50ml', 50, 289000, 'IN_STOCK', 'VR-50', 2 FROM public.products WHERE slug = 'velvet-rose'
ON CONFLICT DO NOTHING;

-- Citrus Mirage Variants
INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '30ml', 30, 169000, 'IN_STOCK', 'CM-30', 1 FROM public.products WHERE slug = 'citrus-mirage'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '50ml', 50, 249000, 'OUT_OF_STOCK', 'CM-50', 2 FROM public.products WHERE slug = 'citrus-mirage'
ON CONFLICT DO NOTHING;

-- Noir Elixir Variants (Pre-Order)
INSERT INTO public.product_variants (product_id, name, size_ml, price, status, sku, display_order)
SELECT id, '50ml (Limited Batch)', 50, 349000, 'PRE_ORDER', 'NE-50', 1 FROM public.products WHERE slug = 'noir-elixir'
ON CONFLICT DO NOTHING;

-- 5. Insert Product Images
INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT id, '/images/products/santal-royal.svg', 'Santal Royal Perfume Bottle', 1, true
FROM public.products WHERE slug = 'santal-royal'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT id, '/images/products/velvet-rose.svg', 'Velvet Rose Perfume Bottle', 1, true
FROM public.products WHERE slug = 'velvet-rose'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT id, '/images/products/citrus-mirage.svg', 'Citrus Mirage Perfume Bottle', 1, true
FROM public.products WHERE slug = 'citrus-mirage'
ON CONFLICT DO NOTHING;

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT id, '/images/products/noir-elixir.svg', 'Noir Elixir Perfume Bottle', 1, true
FROM public.products WHERE slug = 'noir-elixir'
ON CONFLICT DO NOTHING;

-- 6. Seed Default Bespoke Vessels
INSERT INTO public.bespoke_vessels (id, size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (1, 30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (2, 50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (id) DO NOTHING;
