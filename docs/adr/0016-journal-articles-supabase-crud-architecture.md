# ADR 0016: Journal Articles Supabase PostgreSQL & Integrated Admin CRUD Architecture

- **Status:** Accepted
- **Date:** 2026-11-22
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0002, ADR-0007, ADR-0012, ADR-0015

---

## 1. Context & Business Problem

The fragrance journal (`/journal` and `/journal/[slug]`) acts as a primary brand authority, provenance storytelling, and soft-conversion engine for FGR Parfums. It educates discerning fragrance connoisseurs on Indonesian raw materials (Santalum album from Timor, Patchouli from Aceh), olfactive pyramid architecture, and wearing rituals, while linking readers directly to related catalog fragrances.

Currently, the journal subsystem is hardcoded in memory via static fixtures (`src/lib/mock-journal.ts`), presenting three operational and business bottlenecks:
1. **Zero Content Autonomy**: Brand curators cannot publish new seasonal essays, edit fragrance recommendations, or correct typos without developer intervention and git code deployments.
2. **Disconnected Admin Experience**: The admin dashboard (`/admin`) exclusively manages product availability and catalog details, leaving content marketing decoupled from the operational back-office.
3. **Static Limitations**: Content cannot be drafted, scheduled, or toggled (`DRAFT` vs `PUBLISHED`) dynamically based on marketing campaigns or inventory status.

### Technical & Operational Constraints
- **Zero Heavy CMS Dependencies**: Must not introduce third-party hosted headless CMS subscriptions (Contentful, Sanity) or external rich-text runtimes that bloat bundles or create external failure modes.
- **Architectural Symmetry with Catalog (ADR-0001)**: Must reuse existing Supabase PostgreSQL, Supabase Auth, and Supabase Storage primitives with identical developer experience and offline mock resilience.
- **Strict File Invariants**: All form coordinators and pages must remain strictly under 250 LOC using the Strangler Pattern and modular subcomponents.
- **Security & Authorization**: Row Level Security (RLS) must enforce public read-only access for published articles, while write mutations require authenticated admin credentials.

---

## 2. Options Considered

### Option 1 (Selected): Supabase PostgreSQL Table & Integrated Admin Subsystem (Catalog Twin Pattern)
Create a dedicated `public.journal_articles` table in Supabase PostgreSQL with RLS, matching the architectural patterns of the catalog system (`ADR-0001`).
- **Data Model**: Stores core editorial metadata (`id`, `slug`, `title`, `subtitle`, `excerpt`, `content` as text paragraphs or markdown, `cover_image`, `category`, `author`, `reading_time`, `published_at`, `is_published`, `related_product_slugs`).
- **Admin UI**: Integrates into `/admin` with tabbed navigation (Catalog vs Journal), a journal index table (`/admin/journal`), creation form (`/admin/journal/new`), and edit form (`/admin/journal/[id]/edit`).
- **Offline / Local Dev Resilience**: Reads from Supabase when configured; gracefully falls back to `MOCK_JOURNAL_ARTICLES` in development or when offline.
- **Media**: Uploads article cover images directly to Supabase Storage bucket (`journal-images` or shared `catalog-images`) using the established presigned/authenticated upload pattern.

### Option 2: Git-Based Markdown / MDX Content Collection
Store essays as local `.md` or `.mdx` files under `content/journal/*.md` in the repository, parsed at build time via frontmatter parsers.
- *Trade-offs*:
  - *Pros*: Zero database tables, zero Supabase API quota usage, full git revision history for every edit.
  - *Cons*: Publishing or editing an essay requires a git commit and CI/CD redeployment; non-technical brand operators cannot publish directly from their phone or browser.

### Option 3: External Headless CMS Integration (Sanity / Contentful)
Delegate editorial content to a dedicated cloud headless CMS platform via external GraphQL/REST APIs.
- *Trade-offs*:
  - *Pros*: Out-of-the-box WYSIWYG editor and complex image cropping pipelines.
  - *Cons*: Introduces vendor lock-in, recurring SaaS subscription costs, third-party network latency, and breaks our self-contained repository invariant.

---

## 3. Deep Trade-Off Matrix

| Evaluation Criteria | Option 1: Supabase Native CRUD [WINNER] | Option 2: Git Markdown | Option 3: External Headless CMS |
| :--- | :--- | :--- | :--- |
| **Business & Operational Autonomy** | **High (Instant web admin publish)** | Very Low (Requires git commit) | High (Third-party web CMS) |
| **Architectural Consistency** | **Identical to Catalog (Postgres + RLS)** | Divergent (Static files) | Disjoint (External API/SaaS) |
| **Developer Complexity & Overhead** | **Low (Reuses existing patterns)** | Low (Build-time parser) | High (External SDK & webhooks) |
| **Offline & Local Dev Resilience** | **Full (Mock fallback intact)** | Full (Local files) | Poor (Requires live API key) |
| **Long-Term Operational Cost** | **Zero additional cost** | Zero additional cost | Subscription / usage billing |

