-- Promote numeric slot ID (1 = compact, 2 = standard atelier) as PK and unlock editable unique size_ml (ADR-0040)
BEGIN;

ALTER TABLE public.bespoke_vessels ADD COLUMN IF NOT EXISTS id SMALLINT;

UPDATE public.bespoke_vessels
SET id = CASE
  WHEN size_ml = 30 THEN 1
  WHEN size_ml = 50 THEN 2
  ELSE NULL
END
WHERE id IS NULL;

WITH ranked AS (
  SELECT size_ml, ROW_NUMBER() OVER (ORDER BY size_ml ASC) AS rn
  FROM public.bespoke_vessels
)
UPDATE public.bespoke_vessels v
SET id = LEAST(2, GREATEST(1, r.rn))::SMALLINT
FROM ranked r
WHERE v.size_ml = r.size_ml AND v.id IS NULL;

DO $$
DECLARE
  v_pk_name TEXT;
  v_pk_att TEXT;
  v_chk RECORD;
BEGIN
  SELECT con.conname, att.attname
  INTO v_pk_name, v_pk_att
  FROM pg_constraint con
  JOIN pg_class rel ON rel.oid = con.conrelid
  JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
  JOIN unnest(con.conkey) WITH ORDINALITY AS k(attnum, ord) ON true
  JOIN pg_attribute att ON att.attrelid = rel.oid AND att.attnum = k.attnum
  WHERE nsp.nspname = 'public'
    AND rel.relname = 'bespoke_vessels'
    AND con.contype = 'p'
  LIMIT 1;

  IF v_pk_name IS NOT NULL AND v_pk_att <> 'id' THEN
    EXECUTE format('ALTER TABLE public.bespoke_vessels DROP CONSTRAINT %I', v_pk_name);
  END IF;

  FOR v_chk IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public'
      AND rel.relname = 'bespoke_vessels'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) LIKE '%size_ml%'
      AND pg_get_constraintdef(con.oid) LIKE '%30%'
      AND pg_get_constraintdef(con.oid) LIKE '%50%'
  LOOP
    EXECUTE format('ALTER TABLE public.bespoke_vessels DROP CONSTRAINT %I', v_chk.conname);
  END LOOP;

  ALTER TABLE public.bespoke_vessels ALTER COLUMN id SET NOT NULL;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'bespoke_vessels' AND con.contype = 'p'
  ) THEN
    ALTER TABLE public.bespoke_vessels ADD PRIMARY KEY (id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'bespoke_vessels' AND con.conname = 'bespoke_vessels_id_check'
  ) THEN
    ALTER TABLE public.bespoke_vessels ADD CONSTRAINT bespoke_vessels_id_check CHECK (id IN (1, 2));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'bespoke_vessels' AND con.conname = 'bespoke_vessels_size_ml_key'
  ) THEN
    ALTER TABLE public.bespoke_vessels ADD CONSTRAINT bespoke_vessels_size_ml_key UNIQUE (size_ml);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
    WHERE nsp.nspname = 'public' AND rel.relname = 'bespoke_vessels' AND con.conname = 'bespoke_vessels_size_ml_range_check'
  ) THEN
    ALTER TABLE public.bespoke_vessels ADD CONSTRAINT bespoke_vessels_size_ml_range_check CHECK (size_ml >= 5 AND size_ml <= 500);
  END IF;
END $$;

INSERT INTO public.bespoke_vessels (id, size_ml, label, subtitle, is_available, price_edp, price_extrait)
VALUES
  (1, 30, '30ml', 'Travel Flacon', true, 219000, 249000),
  (2, 50, '50ml', 'Standard Atelier', true, 319000, 369000)
ON CONFLICT (id) DO NOTHING;

COMMIT;
