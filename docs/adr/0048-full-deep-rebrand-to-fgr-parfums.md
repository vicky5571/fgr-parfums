# ADR-0048: Full Deep Rebrand to FGR Parfums Across Codebase, Internal Identifiers & Documentation

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0008, ADR-0016, ADR-0041, ADR-0042, ADR-0043, ADR-0045, ADR-0046, ADR-0047

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

The platform was built under the working brand **`FRG Parfume`** across storefront typography, Next.js SEO `<Metadata>`, WhatsApp order copy, backoffice labels, browser cookies/`localStorage` identifiers, Supabase seed data, tests, package manifests, and planning documentation. Direct inspection of the brand mark ([frg-logo.webp](../../public/images/brand/frg-logo.webp)) confirms the graphic artwork itself already renders **`FGR Parfums`**, leaving all code, assets, database text, identifiers, and documentation misaligned with the client's true brand name.

Executing a **full deep rename** from **`FRG Parfume` / `FRG`** to **`FGR Parfums` / `FGR`** introduces four operational and architectural constraints:

1. **Multi-Layer Brand Surface & Pluralization:** Storefront chrome, WhatsApp message defaults (`whatsapp.ts`), EN/ID dictionaries (`src/lib/i18n/*`), HTML `<title>`/`<meta>` tags, offline mock accounts/SKUs, and logo paths (`frg-logo.webp` -> `fgr-logo.webp`) must shift consistently from singular `FRG Parfume` to plural **`FGR Parfums`** without breaking string-interpolated i18n parity tests (`tests/i18n.test.ts`).
2. **Pre-Launch Direct Cutover of Internal Identifiers:** Changing `localStorage` keys (`frg_lang`, `frg_theme`, `frg_perfume_cart_v1`, `frg_perfume_recipient_v1`), HTTP cookies (`frg_admin_session`, `frg_auth_role`, `frg_admin_role`, `frg_admin_email`, `frg_ui_role`, `frg_recovery_flow`), and custom DOM events (`frg-auth-changed`) clears previously stored client preferences/sessions once upon deployment.
3. **Database Idempotency & Applied Migration Safety:** Existing migrations (`20261122000001`, `20261125000003`, `20261130000001`) and `seed.sql` use `ON CONFLICT DO NOTHING`. Updating `seed.sql` alone leaves live Supabase rows stuck on `FRG*` copy/SKUs, whereas mutating already-applied timestamped SQL migration files risks Supabase migration checksum drift—while live `auth.users` email addresses belong to real human inboxes and must not be silently overwritten.
4. **Out-of-Band & Documentation Alignment:** Repository-wide `docs/` (`345` matches), `CHANGELOG.md`, `package.json` / `package-lock.json`, and external configuration (`.env.local`, Vercel env vars, GitHub remote name, OS directory) must remain accurately scoped between automatable repository files and manual external tasks.

---

## 2. Options Considered

### Option 1: Deep Brand & Code Rename + Legacy `frg_* -> fgr_*` Storage Read-Fallback + Living Docs Only
- Rename UI copy, metadata, assets, `package.json`, cookies, DOM events, and primary `localStorage` keys to `fgr_*`, while adding 1-pass client read-migration logic (`fgr_*` fallback to `frg_*`) so returning browsers keep cart items and theme/lang settings, updating only living project documents (`business-context.md`, `architecture-system-invariants.md`, `SESSION_STATE.md`) and leaving past ADRs unchanged.
- **Pros:** Zero cart/theme loss for returning browsers; immutable historical ADRs stay untouched.
- **Cons / Risks:** Retains temporary legacy `frg_*` fallback code inside client runtime modules (`cart-store.ts`, `recipient-store.ts`, `ThemeSwitcher.tsx`, `layout.tsx`), and leaves older documentation inconsistent with the active brand name.

