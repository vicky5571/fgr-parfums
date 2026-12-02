-- Collector profile shipping defaults + saved bespoke formulas library (ADR-0060)
BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_address TEXT,
  ADD COLUMN IF NOT EXISTS default_shipping_notes TEXT;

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
  box_packaging TEXT NOT NULL DEFAULT 'RIGID_COFFRET' CHECK (box_packaging IN ('RIGID_COFFRET', 'MAHOGANY_WOOD')),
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

ALTER TABLE public.customer_bespoke_formulas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own saved bespoke formulas" ON public.customer_bespoke_formulas;
CREATE POLICY "Users manage own saved bespoke formulas"
  ON public.customer_bespoke_formulas
  FOR ALL
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

REVOKE ALL ON TABLE public.customer_bespoke_formulas FROM anon;
REVOKE ALL ON TABLE public.customer_bespoke_formulas FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.customer_bespoke_formulas TO authenticated;
GRANT ALL ON TABLE public.customer_bespoke_formulas TO service_role;

COMMIT;
