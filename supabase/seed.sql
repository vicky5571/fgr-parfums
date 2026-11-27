-- ==============================================================================
-- Seed Data: supabase/seed.sql
-- Description: Signature initial perfumes, notes, and variants for FRG Parfume
-- ==============================================================================

-- 1. Insert Fragrance Notes
INSERT INTO public.fragrance_notes (name) VALUES
  ('Cardamom'),
  ('Papyrus'),
  ('Iris'),
  ('Violet'),
  ('Ambrox'),
  ('Sandalwood'),
  ('Cedarwood'),
  ('Leather'),
  ('Bergamot'),
  ('Pink Pepper'),
  ('Damask Rose'),
  ('Taif Rose'),
  ('Oud'),
  ('Amber'),
  ('Vanilla'),
  ('Lemon'),
  ('Grapefruit'),
  ('Sea Salt'),
  ('Sage'),
  ('Vetiver'),
  ('White Musk'),
  ('Saffron'),
  ('Patchouli'),
  ('Incense')
ON CONFLICT (name) DO NOTHING;

-- 2. Insert Products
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

-- 3. Insert Product Variants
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

-- 4. Link Product Notes (Pivot: product_notes)
-- Helper function or direct inserts
INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'TOP'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'santal-royal' AND n.name IN ('Cardamom', 'Papyrus')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'MIDDLE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'santal-royal' AND n.name IN ('Iris', 'Violet', 'Ambrox')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'BASE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'santal-royal' AND n.name IN ('Sandalwood', 'Cedarwood', 'Leather')
ON CONFLICT DO NOTHING;

-- Velvet Rose Notes
INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'TOP'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'velvet-rose' AND n.name IN ('Bergamot', 'Pink Pepper')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'MIDDLE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'velvet-rose' AND n.name IN ('Damask Rose', 'Taif Rose', 'Oud')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'BASE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'velvet-rose' AND n.name IN ('Amber', 'Vanilla')
ON CONFLICT DO NOTHING;

-- Citrus Mirage Notes
INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'TOP'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'citrus-mirage' AND n.name IN ('Lemon', 'Grapefruit')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'MIDDLE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'citrus-mirage' AND n.name IN ('Sea Salt', 'Sage')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'BASE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'citrus-mirage' AND n.name IN ('Vetiver', 'White Musk')
ON CONFLICT DO NOTHING;

-- Noir Elixir Notes
INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'TOP'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'noir-elixir' AND n.name IN ('Saffron', 'Incense')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'MIDDLE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'noir-elixir' AND n.name IN ('Oud', 'Leather')
ON CONFLICT DO NOTHING;

INSERT INTO public.product_notes (product_id, note_id, note_type)
SELECT p.id, n.id, 'BASE'
FROM public.products p, public.fragrance_notes n
WHERE p.slug = 'noir-elixir' AND n.name IN ('Patchouli', 'Amber')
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
INSERT INTO public.bespoke_vessels (size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (size_ml) DO NOTHING;

-- 7. Seed Fixed Note Categories
INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;
