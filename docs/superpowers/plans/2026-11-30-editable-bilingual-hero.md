# Implementation Plan: Admin-Managed Bilingual Scrollytelling Hero (`/admin/hero` + Zero-Key MyMemory Translation)

- **Date:** 2026-11-30
- **Status:** Complete
- **ADR:** [ADR-0047](../../adr/0047-editable-bilingual-hero-admin.md)
- **Spec:** [2026-11-30-editable-bilingual-hero-design.md](../specs/2026-11-30-editable-bilingual-hero-design.md)
- **Plans Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. File Manifest & LOC Budget

| File Path | Action | Responsibility | Target LOC (< 250) |
| :--- | :--- | :--- | :--- |
| `supabase/migrations/20261130000001_create_hero_acts.sql` | Create | `public.hero_acts` fixed 3-slot DDL, `updated_at` trigger, RLS (`admin`/`superadmin`), grants & seed | `~105 LOC` |
| `supabase/seed.sql` | Modify | Add idempotent `public.hero_acts` seed for Acts 1..3 | `~270 LOC (SQL)` |
| `supabase/dashboard-bootstrap.sql` | Modify | Sync DDL, trigger, RLS, grants, and initial `hero_acts` seed | `~660 LOC (SQL)` |
| `src/types/hero.ts` | Create | SSOT contracts (`HeroActId`, `HeroActConfig`, `HeroLocaleCopy`, `HeroSaveResult`, `HeroTranslateResult`) | `~75 LOC` |
| `src/types/index.ts` | Modify | Compact re-export of hero contracts | `~248 LOC` |
| `src/lib/hero-utils.ts` | Create | Defaults from `HOME_DICTIONARY`, `HERO_FIELD_LIMITS`, `sanitizeHeroHref`, `normalizeHeroActUpdateInput`, `mapDbRowToHeroAct` | `~185 LOC` |
| `src/lib/hero-translate.ts` | Create | Zero-key MyMemory per-field translator + `MYMEMORY WARNING`/timeout guards | `~130 LOC` |
| `src/lib/hero-data.ts` | Create | Public `getHeroActs()`, authenticated `saveHeroActInDatabase()`, offline `memoryHeroStore` | `~140 LOC` |
| `src/actions/hero.ts` | Create | `saveHeroActAction` & `translateHeroCopyAction` gated by `resolveBackofficeActor()` + `revalidatePath('/')` | `~85 LOC` |
| `src/lib/i18n/admin-hero.ts` | Create | Modular EN/ID backoffice labels for `/admin/hero` | `~155 LOC` |
| `src/lib/i18n/admin-types.ts` | Modify | Add `'hero'` to `AdminPageSection`, `tabs.hero`, and `AdminHeroMessages` | `~185 LOC` |
| `src/lib/i18n/admin-catalog.ts` | Modify | Add `tabs.hero` & `pages.hero` EN/ID entries | `~225 LOC` |
| `src/lib/i18n/admin-ops-types.ts` | Modify | Include `hero: AdminHeroMessages` on `AdminOpsMessages` | `~145 LOC` |
| `src/lib/i18n/admin.ts` | Modify | Wire `ADMIN_HERO_DICTIONARY` into `ADMIN_DICTIONARY.en.ops.hero` / `.id` | `~36 LOC` |
| `src/components/admin/AdminHeaderTabs.tsx` | Modify | Add `/admin/hero` tab beside Users | `~50 LOC` |
| `src/app/admin/hero/page.tsx` | Create | `<Suspense>` backoffice page loading `getHeroActs()` cleanly | `~45 LOC` |
| `src/components/admin/hero/HeroEditorClient.tsx` | Create | Act 1..3 workspace, MyMemory auto-translate + Undo, Restore Seed, routes, Save | `~230 LOC` |
| `src/components/admin/hero/HeroLocaleColumn.tsx` | Create | Bilingual ID/EN field column, char counters, draft badge, 3-row pyramid inputs | `~165 LOC` |
| `src/components/admin/hero/HeroLivePreview.tsx` | Create | Live dark stage preview over `/images/hero/hero-poster.webp` with EN/ID switcher | `~135 LOC` |
| `src/components/home/VideoStoryHero.tsx` | Modify | Consume dynamic `acts?: HeroActConfig[]` mapped cleanly to active locale | `~242 LOC` |
| `src/app/page.tsx` | Modify | Stream/cache `getHeroActs()` into `<VideoStoryHero />` under `cacheComponents: true` | `~75 LOC` |
| `tests/hero.test.ts` | Create | TDD tests for defaults, href validation, normalization, mocked MyMemory (`200`/quota/timeout), memory CRUD | `~220 LOC` |
| `tests/i18n.test.ts` | Modify | Verify `t.admin.header.tabs.hero` and `t.admin.ops.hero` EN/ID parity | `~90 LOC` |

