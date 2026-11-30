# Execution Handover: Full Deep Rebrand to FGR Parfums Across Codebase, Internal Identifiers & Documentation

**Date:** 2026-11-30  
**Target:** Execute `ADR-0048` (**Option 2**) — perform a zero-legacy hard cutover from `FRG Parfume` / `FRG` / `frg_*` to **`FGR Parfums`** / **`FGR`** / **`fgr_*`** across storefront UI, `<Metadata>`, backoffice, `public/images/brand/fgr-logo.webp`, browser cookies/`localStorage`/DOM events, `package*.json`, SQL seeds + forward migration `20261130000002`, unit tests, and repository docs.  
**ADR:** [docs/adr/0048-full-deep-rebrand-to-fgr-parfums.md](../adr/0048-full-deep-rebrand-to-fgr-parfums.md)  
**Spec:** [docs/superpowers/specs/2026-11-30-full-deep-rebrand-fgr-parfums-design.md](specs/2026-11-30-full-deep-rebrand-fgr-parfums-design.md)  
**Plan:** [docs/superpowers/plans/2026-11-30-full-deep-rebrand-fgr-parfums.md](plans/2026-11-30-full-deep-rebrand-fgr-parfums.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Exact File Paths & One-Line Purpose

### Files to Create / Rename
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `supabase/migrations/20261130000002_rebrand_fgr_parfums.sql` | Create | Forward-only idempotent SQL rebrand (`author` default, `hero_acts`, `journal_articles`, SKUs `FRG-* -> FGR-*`, image `alt_text`). |
| `public/images/brand/fgr-logo.webp` | Rename (`<- frg-logo.webp`) | Align logo filename with existing **`FGR Parfums`** graphic inside the image. |

### Existing Files to Modify
| File Path | Action | Purpose |
| :--- | :--- | :--- |
| `package.json`, `package-lock.json` | Modify (`name` only) | Set package `"name": "fgr-parfums"` without altering lockfile `integrity` hashes. |
| `.env.example`, `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql` | Modify | Update store env template, journal defaults, SKUs (`FGR-*`), essays, and hero seed copy. |
| `src/types/i18n.ts` | Modify | Change `LANGUAGE_STORAGE_KEY` from `'frg_lang'` to `'fgr_lang'`. |
| `src/app/layout.tsx` | Modify | Update `<Metadata>` to `FGR Parfums` and pre-paint script keys to `'fgr_theme'` / `'fgr_lang'`. |
| `src/components/common/ThemeSwitcher.tsx` | Modify | Write `'fgr_theme'` in `localStorage`. |
| `src/lib/cart-store.ts`, `src/lib/recipient-store.ts` | Modify | Update `CART_STORAGE_KEY` (`'fgr_perfums_cart_v1'`) and `RECIPIENT_STORAGE_KEY` (`'fgr_perfums_recipient_v1'`). |
| `src/middleware.ts`, `src/actions/auth.ts`, `src/lib/users-data.ts`, `src/lib/auth-state.ts`, `src/app/auth/callback/route.ts`, `src/app/reset-password/page.tsx` | Modify | Atomic rename of auth/recovery cookies (`fgr_admin_session`, `fgr_auth_role`, `fgr_admin_role`, `fgr_admin_email`, `fgr_ui_role`, `fgr_recovery_flow`) & offline `@fgrparfums.com` users. |
| `src/components/auth/{LoginForm,ResetPasswordForm,AccountDashboardClient}.tsx`, `src/components/admin/AdminHeaderControls.tsx`, `src/components/common/{AdminNavButton,AccountNavButton}.tsx` | Modify | Rename DOM broadcast event `'frg-auth-changed'` -> `'fgr-auth-changed'`. |
| `src/components/common/Header.tsx`, `src/app/admin/layout.tsx` | Modify | Update navbar wordmark (`FGR PARFUMS`), `/images/brand/fgr-logo.webp`, and `FGR BACKOFFICE`. |
| `src/app/{catalog,bespoke,journal,journal/[slug],products/[slug],cart,login,account,reset-password,admin/*}/page.tsx` | Modify | Update Next.js `<Metadata>` titles & descriptions (`FGR Parfums` / `FGR Backoffice`). |
| `src/components/{catalog/ProductCard,cart/CartItemList,admin/CatalogTable,admin/form/ProductFormCoordinator,admin/hero/HeroLivePreview,ui/InteractiveHoverButton}.tsx`, `src/types/index.ts` | Modify | Update fallback `FGR` badges, image alt strings, and code comments. |
| `src/lib/{whatsapp,mock-data,mock-journal,journal-mutations,journal-utils}.ts`, `src/lib/i18n/{common,home,product,journal-cart,auth,admin-catalog,admin-forms,admin-journal,admin-users,admin-hero}.ts` | Modify | Rebrand EN/ID UI strings, WhatsApp defaults (`'FGR Parfums'`), SKUs (`FGR-*`), authors, and email placeholders. |
| `tests/{user-management,admin-auth,auth-flow,bespoke,whatsapp,i18n}.test.ts` | Modify | Align assertions with `FGR Parfums`, `@fgrparfums.com`, and `fgr_*` identifiers. |
| `docs/**`, `CHANGELOG.md` | Modify | Full deep doc alignment with **`FGR Parfums`** (keeping `ADR-0048` transition record & immutable SQL paths accurate). |

---

## 2. Explicit "Do Not Touch" List

1. **Previously Applied SQL Migration Files (`supabase/migrations/20261122000001_create_journal_schema.sql`, `20261125000003_seed_edp_extrait_guide.sql`, `20261130000001_create_hero_acts.sql`):** Never edit historical timestamped migration files cleanly applied/tracked by Supabase CLI — checksum mismatches will block `db push`. Use `20261130000002_rebrand_fgr_parfums.sql` for forward SQL updates.
2. **`package-lock.json` `integrity` Hashes (e.g. Line `3314` `sha512-...frG...`):** NEVER run blind case-insensitive find/replace across `package-lock.json`; edit strictly `"name"` properties on lines `2` and `8`.
3. **Live `auth.users` / `public.profiles` Account Emails:** Do NOT run automated SQL `UPDATE auth.users SET email = ...` on production accounts; real staff/customer emails must remain intact so users aren't locked out.
4. **`.env.local` in Git Commits:** Never stage or commit `.env.local`; update local `NEXT_PUBLIC_STORE_NAME` and Vercel Env Vars manually outside git.
5. **Hero Video & Poster Media & Invariants (`HeroVideoCanvas.tsx`, `scripts/drift-check.ts`):** Keep `< 250 LOC` per TS/TSX file and zero emojis (`drift-check` enforced).

---

## 3. Step-by-Step Execution Order With Verbatim Current Code & Exact Replacements

### Phase 1 — Database Migration, Seeds, Logo File & Package Manifests

#### Step 1.1 — Create `supabase/migrations/20261130000002_rebrand_fgr_parfums.sql`
Add the forward-only idempotent SQL script from Section 2.2 of `docs/superpowers/specs/2026-11-30-full-deep-rebrand-fgr-parfums-design.md` (`ALTER` default author on `public.journal_articles`, `UPDATE` `hero_acts`, `UPDATE` `journal_articles` author/excerpt/content, collision-checked `UPDATE` on `product_variants.sku`, `UPDATE` `product_images.alt_text`).

#### Step 1.2 — Rename Logo File
```bash
git mv public/images/brand/frg-logo.webp public/images/brand/fgr-logo.webp
```

#### Step 1.3 — Update `.env.example`, `package.json`, `package-lock.json`, `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`
**Current `.env.example` (Lines 2 & 22):**
```dotenv
# FRG Parfume — Environment Variables Template
...
NEXT_PUBLIC_STORE_NAME="FRG Parfume"
```
**Replace with:**
```dotenv
# FGR Parfums — Environment Variables Template
...
NEXT_PUBLIC_STORE_NAME="FGR Parfums"
```

**Current `package.json` (Line 2) & `package-lock.json` (Lines 2 & 8):**
```json
  "name": "frg-parfume",
```
**Replace strictly those `"name"` values (NOT `integrity` hashes) with:**
```json
  "name": "fgr-parfums",
```

Sync all `FRG-` SKUs (`FGR-SC-30`..`FGR-DS-50`), `Dewan Kurator Aroma FRG` -> `Dewan Kurator Aroma FGR`, `Master Perfumer FRG` -> `Master Perfumer FGR`, and `FRG Parfume` -> `FGR Parfums` inside `supabase/seed.sql` and `supabase/dashboard-bootstrap.sql`.

---

### Phase 2 — Atomic Internal Identifiers (`localStorage`, Cookies & DOM Events)

#### Step 2.1 — Browser Storage Keys
**Current `src/types/i18n.ts` (Line 5):**
```ts
export const LANGUAGE_STORAGE_KEY = 'frg_lang';
```
**Replace with:** `export const LANGUAGE_STORAGE_KEY = 'fgr_lang';`

**Current `src/app/layout.tsx` (Lines 22–25 & 40–44):**
```tsx
export const metadata: Metadata = {
  title: "FRG Parfume — Official Store",
  description: "Artisanal Haute Parfumerie fragrance collection from FRG Parfume",
};
...
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('frg_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);var l=localStorage.getItem('frg_lang');if(l==='id'||l==='en'){document.documentElement.lang=l;}}catch(e){}})();`,
          }}
        />
