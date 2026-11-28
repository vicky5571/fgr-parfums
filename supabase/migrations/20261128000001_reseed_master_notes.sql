-- Clean reseed of curated master fragrance notes with TOP / HEART / BASE tier categories
-- Detaches and wipes all legacy notes before inserting the active curated 10-note catalog
BEGIN;

INSERT INTO public.note_categories (code, label, display_order)
VALUES
  ('ALL', 'All', 0),
  ('TOP', 'Top', 1),
  ('HEART', 'Heart', 2),
  ('BASE', 'Base', 3)
ON CONFLICT (code) DO NOTHING;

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

COMMIT;
