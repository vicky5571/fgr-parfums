-- Dedicated Bespoke Glass Vessel Availability & Base Pricing (ADR-0029)
BEGIN;

CREATE TABLE IF NOT EXISTS public.bespoke_vessels (
  size_ml SMALLINT PRIMARY KEY CHECK (size_ml IN (30, 50)),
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

ALTER TABLE public.bespoke_vessels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Public can read bespoke_vessels"
  ON public.bespoke_vessels FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can insert bespoke_vessels"
  ON public.bespoke_vessels FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins can update bespoke_vessels" ON public.bespoke_vessels;
CREATE POLICY "Admins can update bespoke_vessels"
  ON public.bespoke_vessels FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

INSERT INTO public.bespoke_vessels (size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (size_ml) DO NOTHING;

COMMIT;
