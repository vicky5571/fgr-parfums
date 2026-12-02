-- Isolated singleton store checkout & WhatsApp configuration (/admin/settings -> storefront)
BEGIN;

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

ALTER TABLE public.store_checkout_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public store checkout settings readable by everyone" ON public.store_checkout_settings;
CREATE POLICY "Public store checkout settings readable by everyone"
  ON public.store_checkout_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice inserts store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice inserts store checkout settings"
  ON public.store_checkout_settings FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates store checkout settings" ON public.store_checkout_settings;
CREATE POLICY "Backoffice updates store checkout settings"
  ON public.store_checkout_settings FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.store_checkout_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.store_checkout_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.store_checkout_settings TO authenticated;
GRANT ALL ON TABLE public.store_checkout_settings TO service_role;

INSERT INTO public.store_checkout_settings (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

COMMIT;
