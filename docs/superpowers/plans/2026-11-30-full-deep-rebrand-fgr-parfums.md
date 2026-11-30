# Implementation Plan: Full Deep Rebrand to FGR Parfums Across Codebase, Internal Identifiers & Documentation

- **Date:** 2026-11-30
- **Status:** Planned (Pending Execution Approval)
- **ADR:** [ADR-0048](../../adr/0048-full-deep-rebrand-to-fgr-parfums.md)
- **Spec:** [2026-11-30-full-deep-rebrand-fgr-parfums-design.md](../specs/2026-11-30-full-deep-rebrand-fgr-parfums-design.md)
- **Handover:** [handover-full-deep-rebrand-fgr-parfums.md](../handover-full-deep-rebrand-fgr-parfums.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Manifest & Scope Summary

| Group | Files Created / Modified | Action | Purpose |
| :--- | :--- | :--- | :--- |
| **Forward SQL & Seeds** | `supabase/migrations/20261130000002_rebrand_fgr_parfums.sql` | Create (~55 LOC) | Idempotent `UPDATE` + `ALTER` default author (`hero_acts`, `journal_articles`, SKUs `FGR-*`, `product_images`) |
| **SQL Seed Parity & Env** | `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`, `.env.example` | Modify | Align fresh DB bootstrap, default store name, and SKUs (`FGR-*`) |
| **Assets & Package Manifests** | `public/images/brand/fgr-logo.webp` (`<- frg-logo.webp`), `package.json`, `package-lock.json` | Rename / Modify | Rename logo filename and package `"name": "fgr-parfums"` (integrity hashes untouched) |
| **Storage, Cookies & Auth Event** | `src/types/i18n.ts`, `src/app/layout.tsx`, `ThemeSwitcher.tsx`, `cart-store.ts`, `recipient-store.ts`, `middleware.ts`, `actions/auth.ts`, `auth/callback/route.ts`, `reset-password/page.tsx`, `users-data.ts`, `auth-state.ts`, `LoginForm.tsx`, `ResetPasswordForm.tsx`, `AccountDashboardClient.tsx`, `AdminHeaderControls.tsx`, `AdminNavButton.tsx`, `AccountNavButton.tsx` | Modify | Atomic swap to `fgr_*` storage/cookies and `'fgr-auth-changed'` |
| **Storefront, Admin & Metadata Copy** | `Header.tsx`, `admin/layout.tsx`, 14 `src/app/**/page.tsx` metadata files, `ProductCard.tsx`, `CartItemList.tsx`, `CatalogTable.tsx`, `ProductFormCoordinator.tsx`, `HeroLivePreview.tsx`, `whatsapp.ts`, `mock-data.ts`, `mock-journal.ts`, `journal-mutations.ts`, `journal-utils.ts`, `users-data.ts`, `src/lib/i18n/*`, `src/types/index.ts`, `InteractiveHoverButton.tsx` | Modify | Rebrand visible titles, copy, footers, emails (`*@fgrparfums.com`), SKUs (`FGR-*`), logo `src` |
| **Tests** | `tests/user-management.test.ts`, `tests/admin-auth.test.ts`, `tests/auth-flow.test.ts`, `tests/bespoke.test.ts`, `tests/whatsapp.test.ts`, `tests/i18n.test.ts` | Modify | Align test assertions with `FGR Parfums`, `@fgrparfums.com`, and `fgr_*` |
| **Documentation Sweep** | `docs/business-context.md`, `docs/architecture-system-invariants.md`, `docs/SESSION_STATE.md`, `docs/adr/*`, `docs/superpowers/*`, `CHANGELOG.md` | Modify | Normalize brand copy across repo docs while preserving `ADR-0048` transition record & immutable migration filenames |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Forward SQL Migration, Seed Sync, Asset Rename & Package Manifests
- [ ] Author `supabase/migrations/20261130000002_rebrand_fgr_parfums.sql` (collision-safe SKU update, `hero_acts` prose, `journal_articles` author/body/excerpt + default, `product_images.alt_text`).
- [ ] Sync `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`, and `.env.example` (`NEXT_PUBLIC_STORE_NAME="FGR Parfums"`).
- [ ] Run `git mv public/images/brand/frg-logo.webp public/images/brand/fgr-logo.webp`.
- [ ] Update `"name": "fgr-parfums"` in `package.json` and `package-lock.json` (`top-level` + `packages[""]`, keeping all `integrity` hashes untouched).
- **Verification Gate 1:** `git diff package-lock.json` modifies only lines 2 & 8; SQL syntax clean; old migration files (`20261122000001`, `20261125000003`, `20261130000001`) unmodified.

### Phase 2: Internal Browser Keys, Cookies & Custom Event Atomic Swap
- [ ] Update `LANGUAGE_STORAGE_KEY` (`fgr_lang`), `fgr_theme`, `fgr_perfums_cart_v1`, and `fgr_perfums_recipient_v1` across `src/types/i18n.ts`, `src/app/layout.tsx`, `ThemeSwitcher.tsx`, `cart-store.ts`, and `recipient-store.ts`.
- [ ] Update session/recovery cookies (`fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`) across `middleware.ts`, `actions/auth.ts`, `auth/callback/route.ts`, `reset-password/page.tsx`, `users-data.ts`, and `auth-state.ts`.
- [ ] Update `'fgr-auth-changed'` event dispatch & listeners across `LoginForm.tsx`, `ResetPasswordForm.tsx`, `AccountDashboardClient.tsx`, `AdminHeaderControls.tsx`, `AdminNavButton.tsx`, and `AccountNavButton.tsx`.
- **Verification Gate 2:** `grep -rnE "frg_(lang|theme|perfume|admin|auth|ui|recovery)|frg-auth-changed" src/` returns `0` matches; `npx tsc --noEmit` compiles cleanly.

### Phase 3: Storefront, Backoffice, Metadata & Mock Data Rebrand
- [ ] Update `<Header />` (`fgr-logo.webp` + `FGR PARFUMS`), `admin/layout.tsx` (`FGR BACKOFFICE`), all page `<Metadata>` exports, fallback badges, and image alt defaults.
- [ ] Update `src/lib/whatsapp.ts`, `src/lib/mock-data.ts`, `mock-journal.ts`, `journal-mutations.ts`, `journal-utils.ts`, `users-data.ts` (`*@fgrparfums.com`), comments, and `src/lib/i18n/*`.
- **Verification Gate 3:** `grep -rni "frg" src/ public/` returns `0` matches; `npm run drift:check` passes (`< 250 LOC` & zero emojis).

### Phase 4: Test Suite & Full Codebase Verification Gate
- [ ] Update expected brand names, SKUs, `@fgrparfums.com` emails, `fgr.vercel.app` test hosts, and `fgr_*` keys across `tests/*.test.ts`.
- [ ] Run `grep -rni "frg" src/ public/ tests/ package.json .env.example` (`0` matches required), `npm test`, `npm run build:check`, `npm run drift:check`, and `npx eslint`.

### Phase 5: Documentation Sweep (`docs/` & `CHANGELOG.md`)
- [ ] Normalize brand mentions across `docs/` and `CHANGELOG.md` (keeping `ADR-0048` transition record and immutable migration filenames accurate).
- [ ] Add `[2026-11-30]` entry in `CHANGELOG.md` and update `docs/SESSION_STATE.md`.
- **Verification Gate 5:** Re-run `npm run drift:check`, `npm test`, and inspect `git diff --stat`.

---

## 3. Risks & Mitigations
- **Cart/Session cutover reset:** Pre-launch accepted under `ADR-0048` Option 2; coordinate deploy when active admin sessions can re-authenticate cleanly.
- **`package-lock.json` integrity hashes:** Hand-edit or targeted script modifying ONLY `"name": "frg-parfums"` keys.
- **External Manual Follow-Ups:** Update local `.env.local`, Supabase production SQL (`20261130000002`), Vercel env vars/domain, and GitHub repo/OS folder names after merge.

