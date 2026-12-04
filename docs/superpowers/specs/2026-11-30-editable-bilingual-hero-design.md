# Specification: Admin-Managed Bilingual Scrollytelling Hero (`/admin/hero` + Zero-Key MyMemory Translation)

- **Date:** 2026-11-30
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0047](../../adr/0047-editable-bilingual-hero-admin.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Executive Summary & Locked Scope

This specification defines full backoffice management for FGR Parfums's three homepage scrollytelling hero chapters ([VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx)) under [ADR-0047](../../adr/0047-editable-bilingual-hero-admin.md), accessible to both `admin` and `superadmin` accounts at `/admin/hero`.

### 1.1 In Scope
1. **Persistent Bilingual Hero Store (`public.hero_acts`):** Three fixed rows (`id IN (1, 2, 3)`) storing paired English (`en`) and Bahasa Indonesia (`id`) copy, fixed 3-row Act 3 olfactory pyramid data (`Top`, `Heart`, `Base`), relative CTA destination routes, and `updated_at`, with deterministic in-memory fallback (`HERO_DEFAULT_ACTS`) matching [HOME_DICTIONARY](../../../src/lib/i18n/home.ts).
2. **Backoffice `/admin/hero` Workspace + Live Preview:** Side-by-side Indonesian (`ID`) & English (`EN`) editor with shared relative route inputs, per-field character limits (`100dvh` mobile protection), a live dark storefront preview panel, `"Draft Translated"` review indicators, and `"Reset Act to Seed Default"`.
3. **Zero-Key Server-Side Translation (`Auto-Translate ID -> EN` / `EN -> ID`):** Authenticated backoffice Server Action invoking MyMemory's key-less public REST API (`$0`, zero API keys) per field with strict length bounds and quota/warning filtering. **Raw non-translating `Copy ID -> EN` / `Copy EN -> ID` buttons are omitted.**
4. **Live Storefront Integration (`/`):** `src/app/page.tsx` hydrates `<VideoStoryHero />` from `public.hero_acts` via cookie-less `createPublicSupabaseClient()` (`ADR-0042`) safely inside `cacheComponents: true`, updating both EN and ID views upon save via path/tag revalidation.

### 1.2 Explicit Non-Goals
- Uploading, replacing, or editing Hero `.mp4` videos or poster image assets (`HeroVideoCanvas.tsx` stays static).
- Creating a 4th Act or deleting Acts 1–3 (`300vh` scrollytelling geometry stays fixed per `ADR-0015`).
- Adding/deleting dynamic pyramid rows beyond 3 fixed rows on Act 3.
- Modifying `Scroll to continue`, `Pause video`, `Play video` chrome strings (`HOME_DICTIONARY`).
- Using paid/API-key translation providers (`GEMINI_API_KEY`, DeepL, OpenAI) or providing `Copy ID <-> EN` shortcuts.

---

## 2. State Machine & Operational Transitions (`/admin/hero`)

| Editor State | Trigger / Action | Guard Conditions | Outcome & Next State |
| :--- | :--- | :--- | :--- |
| **`Saved / Clean`** (active Act `1..3`) | Admin types in any `ID`, `EN`, or shared CTA href input | Active field enforces HTML `maxLength` & state trim rules on submit | `isDirty[act] = true`; updates live preview immediately; manual edit to a column clears `isDraftTranslated[act][lang] = false` |
| **Editing (`ID` or `EN`)** | Clicks **`Auto-Translate ID -> EN`** (or **`EN -> ID`**) | At least 1 text field in source language is non-empty; `!isTranslating` | Enters **`Translating`** (disables translate/save controls for active Act cleanly) -> calls `translateHeroCopyAction({ actId, from, to, copy })` |
| **`Translating` -> Success** | Server Action returns `ok: true` with translated fields | All translated strings pass non-empty / non-warning guard | Populates target column inputs, sets `isDraftTranslated[act][targetLang] = true` (blue `--info-*` badge) & `isDirty[act] = true`, preserves pre-translate snapshot for local **`Undo Auto-Translate`** |
| **`Translating` -> Partial / Failure** | Rate limit (`429`), `MYMEMORY WARNING` payload, network error, or timeout (`> 6s`) | Never mutates existing target fields when API fails | Exits `Translating`, keeps admin's typed copy untouched, shows inline `--danger-*` alert instructing manual edit or retry |
| **Draft Translated** | Admin clicks **`Undo Auto-Translate`** | Snapshot from last auto-translate exists | Restores target column to pre-translate values and clears `isDraftTranslated[act][targetLang]` |
| **Any State** | Clicks **`Restore Seed Default`** | Confirmation click / explicit button press (non-destructive until Save or immediate draft fill) | Populates active Act's `EN`, `ID`, and routes with seeded defaults (`HOME_DICTIONARY` + `/catalog` / `/journal`), marks `isDirty[act] = true` until saved |
| **Dirty (`isDirty[act] = true`)** | Switches Act tab (`1` / `2` / `3`) or leaves route | Independent per-Act state map `drafts[1..3]` held in React state | Switching Act tabs (`1` <-> `2` <-> `3`) preserves unsaved edits cleanly across tabs with a subtle dot indicator; `beforeunload` optional or explicit Save reminder |
| **Submit Save** | Clicks **`Save Hero Act`** | Validation passes: all required `EN` & `ID` fields non-empty within char limits, valid `1..3` Act ID, sanitized relative routes (`/^\/(?!\/)/`) | Upserts row in `public.hero_acts` (or `memoryHeroStore` offline), calls `revalidatePath('/')`, `revalidatePath('/admin/hero')`, clears `isDirty[act] = false` & `isDraftTranslated[act]`, renders `--ok-*` banner |

---

## 3. SSOT Contracts & Database Schema

### 3.1 New Types Slice: `src/types/hero.ts` (`< 95` LOC, Re-Exported from `src/types/index.ts` `<= 248` LOC)
```ts
import type { AppLanguage } from './i18n.ts';

export const HERO_ACT_IDS = [1, 2, 3] as const;
export type HeroActId = (typeof HERO_ACT_IDS)[number];

export interface HeroPyramidRow {
  level: string; // e.g. 'Top' | 'Heart' | 'Base'
  notes: string; // e.g. 'Frosted Citrus, Bergamot'
}

export interface HeroLocaleCopy {
  eyebrow: string;           // Used on Act 2 (<= 40 chars)
  title: string;             // Required on Acts 1, 2, 3 (<= 65 chars)
  spec: string;              // Used on Act 2 (<= 45 chars)
  body: string;              // Required on Acts 1, 2 (<= 800 chars; amended 2026-12-04)
  primaryCtaLabel: string;   // Required on Acts 1, 2, 3 (<= 32 chars)
  secondaryCtaLabel: string; // Required on Act 3 (<= 32 chars)
  pyramidNotes: HeroPyramidRow[]; // Fixed 3 rows on Act 3 (level <= 16, notes <= 48 each)
}

export interface HeroActConfig {
  id: HeroActId;
  en: HeroLocaleCopy;
  id: HeroLocaleCopy;
  primaryCtaHref: string;    // Sanitized relative path e.g. '/catalog'
  secondaryCtaHref: string;  // Sanitized relative path on Act 3 e.g. '/journal'
  updatedAt?: string;
}

export interface HeroActUpdateInput {
  id: HeroActId;
  en: HeroLocaleCopy;
  id: HeroLocaleCopy;
  primaryCtaHref: string;
  secondaryCtaHref: string;
}

export interface HeroSaveResult {
  success: boolean;
  data?: HeroActConfig;
  error?: string;
}

export interface HeroTranslateInput {
  actId: HeroActId;
  from: AppLanguage;
  to: AppLanguage;
  copy: HeroLocaleCopy;
}

export interface HeroTranslateResult {
  success: boolean;
  translated?: HeroLocaleCopy;
  error?: string;
  rateLimited?: boolean;
}
```

### 3.2 Field Length & Validation Invariants (`HERO_FIELD_LIMITS` in `src/lib/hero-utils.ts`)
- `eyebrow`: max `40` chars (required on Act `2`; coerced `''` on Acts `1`, `3`).
- `title`: max `65` chars (required non-empty on all Acts `1`, `2`, `3`).
- `spec`: max `45` chars (required on Act `2`; coerced `''` on Acts `1`, `3`).
- `body`: max `800` chars (amended `2026-12-04` from `180`; required non-empty on Acts `1`, `2`; coerced `''` on Act `3`).
- `primaryCtaLabel`: max `32` chars (required non-empty on all Acts `1`, `2`, `3`).
- `secondaryCtaLabel`: max `32` chars (required non-empty on Act `3`; coerced `''` on Acts `1`, `2`).
- `pyramidNotes`: strictly `3` rows on Act `3` (`row.level` `1..16` chars, `row.notes` `1..48` chars); empty `[]` on Acts `1`, `2`.
- `primaryCtaHref` & `secondaryCtaHref`: must trim cleanly to start with `/` (`/^\/(?!\/)/`), length `1..120`, zero whitespace/control characters, rejecting `javascript:`, `data:`, `http:`, `https:`, or `//` open redirects (`secondaryCtaHref` coerced `''` on Acts `1`, `2`, validated required on Act `3`).

### 3.3 SQL Migration (`supabase/migrations/20261130000001_create_hero_acts.sql`) + `seed.sql` / `dashboard-bootstrap.sql` Parity
```sql
BEGIN;

CREATE TABLE IF NOT EXISTS public.hero_acts (
  id SMALLINT PRIMARY KEY CHECK (id IN (1, 2, 3)),
  eyebrow_en TEXT NOT NULL DEFAULT '',
  eyebrow_id TEXT NOT NULL DEFAULT '',
  title_en TEXT NOT NULL DEFAULT '',
  title_id TEXT NOT NULL DEFAULT '',
  spec_en TEXT NOT NULL DEFAULT '',
  spec_id TEXT NOT NULL DEFAULT '',
  body_en TEXT NOT NULL DEFAULT '',
  body_id TEXT NOT NULL DEFAULT '',
  primary_cta_label_en TEXT NOT NULL DEFAULT '',
  primary_cta_label_id TEXT NOT NULL DEFAULT '',
  primary_cta_href TEXT NOT NULL DEFAULT '/catalog',
  secondary_cta_label_en TEXT NOT NULL DEFAULT '',
  secondary_cta_label_id TEXT NOT NULL DEFAULT '',
  secondary_cta_href TEXT NOT NULL DEFAULT '',
  pyramid_rows_en JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_en) = 'array'),
  pyramid_rows_id JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(pyramid_rows_id) = 'array'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS update_hero_acts_updated_at ON public.hero_acts;
CREATE TRIGGER update_hero_acts_updated_at
  BEFORE UPDATE ON public.hero_acts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.hero_acts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public hero acts readable by everyone" ON public.hero_acts;
CREATE POLICY "Public hero acts readable by everyone"
  ON public.hero_acts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Backoffice manages hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice manages hero acts"
  ON public.hero_acts FOR INSERT
  TO authenticated
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

DROP POLICY IF EXISTS "Backoffice updates hero acts" ON public.hero_acts;
CREATE POLICY "Backoffice updates hero acts"
  ON public.hero_acts FOR UPDATE
  TO authenticated
  USING (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'))
  WITH CHECK (COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin'));

REVOKE ALL ON TABLE public.hero_acts FROM anon, authenticated;
GRANT SELECT ON TABLE public.hero_acts TO anon, authenticated;
GRANT INSERT, UPDATE ON TABLE public.hero_acts TO authenticated;
GRANT ALL ON TABLE public.hero_acts TO service_role;

-- Idempotent seed of Acts 1..3 matching HOME_DICTIONARY defaults (ON CONFLICT (id) DO NOTHING)
-- Also replicated identically inside supabase/seed.sql and supabase/dashboard-bootstrap.sql.

COMMIT;
```

---

## 4. Pure Helpers, Translation Engine, Actions & Failure Recovery

### 4.1 Pure Defaults & Validation (`src/lib/hero-utils.ts`, `< 175` LOC)
- **`buildDefaultHeroActs(): HeroActConfig[]`** — Derives seeded default `Act 1..3` objects directly from [HOME_DICTIONARY](../../../src/lib/i18n/home.ts) (`en.hero` & `id.hero` + `/catalog` & `/journal` routes) so default copy never drifts across two sources.
- **`sanitizeHeroHref(href: string): { valid: boolean; value: string; error?: string }`** — Trims whitespace and accepts strictly single-slash internal paths (`/^\/(?!\/)/`, `1..120` chars, no whitespace/control chars).
- **`normalizeHeroActUpdateInput(input: HeroActUpdateInput): { valid: true; data: HeroActConfig } | { valid: false; error: string }`** — Validates `id` in `[1, 2, 3]`, trims strings, zeroes unused fields for each Act, verifies Act-specific required non-empty strings in both `en` & `id`, enforces `HERO_FIELD_LIMITS`, validates 3 pyramid rows on Act 3, and validates `primaryCtaHref` + Act 3 `secondaryCtaHref`.
- **`mapDbRowToHeroAct(row: RawHeroActRow): HeroActConfig`** — Safely maps Supabase JSON/columns with deterministic fallback per field to `buildDefaultHeroActs()`, preventing corrupt/empty DB values from breaking rendering on `/`.

### 4.2 Zero-Key MyMemory Translation Helper (`src/lib/hero-translate.ts`, `< 135` LOC)
- **`translateHeroCopyWithMyMemory(input: HeroTranslateInput, fetcher?: typeof fetch): Promise<HeroTranslateResult>`**
  - Validates `from !== to` and extracts active translatable strings for `actId` (`title`, `primaryCtaLabel`, plus Act 2 `eyebrow`/`spec`/`body`, Act 1 `body`, Act 3 `secondaryCtaLabel` + `pyramidNotes[].level` & `.notes`). Empty strings stay `''` without querying.
  - Queries `https://api.mymemory.translated.net/get?q=<encoded>&langpair=<from>|<to>` with `AbortSignal.timeout(6000)` per non-empty field (automatically chunked cleanly at `<= 450` chars/segment via `splitTranslationChunks` so `800`-char narrative copy never exceeds MyMemory's `500`-char GET limit; capped sequential promises with fail-fast on `429` or `MYMEMORY WARNING`).
  - **MyMemory Quota/Error Guards:** Rejects HTTP `!= 200`, `json.responseStatus && Number(json.responseStatus) !== 200`, empty strings, or any string containing `'MYMEMORY WARNING'` (case-insensitive), returning `{ success: false, rateLimited: true, error }`.
  - Truncates/clamps translated string cleanly only if needed? **No — leaves full returned string in draft state so `maxLength` UI pill / validation highlights it cleanly if slightly over limit, allowing human editing** (or safely trims `translate` whitespace + decodes basic HTML entities `&amp;` / `&#39;` / `&quot;`).

### 4.3 Dual-Mode Persistence (`src/lib/hero-data.ts`, `< 150` LOC)
- **`memoryHeroStore` + `resetMemoryHeroActs()`** — In-memory seeded store for offline/test execution.
- **`getHeroActs(): Promise<HeroActConfig[]>`** — When `isSupabaseConfigured()`, queries `createPublicSupabaseClient().from('hero_acts').select('*').order('id', { ascending: true })` (cookie-less anonymous read, `ADR-0042`), returning merged acts `1..3` sorted ascending with field-level safe defaults; falls back to `memoryHeroStore` on network exception or unconfigured env.
- **`saveHeroActInDatabase(input: HeroActUpdateInput): Promise<HeroSaveResult>`** — Validates `normalizeHeroActUpdateInput(input)`. When `isSupabaseConfigured()`, calls authenticated `createServerSupabaseClient()` `.from('hero_acts').upsert(..., { onConflict: 'id' }).select('*').single()` (enforced by RLS for `'admin' | 'superadmin'`), syncing `memoryHeroStore` on success.

### 4.4 Server Actions (`src/actions/hero.ts`, `< 95` LOC)
- **`saveHeroActAction(input: HeroActUpdateInput): Promise<HeroSaveResult>`**
  - First verifies `const actor = await resolveBackofficeActor()` (`'admin' | 'superadmin'`, `isActive === true`); returns `{ success: false, error: 'Unauthorized' }` on fail closed.
  - Calls `saveHeroActInDatabase(input)`. On success calls `revalidatePath('/')`, `revalidatePath('/admin/hero')`, and `revalidateTag('hero-acts', 'max')` if cached wrapper uses `cacheTag`.
- **`translateHeroCopyAction(input: HeroTranslateInput): Promise<HeroTranslateResult>`**
  - Verifies `const actor = await resolveBackofficeActor()` so anonymous callers cannot abuse Server Action endpoints as an unauthenticated translation proxy.
  - Calls `translateHeroCopyWithMyMemory(input)` and returns translated draft copy without touching DB or `revalidatePath`.

### 4.5 Failure & Recovery Modes

| Failure Condition | Exact System Behavior |
| :--- | :--- |
| **MyMemory HTTP `429` or `MYMEMORY WARNING` quota exhausted** | Returns `{ success: false, rateLimited: true }`. Form retains all user-entered `ID` and `EN` values unchanged; renders recoverable `--danger-*` alert instructing admin to edit manually or retry later. |
| **MyMemory network timeout (`> 6s`) or DNS failure** | `AbortSignal.timeout(6000)` aborts cleanly; action catches error cleanly without `500` crash, preserves form state, surfaces localized timeout alert. |
| **Admin submits invalid relative href (`https://...` or `//evil.com`) or empty required field** | Blocked both in inline client validation and server `normalizeHeroActUpdateInput()`, highlighting exact error cleanly (`--danger-*`) without DB write. |
| **Supabase table empty or query error on public homepage `/`** | `getHeroActs()` returns seeded `buildDefaultHeroActs()` so `/` always renders complete bilingual scrollytelling hero with zero blank gaps. |
| **Authenticated session expires before clicking Save** | `resolveBackofficeActor()` returns `null`; Server Action returns localized unauthorized error cleanly without losing unsaved text typed in browser state. |

---

## 5. UI Architecture, Storefront Wiring, Acceptance Criteria & Verification

### 5.1 File & Component Decomposition (All `< 250 LOC`, `ADR-0036` Tokens, `ADR-0041` EN/ID, Zero Emojis)
1. **Admin Navigation & Header Dict:**
   - Extend `AdminPageSection` in `src/lib/i18n/admin-types.ts` with `'hero'`; add `hero` tab (`"Homepage Hero"` / `"Hero Beranda"`) in [AdminHeaderTabs.tsx](../../../src/components/admin/AdminHeaderTabs.tsx) and EN/ID strings in modular `src/lib/i18n/admin-hero.ts` (`< 160` LOC) merged cleanly into [admin.ts](../../../src/lib/i18n/admin.ts).
2. **`/admin/hero` Route & Modular Editor Components:**
   - `src/app/admin/hero/page.tsx` (`< 45` LOC): Wrapped in `<Suspense>`, renders `AdminPageHeader section="hero"` + `<HeroEditorContent />` calling `getHeroActs()` and verifying backoffice session context cleanly.
   - `src/components/admin/hero/HeroEditorClient.tsx` (`< 230` LOC): Coordinates Act `01–03` tabs, per-Act dirty/draft badges, `Auto-Translate ID -> EN` / `EN -> ID`, `Undo Auto-Translate`, `Restore Seed Default`, shared relative route inputs, Save action, and status banners.
   - `src/components/admin/hero/HeroLocaleColumn.tsx` (`< 165` LOC): Reusable column component for `'id'` or `'en'` inputs, character counters (`len/max`), `Draft Translated` badge, and Act 3 fixed 3-row pyramid input grid (`level` + `notes`).
   - `src/components/admin/hero/HeroLivePreview.tsx` (`< 135` LOC): Compact live dark stage preview over `/images/hero/hero-poster.webp` with `EN | ID` preview toggle verifying how the active Act reads before publishing.
3. **Storefront Integration (`src/app/page.tsx` & `src/components/home/VideoStoryHero.tsx`):**
   - Modify [VideoStoryHero.tsx](../../../src/components/home/VideoStoryHero.tsx) (`<= 245` LOC) to accept optional `acts?: HeroActConfig[]`, resolving `acts[0..2]` for `language` (`'en' | 'id'`) and falling back cleanly to `t.home.hero` when omitted.
   - Wrap `<HeroSection />` in `src/app/page.tsx` with Next.js `'use cache'` + `cacheTag('hero-acts')` inside `<Suspense fallback={<VideoStoryHero />}>` (or poster-only non-flashing shell verified during `next build` under `cacheComponents: true`).

### 5.2 Acceptance Criteria
- [ ] Both `admin` and `superadmin` users can navigate to `/admin/hero`, inspect Act 1–3 copy in EN and ID, edit text + CTA routes + Act 3 pyramid rows, auto-translate `ID -> EN` and `EN -> ID` without any API key configured, undo/edit drafts manually, restore seed defaults, and save to Postgres (`public.hero_acts`) or in-memory store.
- [ ] Zero `Copy ID -> EN` / `Copy EN -> ID` buttons and zero video/poster upload controls appear in `/admin/hero`.
- [ ] Unauthenticated users, `customer` sessions, or invalid relative CTA hrefs cannot mutate `public.hero_acts` or trigger `translateHeroCopyAction`.
- [ ] Saving an Act updates live storefront `/` in both `EN` and `ID` views cleanly across reloads (`revalidatePath('/')`) while preserving existing `.mp4` dual-video crossfade (`HeroVideoCanvas.tsx`).
- [ ] All unit tests (`tests/hero.test.ts`, `tests/i18n.test.ts`), `npm run drift:check` (`< 250` LOC & zero emojis), `npm test`, and `npm run build:check` pass cleanly (`0` failures).

