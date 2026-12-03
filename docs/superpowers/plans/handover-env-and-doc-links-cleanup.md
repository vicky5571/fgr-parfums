# Handover: Dead Store Env Vars Cleanup (Option B) & Stale Folder Link Normalization

- **Status:** Executed & Verified (`Option B` Complete)
- **Date:** 2026-12-03
- **Refs:** ADR-0048, ADR-0051, ADR-0059

---

## 1. File Paths, Purpose & Explicit Do-Not-Touch List

### Target Files by Execution Order
1. `.env.local` *(Modify — local/gitignored)* — Update stale `FRG Parfume` header comment, add commented `# NEXT_PUBLIC_SITE_URL` placeholder, and remove dead `NEXT_PUBLIC_WHATSAPP_PHONE` / `NEXT_PUBLIC_STORE_NAME` vars superseded by `ADR-0059`.
2. `.env.example` *(Modify — tracked)* — Remove dead `NEXT_PUBLIC_WHATSAPP_PHONE` (stale `6283144995745`) and `NEXT_PUBLIC_STORE_NAME` vars and document `/admin/settings` (`public.store_checkout_settings`, `ADR-0059`).
3. `docs/adr/0048-full-deep-rebrand-to-fgr-parfums.md` *(Modify)* — Annotate line 88 tech-debt note that `frg-parfume` -> `fgr-parfums` local rename is done and `NEXT_PUBLIC_STORE_NAME` is superseded by `ADR-0059`.
4. `docs/adr/README.md` *(Modify)* — Convert all 60 broken `file:///Users/mac/Web%20Development/frg-parfume/docs/adr/*.md` links to relative `*.md` links.
5. `docs/superpowers/handover-unified-login-and-change-password.md` *(Modify)* — Convert stale `file:///Users/mac/Web%20Development/frg-parfume/src/lib/i18n/index.ts` link to relative `../../src/lib/i18n/index.ts`.
6. `docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md` *(Modify)* — Convert stale `file:///Users/mac/Web%20Development/frg-parfume/src/app/page.tsx` link to current `../../../src/app/(storefront)/page.tsx` (`ADR-0051`).
7. `docs/SESSION_STATE.md` *(Modify)* — Replace dead `file:///Users/mac/Web%20Development/frg-parfume/src/components/bespoke/BottleLabel.tsx` link (`BottleLabel.tsx` no longer exists) with plain code formatting and log completion under `Completed This Session`.

### Explicit Do-Not-Touch List (with Reasons)
- **`src/lib/store-settings-defaults.ts`, `src/lib/store-settings-data.ts`, `src/lib/whatsapp.ts`, `src/components/common/StoreConfigProvider.tsx`, `src/app/(storefront)/layout.tsx`:** Runtime store identity (`'FGR Parfums Official'`) and WhatsApp CS phone (`'6282313307542'`) are already owned by Supabase `public.store_checkout_settings` (`ADR-0059`). Do NOT re-introduce `process.env.NEXT_PUBLIC_STORE_NAME` or `process.env.NEXT_PUBLIC_WHATSAPP_PHONE` into `src/`.
- **Supabase credentials in `.env.local` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and commented legacy aliases):** Live project credentials; preserve verbatim and NEVER stage, commit, or copy into docs.
- **`docs/adr/0048-full-deep-rebrand-to-fgr-parfums.md` (§1–§4), `docs/superpowers/specs/2026-11-30-full-deep-rebrand-fgr-parfums-design.md`, and `docs/superpowers/handover-full-deep-rebrand-fgr-parfums.md` historical references:** These intentionally document the legacy `FRG Parfume` / `frg-parfume` cutover baseline; do not erase historical transition context.
- **Historical SQL migrations (`supabase/migrations/20261122000001_*`, `20261125000003_*`, `20261130000001_*`) and `package-lock.json` `integrity` hashes:** Protected by `ADR-0048` checksum/integrity invariants.

---

## 2. Numbered Execution Order
1. Clean up `.env.local` (preserving all Supabase credentials untouched) and verify no `FRG Parfume` or dead store/WA keys remain.
2. Clean up `.env.example` to remove dead `NEXT_PUBLIC_WHATSAPP_PHONE` and `NEXT_PUBLIC_STORE_NAME`.
3. Update `docs/adr/0048-full-deep-rebrand-to-fgr-parfums.md` line 88 checklist status.
4. Normalize the 4 stale `file:///Users/mac/Web%20Development/frg-parfume/...` doc targets (`docs/adr/README.md`, `handover-unified-login-and-change-password.md`, `2026-11-25-homepage-olfactory-guide-section-design.md`, and `docs/SESSION_STATE.md`).
5. Update `docs/SESSION_STATE.md` summary (preserving existing `ADR-0060` SQL migration pickup instructions) and run all verification gates.

