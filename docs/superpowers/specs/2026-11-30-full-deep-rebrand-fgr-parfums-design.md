# Specification: Full Deep Rebrand to FGR Parfums Across Codebase, Internal Identifiers & Documentation

- **Date:** 2026-11-30
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0048](../../adr/0048-full-deep-rebrand-to-fgr-parfums.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary & Exact Replacement Matrix

Under [ADR-0048](../../adr/0048-full-deep-rebrand-to-fgr-parfums.md) (**Option 2: Zero-Legacy Deep Hard Cutover**), every customer-visible label, SEO tag, asset path, internal storage/cookie/event identifier, package name, test assertion, seed file, and repository document transitions cleanly from **`FRG Parfume` / `FRG` / `frg_*`** to **`FGR Parfums` / `FGR` / `fgr_*`** in a single atomic cutover matching the existing [frg-logo.webp](../../../public/images/brand/frg-logo.webp) visual graphic.

### 1.1 Deterministic String & Identifier Transformation Order
Order matters (longer, case-sensitive tokens MUST apply before generic short tokens so plural `FGR Parfums` and suffixes never double-transform):

| Category | Legacy Token | Target Replacement | Scope |
| :--- | :--- | :--- | :--- |
| **Upper Wordmark / Ticker** | `FRG PARFUME` | `FGR PARFUMS` | Navbar wordmark, `common.ts` ticker, `admin-hero.ts` |
| **Full Brand Name (En/Id)** | `FRG Parfume Official` / `FRG Parfume` | `FGR Parfums Official` / `FGR Parfums` | `<Metadata>`, `whatsapp.ts`, `HOME_DICTIONARY`, journals, WhatsApp footnotes, `hero_acts`, `admin-catalog.ts` |
| **Backoffice Titles** | `FRG BACKOFFICE` / `FRG Backoffice` | `FGR BACKOFFICE` / `FGR Backoffice` | `src/app/admin/layout.tsx`, admin route metadata, `common.ts` |
| **Author & Collector Strings** | `Dewan Kurator Aroma FRG`, `Master Perfumer FRG`, `FRG Scent Curatorial Board`, `FRG Collector`, `Kolektor FRG` | `Dewan Kurator Aroma FGR`, `Master Perfumer FGR`, `FGR Scent Curatorial Board`, `FGR Collector`, `Kolektor FGR` | `journal*`, `auth.ts`, `admin-journal.ts`, SQL |
| **Fallback / Badge Acronyms** | `FRG` (UI span), `FRG-` SKUs | `FGR`, `FGR-` | `ProductCard.tsx`, `CartItemList.tsx`, `CatalogTable.tsx`, `admin-forms.ts`, `mock-data.ts`, SQL |
| **Email & Example URLs** | `frgparfume.com`, `frg.vercel.app` | `fgrparfums.com`, `fgr.vercel.app` | Offline seed users (`users-data.ts`), `auth.ts`, `admin-users.ts`, tests |
| **Browser `localStorage` Keys** | `frg_lang`, `frg_theme`, `frg_perfume_cart_v1`, `frg_perfume_recipient_v1` | `fgr_lang`, `fgr_theme`, `fgr_perfums_cart_v1`, `fgr_perfums_recipient_v1` | `src/types/i18n.ts`, `layout.tsx`, `ThemeSwitcher.tsx`, `cart-store.ts`, `recipient-store.ts`, tests |
| **HTTP Cookies & DOM Event** | `frg_admin_session`, `frg_auth_role`, `frg_admin_role`, `frg_admin_email`, `frg_ui_role`, `frg_recovery_flow`, `frg-auth-changed` | `fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`, `fgr-auth-changed` | `middleware.ts`, `actions/auth.ts`, `auth/callback/route.ts`, `reset-password/page.tsx`, `users-data.ts`, `auth-state.ts`, auth UI listeners |
| **Asset & Package Names** | `frg-logo.webp`, `"name": "frg-parfume"` | `fgr-logo.webp`, `"name": "fgr-parfums"` | `public/images/brand/`, `Header.tsx`, `package.json`, `package-lock.json` (`name` keys only) |

---

## 2. Database Migration & Seed Contracts (`supabase/`)

### 2.1 Immutable Applied Migrations Guard
Prior timestamped migration files (`20261122000001_create_journal_schema.sql`, `20261125000003_seed_edp_extrait_guide.sql`, `20261130000001_create_hero_acts.sql`) MUST remain unmodified on disk so previously executed Supabase migration history checksums never diverge.

### 2.2 Forward-Only Idempotent Migration (`supabase/migrations/20261130000002_rebrand_fgr_parfums.sql`)
```sql
BEGIN;

-- 1. Update schema column default on journal_articles
ALTER TABLE public.journal_articles
  ALTER COLUMN author SET DEFAULT 'Dewan Kurator Aroma FGR';

-- 2. Rebrand seeded Hero Acts copy safely (idempotent)
UPDATE public.hero_acts
SET
  title_en = replace(title_en, 'FRG Parfume', 'FGR Parfums'),
  title_id = replace(title_id, 'FRG Parfume', 'FGR Parfums'),
  body_en = replace(body_en, 'FRG Parfume', 'FGR Parfums'),
  body_id = replace(body_id, 'FRG Parfume', 'FGR Parfums')
WHERE title_en LIKE '%FRG Parfume%'
   OR title_id LIKE '%FRG Parfume%'
   OR body_en LIKE '%FRG Parfume%'
   OR body_id LIKE '%FRG Parfume%';

-- 3. Rebrand journal authors and essay prose cleanly
UPDATE public.journal_articles
SET
  author = CASE
    WHEN author = 'Dewan Kurator Aroma FRG' THEN 'Dewan Kurator Aroma FGR'
    WHEN author = 'Master Perfumer FRG' THEN 'Master Perfumer FGR'
    ELSE author
  END,
  content = replace(content, 'FRG Parfume', 'FGR Parfums'),
  excerpt = replace(excerpt, 'FRG Parfume', 'FGR Parfums')
WHERE author IN ('Dewan Kurator Aroma FRG', 'Master Perfumer FRG')
   OR content LIKE '%FRG Parfume%'
   OR excerpt LIKE '%FRG Parfume%';

-- 4. Rebrand FRG-* SKUs cleanly without colliding with any manually created FGR-* SKU
UPDATE public.product_variants pv
SET sku = regexp_replace(pv.sku, '^FRG-', 'FGR-')
WHERE pv.sku LIKE 'FRG-%'
  AND NOT EXISTS (
    SELECT 1
    FROM public.product_variants existing
    WHERE existing.sku = regexp_replace(pv.sku, '^FRG-', 'FGR-')
      AND existing.id <> pv.id
  );

-- 5. Rebrand seeded image alt text cleanly
UPDATE public.product_images
SET alt_text = replace(alt_text, 'FRG Parfume', 'FGR Parfums')
WHERE alt_text LIKE '%FRG Parfume%';

COMMIT;
```

### 2.3 Seed, Bootstrap & Env Parity
- Sync [seed.sql](../../../supabase/seed.sql) and [dashboard-bootstrap.sql](../../../supabase/dashboard-bootstrap.sql) so clean environments bootstrap directly with `FGR Parfums`, `FGR-*` SKUs, `Dewan Kurator Aroma FGR`, and `Master Perfumer FGR`.
- Update [.env.example](../../../.env.example) comment & `NEXT_PUBLIC_STORE_NAME="FGR Parfums"`.
- **Auth Integrity Invariant:** Live rows inside `auth.users` and `public.profiles` are **not** altered by `20261130000002` so active login credentials remain intact.

---

## 3. Atomic Application Cutover, Failure Recovery & Acceptance Criteria

### 3.1 Synchronized Cookie, Storage & Event Contract (`Atomic Same-PR Deployment`)
All producers and consumers of browser storage and session cookies MUST change atomically within the same commit/deployment:
1. **`src/app/layout.tsx` Pre-Paint `<script>`** MUST read `localStorage.getItem('fgr_theme')` and `localStorage.getItem('fgr_lang')` in lockstep with `ThemeSwitcher.tsx` and `src/types/i18n.ts` (`LANGUAGE_STORAGE_KEY = 'fgr_lang'`).
2. **Offline/Recovery Cookie Tuple** (`fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`) MUST change identically across `middleware.ts`, `actions/auth.ts`, `auth/callback/route.ts`, `reset-password/page.tsx`, `users-data.ts`, and `auth-state.ts` (`parseRoleFromCookieString`).
3. **Navbar Auth Broadcast Event** `'fgr-auth-changed'` MUST change identically across `LoginForm.tsx`, `ResetPasswordForm.tsx`, `AccountDashboardClient.tsx`, `AdminHeaderControls.tsx`, `AdminNavButton.tsx`, and `AccountNavButton.tsx`.
4. **Asset Rename** (`public/images/brand/frg-logo.webp` -> `public/images/brand/fgr-logo.webp`) MUST be paired cleanly with `<Image src="/images/brand/fgr-logo.webp" ... />` in `Header.tsx` (`git mv`) so zero 404 image requests occur during SSR/static builds.

### 3.2 Package, Lockfile & Test Integrity
- Edit **only** `"name": "fgr-parfums"` in `package.json` and top-level + `packages[""].name` in `package-lock.json`; never run un-scoped string replacement against `package-lock.json` integrity hashes (`sha512-...`).
- Update all `tests/*.test.ts` expectations (`tests/hero.test.ts` derives defaults dynamically from `HOME_DICTIONARY` via `buildDefaultHeroActs()`, `tests/whatsapp.test.ts`, `tests/bespoke.test.ts`, `tests/user-management.test.ts`, `tests/admin-auth.test.ts`, `tests/auth-flow.test.ts`, `tests/i18n.test.ts`).

### 3.3 Documentation Sweep (`docs/` & `CHANGELOG.md`)
- Update all brand mentions (`FRG Parfume` -> `FGR Parfums`, `FRG PARFUME` -> `FGR PARFUMS`, `FRG` -> `FGR`, `frg_*` -> `fgr_*`) across `docs/business-context.md`, `docs/architecture-system-invariants.md`, `docs/SESSION_STATE.md`, `docs/adr/*`, `docs/superpowers/*`, and `CHANGELOG.md`.
- Preserve exact disk filenames in cross-reference notes inside [ADR-0048](../../adr/0048-full-deep-rebrand-to-fgr-parfums.md) and immutable migration filenames (`20261122000001_create_journal_schema.sql`, `20261125000003_seed_edp_extrait_guide.sql`, `20261130000001_create_hero_acts.sql`) so documentation links remain valid.

### 3.4 Failure & Recovery Modes

| Risk / Failure Condition | Guard & Recovery Mode |
| :--- | :--- |
| **Partial storage/cookie key rename causing infinite auth redirect** | Mandatory single-PR cutover + unit coverage on `parseRoleFromCookieString('fgr_ui_role=...')` + grep gate verifying `0` stale `frg_` keys in `src/`. |
| **SKU `UNIQUE` conflict on `UPDATE public.product_variants`** | `WHERE sku LIKE 'FRG-%' AND NOT EXISTS (...)` skips conflicting rows instead of aborting transaction `23505`. |
| **`package-lock.json` integrity hash corruption** | Targeted JSON field edit only; validated via clean `npm run build:check`. |
| **Outdated local `.env.local` overriding `NEXT_PUBLIC_STORE_NAME`** | Spec explicitly records manual `.env.local` and Vercel env checklist item for operator verification. |

### 3.5 Acceptance Criteria
- [ ] `grep -rni "frg" src/ public/ tests/ package.json .env.example` returns **0** matches.
- [ ] `grep -rni "FRG Parfume" supabase/seed.sql supabase/dashboard-bootstrap.sql docs/ CHANGELOG.md` returns **0** unintended occurrences outside `ADR-0048`/rebrand traceability notes.
- [ ] Zero applied timestamped SQL migrations (`20261122000001`, `20261125000003`, `20261130000001`) edited on disk; `20261130000002_rebrand_fgr_parfums.sql` handles live SQL upgrades cleanly.
- [ ] `npm run drift:check`, `npm test`, `npm run build:check`, and `npx eslint` on modified files pass cleanly (`0` errors).