```
**Replace with:**
```tsx
export const metadata: Metadata = {
  title: "FGR Parfums — Official Store",
  description: "Artisanal Haute Parfumerie fragrance collection from FGR Parfums",
};
...
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('fgr_theme')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);var l=localStorage.getItem('fgr_lang');if(l==='id'||l==='en'){document.documentElement.lang=l;}}catch(e){}})();`,
          }}
        />
```

**Current `src/components/common/ThemeSwitcher.tsx` (Line 22):**
```ts
      localStorage.setItem('frg_theme', nextTheme);
```
**Replace with:** `localStorage.setItem('fgr_theme', nextTheme);`

**Current `src/lib/cart-store.ts` (Line 6) & `src/lib/recipient-store.ts` (Line 14):**
```ts
export const CART_STORAGE_KEY = 'frg_perfume_cart_v1';
```
```ts
export const RECIPIENT_STORAGE_KEY = 'frg_perfume_recipient_v1';
```
**Replace with:**
```ts
export const CART_STORAGE_KEY = 'fgr_perfums_cart_v1';
```
```ts
export const RECIPIENT_STORAGE_KEY = 'fgr_perfums_recipient_v1';
```

#### Step 2.2 — Session, Auth & Recovery Cookies
**Current `src/actions/auth.ts` (Lines 29–36, 95–99, 150):**
```ts
function clearAuthCookies(cookieStore: Awaited<ReturnType<typeof cookies>>): void {
  cookieStore.delete('frg_admin_session');
  cookieStore.delete('frg_auth_role');
  cookieStore.delete('frg_admin_role');
  cookieStore.delete('frg_admin_email');
  cookieStore.delete('frg_ui_role');
  cookieStore.delete('frg_recovery_flow');
}
...
  cookieStore.set('frg_admin_session', 'authenticated', { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_auth_role', offlineRole, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_admin_role', offlineRole, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_admin_email', normalizedEmail, { ...baseOpts, httpOnly: true });
  cookieStore.set('frg_ui_role', offlineRole, { ...baseOpts, httpOnly: false });
...
  const hasRecoveryCookie = cookieStore.get('frg_recovery_flow')?.value === '1';
```
**Replace all `frg_*` cookie names with `fgr_*`** across `src/actions/auth.ts`, `src/middleware.ts` (lines 71 & 77), `src/lib/users-data.ts` (lines 172–175), `src/app/auth/callback/route.ts` (lines 29, 35, 54–55), and `src/app/reset-password/page.tsx` (line 23).

