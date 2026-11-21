CREATE TABLE IF NOT EXISTS public.journal_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('PROVENANCE', 'OLFACTIVE_GUIDE', 'RITUAL', 'CRAFT')),
  author TEXT NOT NULL DEFAULT 'Dewan Kurator Aroma FRG',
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

CREATE TRIGGER trg_journal_articles_updated_at
  BEFORE UPDATE ON public.journal_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.journal_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public articles are viewable by everyone"
  ON public.journal_articles FOR SELECT
  USING (is_published = true);

CREATE POLICY "Admins can manage all articles"
  ON public.journal_articles FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