### Option 2 (Selected): Zero-Legacy Deep Hard Cutover Across Entire Repo (`src/`, `public/`, `tests/`, `package*.json`, SQL Forward Migration & All `docs/`)
- Execute a complete, zero-fallback hard cutover to **`FGR Parfums`** / **`FGR`** / **`fgr_*`**:
  - Rename every customer-facing string, `<Metadata>` tag, backoffice title, WhatsApp store default (`'FGR Parfums'`), offline dev email (`*@fgrparfums.com`), asset file (`public/images/brand/fgr-logo.webp`), and variant SKU prefix (`FGR-*` in mocks & seed data).
  - Directly replace all internal identifiers (`fgr_lang`, `fgr_theme`, `fgr_perfums_cart_v1`, `fgr_perfums_recipient_v1`, `fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`, `'fgr-auth-changed'`), `.env.example`, and `package.json` / `package-lock.json` (`"fgr-parfums"`) with zero legacy fallback shims.
  - Add a forward-only idempotent SQL migration (`supabase/migrations/20261130000002_rebrand_fgr_parfums.sql`) updating `journal_articles.author` default and existing seeded rows (`hero_acts`, `journal_articles`, `product_variants` SKUs, `product_images` alt texts), plus sync `supabase/seed.sql` and `supabase/dashboard-bootstrap.sql` (without altering real live `auth.users` login emails).
  - Normalize brand references across all repository docs (`docs/`, `CHANGELOG.md`, `AGENTS.md` if referenced) while recording this rebrand in `ADR-0048`.
- **Pros:** Leaves zero legacy `frg` / `FRG Parfume` technical debt or fallback code inside the codebase and produces a 100% uniform repository snapshot ahead of client handover/launch.
- **Cons / Risks:** Active browser sessions, carts, recipient drafts, and theme/language preferences under `frg_*` keys reset once on deployment; historical ADRs/changelog entries reference the current brand name post-cutover (requiring clear audit note in `ADR-0048`).

### Option 3: Deep Code & SQL Rename Only (No Storage Fallback, Existing Docs Left Unchanged)
- Perform the direct cutover in `src/`, `public/`, `tests/`, `package.json`, and SQL, leaving existing `docs/business-context.md`, `docs/architecture-system-invariants.md`, and all prior docs untouched aside from adding `ADR-0048`.
- **Pros:** Zero legacy fallback code and fastest execution scope.
- **Cons / Risks:** Same client storage reset as Option 2, while leaving core architectural docs (`business-context.md`, `architecture-system-invariants.md`) referring to the deprecated brand name.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Deep + Storage Fallback + Living Docs | Option 2: Zero-Legacy Deep Cutover Across Entire Repo **(Selected)** | Option 3: Code/SQL Deep Only + Docs Left As-Is |
| :--- | :--- | :--- | :--- |
| **Brand Consistency & Repo Hygiene** | High in UI, leaves fallback strings in code & `frg` in old docs | **Absolute (`0` leftover `frg` tokens in code/docs)** | High in code, fractured documentation baseline |
| **Shopper & Admin Cutover Friction** | Seamless cart & session continuity via fallback readers | **Hard reset once on deploy** (old `frg_*` carts/sessions cleared; pre-launch safe) | Hard reset once on deploy |
| **Database & Migration Safety** | Requires forward SQL `UPDATE` migration | **Requires forward SQL `UPDATE` migration** (never mutates old applied migration files) | Requires forward SQL `UPDATE` migration |
| **Engineering Maintenance Burden** | Requires future cleanup commit to remove `frg_*` fallback shims | **Lowest long-term code complexity** (`0` dual-key branches) | Low runtime code complexity, higher doc drift risk |

---

## 4. Decision & Architectural Contracts

We adopt **Option 2: Zero-Legacy Deep Hard Cutover Across Entire Repo (`src/`, `public/`, `tests/`, `package*.json`, SQL Forward Migration & All `docs/`)**.