---

## 3. Exact Change Instructions

### Step 1 — Clean Up `.env.local` (Keep Supabase Credentials Intact)
**Current `.env.local` header (`Lines 1–4`):**
```dotenv
# ==============================================================================
# FRG Parfume — Environment Variables Template
# Copy this file to .env.local and fill in the values from your Supabase Dashboard
# ==============================================================================
```
**Replace with:**
```dotenv
# ==============================================================================
# FGR Parfums — Local Environment Variables
# ==============================================================================
```

**Current `.env.local` tail (`Lines 17–19`, immediately after `# SUPABASE_SERVICE_ROLE_KEY=...` on line 15):**
```dotenv
# WhatsApp Business / CS Settings
NEXT_PUBLIC_WHATSAPP_PHONE="6282313307542"
NEXT_PUBLIC_STORE_NAME="FRG Parfume"
```
**Delete lines 17–19 and replace with:**
```dotenv
# Optional Canonical Site Origin for Password Reset Callback Links behind proxies
# NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"

# Store Name & WhatsApp CS Settings are managed via /admin/settings (public.store_checkout_settings, ADR-0059)
```
> **Guard:** Leave lines 6–15 (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `# NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `# SUPABASE_SERVICE_ROLE_KEY`) completely untouched.

---

### Step 2 — Clean Up `.env.example`
**Current `.env.example` (`Lines 17–22`):**
```dotenv
# Optional Canonical Site Origin for Password Reset Callback Links behind proxies
# NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"

# WhatsApp Business / CS Settings
NEXT_PUBLIC_WHATSAPP_PHONE="6283144995745"
NEXT_PUBLIC_STORE_NAME="FGR Parfums"
```
**Delete lines 20–22 and replace lines 17–22 with:**
```dotenv
# Optional Canonical Site Origin for Password Reset Callback Links behind proxies
# NEXT_PUBLIC_SITE_URL="https://your-domain.vercel.app"

# Store Name & WhatsApp CS Settings are managed via /admin/settings (public.store_checkout_settings, ADR-0059)
```

---

### Step 3 — Update `docs/adr/0048-full-deep-rebrand-to-fgr-parfums.md`
**Current (`Line 88`):**
```markdown
- **TECH DEBT — Out-of-Repo Manual Rename Checklist Required:** Local git/OS folders (`frg-parfume`, `frg assets`), `.env.local` (`NEXT_PUBLIC_STORE_NAME`), GitHub remote (`vicky5571/frg-parfume`), Vercel project/env/domain settings, Supabase email sender/template branding, and WhatsApp Business display settings lie outside version control and must be updated manually by the maintainer.
```
**Replace with:**
```markdown
- **TECH DEBT — Out-of-Repo Manual Rename Checklist Required:** Local git/OS folders (`frg-parfume` -> `fgr-parfums`, `fgr assets`), `.env.local` (`NEXT_PUBLIC_STORE_NAME` — superseded by `ADR-0059` `public.store_checkout_settings` and removed from `.env*`), GitHub remote (`vicky5571/frg-parfume` -> `vicky5571/fgr-parfums`), Vercel project/env/domain settings, Supabase email sender/template branding, and WhatsApp Business display settings lie outside version control and must be verified/updated manually by the maintainer.
```

---

### Step 4 — Normalize Stale `file:///Users/mac/Web%20Development/frg-parfume/...` Doc Links
1. **`docs/adr/README.md` (`Lines 8–67`):**
   - Current pattern (60 rows, e.g., `Lines 8 & 67`):
     ```markdown
     | [0001](file:///Users/mac/Web%20Development/frg-parfume/docs/adr/0001-catalog-and-availability-schema.md) | Catalog and Availability Schema | Accepted |
     ...
     | [0060](file:///Users/mac/Web%20Development/frg-parfume/docs/adr/0060-customer-signup-account-profile-and-bespoke-archive.md) | Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header) | Accepted (`Checkpoint 1` Approved — Option 1 + Admin Option A) |
     ```
   - Replace `file:///Users/mac/Web%20Development/frg-parfume/docs/adr/` with empty string (`""`) across lines 8–67 so every link resolves relatively within `docs/adr/` (e.g., `[0001](0001-catalog-and-availability-schema.md)`). All 60 target files already exist in `docs/adr/`.

2. **`docs/superpowers/handover-unified-login-and-change-password.md` (`Line 253`):**
   - Current:
     ```markdown
     Add `AUTH_DICTIONARY` (`en` / `id`) in `src/lib/i18n/auth.ts` (`< 185` LOC) and wire `auth: AuthMessages` / `AUTH_DICTIONARY` into [src/lib/i18n/index.ts](file:///Users/mac/Web%20Development/frg-parfume/src/lib/i18n/index.ts).
     ```
   - Replace with relative link:
     ```markdown
     Add `AUTH_DICTIONARY` (`en` / `id`) in `src/lib/i18n/auth.ts` (`< 185` LOC) and wire `auth: AuthMessages` / `AUTH_DICTIONARY` into [src/lib/i18n/index.ts](../../src/lib/i18n/index.ts).
     ```

3. **`docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md` (`Line 12`):**
   - Current (`src/app/page.tsx` moved to `src/app/(storefront)/page.tsx` under `ADR-0051`):
     ```markdown
     This specification introduces `<OlfactoryGuideSection />`, a compact, theme-adaptive beginner orientation block placed directly beneath `<BrandManifesto />` and immediately above an untouched `<EditorialTeasers />` inside [src/app/page.tsx](file:///Users/mac/Web%20Development/frg-parfume/src/app/page.tsx).
     ```
   - Replace with:
     ```markdown
     This specification introduces `<OlfactoryGuideSection />`, a compact, theme-adaptive beginner orientation block placed directly beneath `<BrandManifesto />` and immediately above an untouched `<EditorialTeasers />` inside [src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx) *(originally `src/app/page.tsx` prior to `ADR-0051`)*.
     ```

4. **`docs/SESSION_STATE.md` (`Line 406`):**
   - Current (`src/components/bespoke/BottleLabel.tsx` was subsequently refactored away; only `LiveBottleMockup.tsx` and `bottle-geometry.ts` remain):
     ```markdown
         - **Strangler Decomposition:** Mengekstrak subkomponen [BottleLabel.tsx](file:///Users/mac/Web%20Development/frg-parfume/src/components/bespoke/BottleLabel.tsx) (120 LOC) sehingga ukuran `LiveBottleMockup.tsx` menyusut menjadi 173 LOC (jauh di bawah batas 250 LOC).
     ```
   - Replace broken `file://` hyperlink with plain inline code:
     ```markdown
         - **Strangler Decomposition:** Mengekstrak subkomponen `BottleLabel.tsx` (120 LOC; historis, pra-refactor ke `LiveBottleMockup.tsx`) sehingga ukuran `LiveBottleMockup.tsx` menyusut menjadi 173 LOC (jauh di bawah batas 250 LOC).
     ```

---

### Step 5 — Update `docs/SESSION_STATE.md` (Preserve `ADR-0060` SQL Pickup Instructions)
- Keep the `ADR-0060` SQL migration / SMTP `Pickup Instructions` on line 7 of `docs/SESSION_STATE.md` intact (and drop item `(2)` once this handover is executed).
- Prepend a completed item under `## Completed This Session` (`Line 11`) recording `.env.local` / `.env.example` dead-var removal (`Option B`) and relative doc link normalization.

---

## 4. Acceptance Criteria Checklist & Verification Gates

- [x] `.env.local` header references `FGR Parfums`, contains zero occurrences of `FRG Parfume`, `NEXT_PUBLIC_STORE_NAME`, or `NEXT_PUBLIC_WHATSAPP_PHONE`, and preserves all Supabase URL/keys intact (`git status -sb` shows `.env.local` stays untracked/ignored).
- [x] `.env.example` contains zero occurrences of `NEXT_PUBLIC_STORE_NAME` or `NEXT_PUBLIC_WHATSAPP_PHONE` and points to `/admin/settings` (`ADR-0059`).
- [x] `rg -n "file:///Users/mac/Web%20Development/frg-parfume" docs/` returns **0** matches across active/target docs (only historical before-snippets in this handover and the planning-session log line in `docs/SESSION_STATE.md` retain literal prose strings; `rg -n '\]\(file:///' docs/` returns **0**), and every updated relative markdown link in `docs/adr/README.md`, `handover-unified-login-and-change-password.md`, and `2026-11-25-homepage-olfactory-guide-section-design.md` resolves to an existing file.
- [x] `npm run drift:check` outputs `✅ No drift detected. All architectural invariants satisfied.`
- [x] `npm test` outputs `pass N` with `fail 0`.
- [x] `npm run build:check` (`tsc --noEmit && next build`) completes with exit code `0`.