**Current `src/lib/auth-state.ts` (Lines 110–114):**
```ts
export function parseRoleFromCookieString(cookieHeader: string): UserRole | null {
  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const match = cookieHeader.match(/(?:^|;\s*)frg_ui_role=(superadmin|admin|customer)(?:;|$)/);
  return match ? (match[1] as UserRole) : null;
}
```
**Replace regex cookie name with `fgr_ui_role`.**

#### Step 2.3 — Auth CustomEvent Broadcast
**Current (`AdminHeaderControls.tsx` Line 56 & siblings in `LoginForm.tsx`, `ResetPasswordForm.tsx`, `AccountDashboardClient.tsx`, `AdminNavButton.tsx`, `AccountNavButton.tsx`):**
```ts
window.dispatchEvent(new Event('frg-auth-changed'));
```
**Replace all `dispatchEvent`, `addEventListener`, and `removeEventListener` strings `'frg-auth-changed'` -> `'fgr-auth-changed'`.**

---

### Phase 3 — Storefront, Backoffice, Metadata & Mock Data (`src/`)

#### Step 3.1 — Navbar Logo Path, Wordmark & Backoffice Brand Header
**Current `src/components/common/Header.tsx` (Lines 48–58):**
```tsx
              <Image
                src="/images/brand/frg-logo.webp"
                alt=""
                fill
                sizes="36px"
                priority
                className="object-cover object-[50%_52%] scale-[1.5]"
              />
            </span>
            <span>FRG PARFUME</span>
```
**Replace with:** `src="/images/brand/fgr-logo.webp"` and `<span>FGR PARFUMS</span>`.