---

## 2. Dependency-Ordered Engineering Phases

### Phase 1: Schema, SSOT Types, Pure Validation & MyMemory Unit (`Test-First`)
- [x] Write failing unit tests in `tests/hero.test.ts` covering `buildDefaultHeroActs()`, `sanitizeHeroHref()` (rejecting `https://`, `//`, spaces), `normalizeHeroActUpdateInput()` (all 3 acts, char limits, Act 3 pyramid rows), and `translateHeroCopyWithMyMemory()` (mock `200`, `MYMEMORY WARNING`, `429`, `AbortError`).
- [x] Author SQL migration `supabase/migrations/20261130000001_create_hero_acts.sql` and sync `supabase/seed.sql` + `supabase/dashboard-bootstrap.sql`.
- [x] Create `src/types/hero.ts` + compact re-export in `src/types/index.ts`.
- [x] Implement `src/lib/hero-utils.ts`, `src/lib/hero-validation.ts`, and `src/lib/hero-translate.ts`.
- **Verification Gate 1:** `node --experimental-strip-types --test tests/hero.test.ts` (`0` failures) and `npm run drift:check` (`✅ No drift detected`).

### Phase 2: Dual-Mode Persistence, Auth-Guarded Server Actions & Admin i18n
- [x] Implement `src/lib/hero-data.ts` (`getHeroActs`, `saveHeroActInDatabase`, `memoryHeroStore`, `resetMemoryHeroActs`) and extend `tests/hero.test.ts` for live-fallback and offline mutation parity.
- [x] Implement `src/actions/hero.ts` (`saveHeroActAction`, `translateHeroCopyAction` gated via `resolveBackofficeActor()`, calling `updateTag('hero-acts')` + `revalidatePath('/')` + `revalidatePath('/admin/hero')`).
- [x] Add modular admin localization (`admin-hero.ts`, `admin-types.ts`, `admin-catalog.ts`, `admin-ops-types.ts`, `admin.ts`) and extend `tests/i18n.test.ts`.
- **Verification Gate 2:** `npm test` (`0` failures), `npm run drift:check`, and `npx tsc --noEmit` (`0` errors).

### Phase 3: Backoffice `/admin/hero` UI (`< 250 LOC` Strangler Slices)
- [x] Add `Homepage Hero` tab in `src/components/admin/AdminHeaderTabs.tsx`.
- [x] Create `src/components/admin/hero/HeroActionToolbar.tsx`, `HeroRoutesCard.tsx`, `HeroLocaleColumn.tsx`, `HeroLivePreview.tsx`, and `HeroEditorClient.tsx` using semantic Light/Dark Atelier tokens (`ADR-0036`), localized labels (`ADR-0041`), zero `Copy` buttons, and zero video/poster controls.
- [x] Create `src/app/admin/hero/page.tsx` wrapped cleanly in `<Suspense>`.
- **Verification Gate 3:** `npx eslint` on all touched files (`0` errors) and `npm run drift:check` (`< 250 LOC` & zero emojis).

### Phase 4: Storefront `/` Integration & Full Verification Gate
- [x] Update `src/components/home/VideoStoryHero.tsx` (`< 250` LOC) to consume `acts?: HeroActConfig[]` cleanly with fallback to `t.home.hero`, keeping `HeroVideoCanvas.tsx` untouched.
- [x] Update `src/app/page.tsx` cleanly for Next.js `16.4.6` `cacheComponents: true` (`'use cache'` + `cacheTag('hero-acts')` wrapped safely in `<Suspense>`).
- [x] Run full verification: `npm run drift:check`, `npm test`, and `npm run build:check`.
- [x] Update `CHANGELOG.md`, `docs/SESSION_STATE.md`, and mark this implementation plan `Complete`.

---

## 3. Risks & Mitigations
- **Public MyMemory rate limiting (`429` / `MYMEMORY WARNING`):** Mitigated by testing explicit warning-body detection in `tests/hero.test.ts`, returning `{ success: false, rateLimited: true }` cleanly without mutating user inputs, and allowing pure manual save at all times.
- **`VideoStoryHero.tsx` (`239` LOC) & `src/types/index.ts` (`245` LOC) headroom:** Mitigated by keeping all types in `src/types/hero.ts` and locale act resolution inside `src/lib/hero-utils.ts`.
- **Next.js `16.4.6` `cacheComponents: true` on `/`:** Verified explicitly by full `npm run build:check` in Phase 4 (`revalidateTag('hero-acts', 'max')` + `revalidatePath('/')` invalidation).