---

## 4. Decision: Option 1 — Supabase PostgreSQL Table & Integrated Admin Subsystem

We adopt Option 1. The fragrance journal is transitioned from static mock data into a fully dynamic Supabase PostgreSQL-backed editorial engine, manageable via `/admin`.

### 4.1 Structural & Technical Contracts

1. **Database Schema (`public.journal_articles`)**:
   - `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`
   - `slug TEXT UNIQUE NOT NULL`
   - `title TEXT NOT NULL`
   - `subtitle TEXT`
   - `excerpt TEXT NOT NULL`
   - `content TEXT NOT NULL` (stored as multi-paragraph text or markdown; parsed to `string[]` by mapper)
   - `cover_image TEXT NOT NULL`
   - `category TEXT NOT NULL CHECK (category IN ('PROVENANCE', 'OLFACTIVE_GUIDE', 'RITUAL', 'CRAFT'))`
   - `author TEXT NOT NULL DEFAULT 'Dewan Kurator Aroma FGR'`
   - `reading_time TEXT NOT NULL DEFAULT '4 min baca'`
   - `published_at DATE NOT NULL DEFAULT CURRENT_DATE`
   - `is_published BOOLEAN NOT NULL DEFAULT true`
   - `related_product_slugs TEXT[] DEFAULT '{}'`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`

2. **Security & Row Level Security (RLS)**:
   - `ALTER TABLE public.journal_articles ENABLE ROW LEVEL SECURITY;`
   - **Public Read Policy**: `FOR SELECT USING (is_published = true);`
   - **Admin Read/Write Policy**: `FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');`

3. **Data Access Layer (`src/lib/journal.ts`)**:
   - `getAllArticles()` queries Supabase when configured with fallback to `MOCK_JOURNAL_ARTICLES`.
   - `getArticleBySlug(slug)` queries single record with fallback to `MOCK_JOURNAL_ARTICLES`.
   - Admin functions: `saveArticle(article)` and `deleteArticle(id)` for CRUD mutations.

4. **Admin UI Architecture**:
   - Navigation: Top-level tabs in `/admin` header (`Katalog` / `Jurnal` — simplified from `Jurnal & Esai` / `Journal & Essays` in `6b6abd6`).
   - Journal Coordinator: `src/components/admin/journal/JournalTable.tsx` (< 200 LOC).
   - Form Coordinator: `src/components/admin/journal/JournalFormCoordinator.tsx` (< 200 LOC) split into modular field slices (`BasicInfoFields`, `ContentEditorFields`, `CoverImageFields`).
   - Editorial Content Input UX Invariant: The editorial textarea is labeled `"Naskah Narasi Artikel"` / `"Article Body Copy"` (originally `"Naskah Narasi Esai"`, unified across storefront & backoffice in `6b6abd6`) and utilizes evocative, progressive narrative prompts (origin/philosophy -> craft/character -> ritual/lasting impression) as placeholder blocks without mechanical "paragraf..." phrasing. This reinforces artisanal perfumery editorial guidance while preserving clean double-newline (`\n\n`) separation for drop-cap styling.
   - Form Submission Lifecycle Invariant: Form submission uses explicit `isSaving` state with native `pageshow` (`event.persisted`) lifecycle observer and cleanup. This prevents loading state deadlock when navigating back via browser history (bfcache / Next.js client router cache), guaranteeing buttons never freeze in a "Menyimpan..." state upon return.

---

## 5. Failure & Edge-Case Behavior

| Failure Mode | System Behavior |
| :--- | :--- |
| Supabase offline / connection timeout | Seamlessly falls back to `MOCK_JOURNAL_ARTICLES` in read operations without throwing 500 error. |
| Duplicate slug creation attempt | Form validator checks slug uniqueness before insert; returns clear inline alert if slug is already taken. |
| Cover image upload failure | Form preserves all text fields in local state; allows retry or manual URL entry. |
| Draft article accessed via public URL | Public RLS blocks draft retrieval; Next.js returns standard 404 for non-admin users. |
| Browser back navigation after successful save | Native `pageshow` listener detects BFCache restoration (`event.persisted === true`) and forces `isSaving` to false; button returns to idle "Simpan Perubahan" state instead of freezing in "Menyimpan...". |

---

## 6. Consequences

### 6.1 Positive Consequences
- **Direct Operational Autonomy**: Brand curators can independently publish, update, and categorize fragrance stories.
- **Architectural Symmetry**: Reuses established Supabase client, RLS paradigms, and mock fallback patterns from ADR-0001.
- **Zero Third-Party Cost**: Completely hosted within existing PostgreSQL infrastructure.

### 6.2 Accepted Trade-Offs
- Content formatting is kept to clean multi-paragraph text / lightweight markdown rather than a full WYSIWYG block editor, prioritizing bundle size and file-length invariants (<250 LOC).