**Current `src/app/admin/layout.tsx` (Lines 20–22):**
```tsx
            <Link href="/admin" className="font-serif text-lg font-bold tracking-wider text-[var(--gold)]">
              FRG BACKOFFICE
            </Link>
```
**Replace with:** `FGR BACKOFFICE`.

#### Step 3.2 — EN/ID Dictionaries & WhatsApp Default Store Name
**Current `src/lib/i18n/common.ts` (Lines 63–69 & 118–124):**
```ts
    adminAccessTitle: 'Access FRG Backoffice',
    adminBackoffice: 'FRG Backoffice',
...
    tickerText:
      'FRG PARFUME · INDONESIAN HAUTE PERFUMERY · CRAFTED WITH BOTANICAL PRECISION · DIRECT ORDER VIA WHATSAPP · ',
    footerRights: '© 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.',
...
    adminAccessTitle: 'Akses FRG Backoffice',
    adminBackoffice: 'FRG Backoffice',
...
    tickerText:
      'FRG PARFUME · INDONESIAN HAUTE PERFUMERY · RACIKAN BOTANI PRESISI · PESAN LANGUNG VIA WHATSAPP · ',
    footerRights: '© 2026 FRG Parfume. All rights reserved. Authentic Haute Perfumery.',
```
**Replace with:** `'Access/Akses FGR Backoffice'`, `'FGR Backoffice'`, `'FGR PARFUMS · ...'`, and `'© 2026 FGR Parfums. All rights reserved. Authentic Haute Perfumery.'`.

**Current `src/lib/i18n/auth.ts` (Lines 44–47, 108, 125–128, 189):**
```ts
      title: 'Sign In to FRG Parfume',
...
      emailPlaceholder: 'you@frgparfume.com',
...
      unnamed: 'FRG Collector',
...
      title: 'Masuk ke FRG Parfume',
...
      emailPlaceholder: 'anda@frgparfume.com',
...
      unnamed: 'Kolektor FRG',
```
**Replace with:** `'Sign In to FGR Parfums'`, `'you@fgrparfums.com'`, `'FGR Collector'`, `'Masuk ke FGR Parfums'`, `'anda@fgrparfums.com'`, and `'Kolektor FGR'`.