1. **Brand Nomenclature Normalization Rule:**
   - Brand Display Name (Prose, Titles, Metadata, WhatsApp, Footer): **`FGR Parfums`** (replacing both `FRG Parfume` and `FRG Parfume Official` -> `FGR Parfums Official`; uppercase ticker/wordmark: **`FGR PARFUMS`**).
   - Short Acronym / Initials / Placeholders / Backoffice Header: **`FGR`**, **`FGR BACKOFFICE`**, **`FGR Parfums Admin`**.
   - Package & Technical Slug Prefix: **`fgr-parfums`** (`package.json`, `package-lock.json` name fields only—strictly preserving `sha512` integrity hashes), asset filename **`public/images/brand/fgr-logo.webp`**, storage/cookie/event prefix **`fgr_*` / `fgr-auth-changed`** (`fgr_lang`, `fgr_theme`, `fgr_perfums_cart_v1`, `fgr_perfums_recipient_v1`, `fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`).
   - Placeholder & Offline Seed Domain: **`@fgrparfums.com`**; catalog SKU prefix: **`FGR-*`** (`FGR-30`, `FGR-SC-30`, etc.).
2. **Forward-Only Database Rebrand Migration & Seed Sync:**
   - Author a new idempotent migration (`supabase/migrations/20261130000002_rebrand_fgr_parfums.sql`) altering `public.journal_articles` default author to `'Dewan Kurator Aroma FGR'`, updating `public.hero_acts` (`FRG Parfume` -> `FGR Parfums`), updating `public.journal_articles` author/body references (`FRG` -> `FGR` / `FRG Parfume` -> `FGR Parfums`), updating seeded `public.product_variants` SKUs (`FRG-%` -> `FGR-%`), and updating seeded `public.product_images.alt_text`.
   - Sync `supabase/seed.sql` and `supabase/dashboard-bootstrap.sql` to emit `FGR Parfums` / `FGR-*` cleanly on fresh bootstraps while leaving prior applied migration files immutable to prevent Supabase CLI migration history checksum mismatches.
   - Do **not** alter real user/staff emails inside `auth.users` or `public.profiles` via automated SQL.
3. **Full Test & Documentation Sweep With Integrity Guards:**
   - Update all assertions across `tests/` (`user-management.test.ts`, `admin-auth.test.ts`, `auth-flow.test.ts`, `bespoke.test.ts`, `whatsapp.test.ts`, `i18n.test.ts`) to expect `FGR Parfums`, `@fgrparfums.com`, and `fgr_*` identifiers.
   - Normalize all documentation under `docs/` and `CHANGELOG.md` so repository searches yield zero obsolete `FRG Parfume` copy (except this `ADR-0048` traceability section explaining the transition and exact immutable migration checksum references).
   - Every source module remains strictly `< 250 LOC` with zero emojis (`scripts/drift-check.ts`).

---

## 5. Consequences & Flagged Technical Debt

### Positive
- Aligns 100% of visible UI copy, logo file path, `<Metadata>`, browser storage/cookies, SKU prefixes, seeds, tests, and documentation with **`FGR Parfums`**, matching the existing [fgr-logo](../../public/images/brand/frg-logo.webp) visual graphic.
- Leaves zero dual-key legacy fallback code (`frg_*` vs `fgr_*`) in runtime state or middleware.

### Accepted Negative Consequences / Flagged Technical Debt
- **Active Client State Cutover Reset:** Any user with an open session cookie (`frg_admin_session`, `frg_recovery_flow`), saved cart (`frg_perfume_cart_v1`), recipient form (`frg_perfume_recipient_v1`), theme, or `ID` language preference will start fresh on `fgr_*` defaults on first load post-deploy.
- **Historical Migration Checksums vs Clean Slate:** Prior applied SQL migration files (`20261122000001_create_journal_schema.sql`, `20261125000003_seed_edp_extrait_guide.sql`) still contain their original `FRG` SQL text on disk to preserve migration history integrity, superseded forward by `20261130000002_rebrand_fgr_parfums.sql`.
- **TECH DEBT — Out-of-Repo Manual Rename Checklist Required:** Local git/OS folders (`frg-parfume` -> `fgr-parfums`, `frg assets`), `.env.local` (`NEXT_PUBLIC_STORE_NAME` — superseded by `ADR-0059` `public.store_checkout_settings` and removed from `.env*`), GitHub remote (`vicky5571/frg-parfume` -> `vicky5571/fgr-parfums`), Vercel project/env/domain settings, Supabase email sender/template branding, and WhatsApp Business display settings lie outside version control and must be verified/updated manually by the maintainer.