**Current `src/lib/whatsapp.ts` (Lines 17 & 128):**
```ts
  storeName: string = 'FRG Parfume'
```
**Replace both defaults with:** `storeName: string = 'FGR Parfums'`.

Also update:
- `src/lib/i18n/home.ts`, `product.ts`, `journal-cart.ts` (`FRG Parfume` -> `FGR Parfums`)
- `src/lib/i18n/admin-catalog.ts`, `admin-forms.ts` (`FRG-30` -> `FGR-30`), `admin-journal.ts` (`FRG` -> `FGR`), `admin-users.ts` (`user@fgrparfums.com`), `admin-hero.ts` (`FGR PARFUMS`)
- All `<Metadata>` exports across `src/app/**/page.tsx` (`FGR Parfums` / `FGR Backoffice`)
- `ProductCard.tsx`, `CartItemList.tsx`, `CatalogTable.tsx` (`FRG` -> `FGR`), `ProductFormCoordinator.tsx` (`FGR Parfums Botol Utama`), `HeroLivePreview.tsx` (`FGR Parfums hero background preview`), `src/types/index.ts`, `InteractiveHoverButton.tsx`
- `mock-data.ts` (`FGR Parfums Official`, SKUs `FGR-*`), `mock-journal.ts`, `journal-mutations.ts`, `journal-utils.ts`, and `users-data.ts` (`*@fgrparfums.com`)

---

### Phase 4 — Tests & Code Verification Gate
1. Update test assertions in `tests/user-management.test.ts`, `tests/admin-auth.test.ts`, `tests/auth-flow.test.ts` (`@fgrparfums.com`, `fgr.vercel.app`, `fgr_ui_role`, `fgr_lang`, `fgr_theme`), `tests/bespoke.test.ts`, `tests/whatsapp.test.ts` (`FGR Parfums`), and `tests/i18n.test.ts` (`fgr_lang`).
2. Verify **0 leftover `frg` references** across code, assets, tests, and config:
   ```bash
   grep -rni "frg" src/ public/ tests/ package.json .env.example
   ```
3. Run verification gates (`0` errors / `0` failures required):
   ```bash
   npm run drift:check && npm test && npm run build:check
   ```

---

### Phase 5 — Full Documentation Sweep & Post-Merge Manual Steps
1. Update remaining brand copy across `docs/` and `CHANGELOG.md` (preserving immutable migration filenames `20261122000001_*`, `20261125000003_*`, `20261130000001_*` and historical note inside `ADR-0048`), update `docs/SESSION_STATE.md`, and re-run `npm run drift:check && npm test`.
2. **Manual External Tasks (Outside Git):**
   - Apply `supabase/migrations/20261130000002_rebrand_fgr_parfums.sql` in production Supabase SQL Editor.
   - Update local `.env.local` (`NEXT_PUBLIC_STORE_NAME="FGR Parfums"`), Vercel project env vars/domain, GitHub repo slug, WhatsApp Business profile, and local directory name (`frg-parfume`).

---

## 4. Acceptance Criteria Checklist
- [ ] `grep -rni "frg" src/ public/ tests/ package.json .env.example` outputs **0** matches.
- [ ] `package-lock.json` diff changes **only** lines `2` and `8` (`"name": "fgr-parfums"`), preserving every `integrity` hash.
- [ ] Historical SQL migrations (`20261122000001`, `20261125000003`, `20261130000001`) remain byte-identical; `20261130000002_rebrand_fgr_parfums.sql` upgrades DB copy/SKUs cleanly without touching real `auth.users` emails.
- [ ] `npm run drift:check` (`✅ No drift detected`), `npm test` (`0` fail), and `npm run build:check` (`tsc --noEmit && next build`) all pass.

