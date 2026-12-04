# ADR-0047: Admin-Managed Bilingual Scrollytelling Hero (`/admin/hero` + Zero-Key MyMemory Draft Translation)

- **Status:** Accepted
- **Date:** 2026-11-30
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0015, ADR-0019, ADR-0036, ADR-0041, ADR-0042, ADR-0043

---

<!-- Sections added incrementally per file-first, content-second protocol -->

## 1. Context & Business Problem

Under `ADR-0015` and `ADR-0041`, the homepage scrollytelling hero ([VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx), `239` LOC) reads all three narrative acts (`Act 1`, `Act 2`, `Act 3`), the Act 3 olfactory pyramid rows, and CTA labels statically from [HOME_DICTIONARY](../../src/lib/i18n/home.ts) (`hero`) while pointing CTAs directly to hardcoded `/catalog` and `/journal` routes. Unlike catalog fragrances, master notes, bespoke vessels, and journal essays—which are already manageable by backoffice staff via `/admin` (`ADR-0042`, `ADR-0043`)—changing campaign headlines, featured signature bottle text (`After Sunrise`), or seasonal promotions in the hero currently requires code changes and redeployment.

Four business, operational, and architectural constraints govern how Hero management must work:

1. **Bilingual Authoring Without Paid AI API Keys:** The store targets bilingual visitors (`EN` default / `ID` toggle per `ADR-0041`). Store owners or admins may prefer drafting copy in Bahasa Indonesia first or English first, then generating an automated draft in the opposite language for editorial refinement—**without provisioning or billing a Gemini/DeepL API key**. User feedback also explicitly ruled out non-translating "Copy ID -> EN" / "Copy EN -> ID" buttons in the admin UI.
2. **Scoped Content Boundary & Viewport Safety (`100dvh` Sticky Stage):** Only narrative text fields, Act 3 pyramid rows, and CTA labels/destination routes may be edited; background dual `.mp4` videos and `hero-poster` media ([HeroVideoCanvas.tsx](../../src/components/home/HeroVideoCanvas.tsx)) remain static so heavy video assets and scrollytelling timing cannot break. Unbounded headlines or arbitrary acts would overflow mobile `sticky top-0 h-[100dvh]` viewports or desynchronize scroll math (`300vh` track, `col-start-1 row-start-1`).
3. **Access Control & Dual-Mode Parity (`ADR-0042`, `ADR-0043`):** Both `admin` and `superadmin` accounts must be able to read and update Hero copy (`COALESCE(..., '') IN ('admin', 'superadmin')` in RLS, consistent with catalog/notes/vessels/journal), while anonymous visitors read published Hero content cleanly. Offline/unconfigured environments must still function deterministically using seeded `HOME_DICTIONARY` defaults.
4. **Next.js 16 `cacheComponents: true` & `< 250 LOC` Budget:** `src/app/page.tsx` renders `<VideoStoryHero />` above the fold under `cacheComponents: true` and `partialPrefetching: true` ([next.config.ts](../../next.config.ts)). Reading Supabase on `/` must respect Next.js 16 caching/Suspense rules without flash of hardcoded default text or breaking LCP, and [VideoStoryHero.tsx](../../src/components/home/VideoStoryHero.tsx) (`239` LOC) + [src/types/index.ts](../../src/types/index.ts) (`245` LOC) have tight headroom below the `250` LOC invariant (`scripts/drift-check.ts`).

---

## 2. Options Considered

### Option 1 (Chosen): Fixed 3-Act `public.hero_acts` Schema + `/admin/hero` Side-by-Side Editor + Zero-Key MyMemory Server-Side Draft Translation
- **Schema & Storage (`public.hero_acts`):** Create a dedicated, fixed-slot table (`id SMALLINT PRIMARY KEY CHECK (id IN (1, 2, 3))`, mirroring `bespoke_vessels` slot IDs under `ADR-0040`) storing bilingual text columns (`title_en`, `title_id`, `body_en`, `body_id`, `eyebrow_en`, `eyebrow_id`, `spec_en`, `spec_id`, `primary_cta_label_en`, `primary_cta_label_id`, `secondary_cta_label_en`, `secondary_cta_label_id`), language-independent relative CTA routes (`primary_cta_href`, `secondary_cta_href`), structured Act 3 `pyramid_rows_en` / `pyramid_rows_id` (`JSONB` capped at 4 rows), and `updated_at`. Video assets remain hardcoded in `HeroVideoCanvas.tsx`.
- **Translation Mechanism (Zero-Key Server Action):** `/admin/hero` presents side-by-side Bahasa Indonesia (`ID`) and English (`EN`) editors for Acts 1–3 with per-field character limits, **without** non-translating `Copy` buttons. Clicking **Auto-Translate ID -> EN** or **Auto-Translate EN -> ID** invokes an authenticated Server Action (`src/actions/hero.ts`) calling MyMemory's public REST API (`api.mymemory.translated.net`) with automatic sentence/word chunking (`<= 450` chars per HTTP request so narrative body fields up to `800` chars never exceed MyMemory's 500-char limit), validating against HTTP errors and `MYMEMORY WARNING` quota strings, and populating editable form fields marked with a visible `"Draft Translated"` review indicator before the admin saves.
- **Pros:** `$0` infrastructure cost, zero env secrets/API keys to provision or rotate, supports true bidirectional drafting (`ID -> EN` and `EN -> ID`) with human tone review, preserves strict RLS (`('admin', 'superadmin')`), and degrades gracefully to manual editing if MyMemory is rate-limited (`5,000`–`50,000` chars/day free tier) or offline.
- **Cons / Risks:** Public MyMemory MT can hit anonymous IP quota limits or produce literal translations that miss artisanal perfumery tone if admins click Save without reviewing drafts; requires strict validation against `"MYMEMORY WARNING"` text responses so quota notices never corrupt saved database fields.

### Option 2: Fixed 3-Act `public.hero_acts` Schema + Pure Manual Side-by-Side Editor (Zero External API)
- Identical database schema, storefront hydration, and `/admin/hero` side-by-side form layout to Option 1, but omits all automated translation requests so admins author or paste both Bahasa Indonesia and English copy manually.
- **Pros:** Zero third-party network latency/failures, zero literal machine-translation artifacts, and slightly smaller server-action surface.
- **Cons / Risks:** Forces staff to switch out to external translator tabs for every headline or body edit, adding operational friction for small campaign updates.

### Option 3 (Rejected): Key-Gated Generative / Proprietary MT (`GEMINI_API_KEY` or DeepL API) + Generic `site_settings` JSON Store
- Stores hero JSON inside a generic `site_settings` key-value table and translates via an external API key configured in `.env`.
- **Pros:** Higher brand-voice nuance via custom system prompts (`GEMINI_API_KEY`).
- **Cons / Risks:** Explicitly rejected due to API key provisioning, billing/quota configuration burden, and secret-rotation overhead; unstructured JSON key-value bags also weaken SQL constraints compared to explicit typed columns on `public.hero_acts`.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: `hero_acts` + Key-Less MyMemory Draft **(Chosen)** | Option 2: `hero_acts` + Pure Manual Entry | Option 3: `GEMINI_API_KEY` / DeepL + Generic JSON **(Rejected)** |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** — Zero API keys to configure; non-blocking manual fallback if free quota/network degrades | Highest uptime predictability, slower single-admin workflow when drafting bilingual copy | Requires managing external API keys, billing alerts, and secret rotation across environments |
| **Engineering Cost & `< 250 LOC` Compliance** | **Low-Moderate** — Dedicated `hero-translate.ts` + `hero-data.ts` + compact editor slices keep all modules `< 250 LOC` | Lowest action count (`hero-translate.ts` omitted) | Adds SDK/secret config + unstructured schema parsing |
| **Data Integrity, Security & Performance** | **Strong** — Typed slot table `id IN (1, 2, 3)`, server auth gate on translation action, sanitized relative CTA routes, strict `100dvh` bounds | Same strong schema & security | Harder to constrain arbitrary JSON structures via Postgres `CHECK` constraints |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Fixed 3-Act `public.hero_acts` Schema + `/admin/hero` Side-by-Side Editor + Zero-Key MyMemory Server-Side Draft Translation**.

1. **SSOT Domain Types (`src/types/hero.ts` & `src/types/index.ts`):**
   - Author hero CMS contracts (`HeroActId = 1 | 2 | 3`, `HeroPyramidRow`, `HeroLocaleCopy`, `HeroActConfig`, `HeroActUpdateInput`, `HeroTranslateResult`) inside `src/types/hero.ts` and re-export them from [src/types/index.ts](../../src/types/index.ts), keeping every module strictly `< 250 LOC`.
2. **PostgreSQL `public.hero_acts` Schema & RLS (`supabase/migrations/20261130000001_create_hero_acts.sql`):**
   - Fixed 3 rows (`id SMALLINT PRIMARY KEY CHECK (id IN (1, 2, 3))`) storing paired English/Indonesian text fields, relative CTA hrefs, `pyramid_rows_en JSONB`, `pyramid_rows_id JSONB`, `updated_at TIMESTAMPTZ`, and idempotent seed values matching [HOME_DICTIONARY](../../src/lib/i18n/home.ts).
   - Enable RLS with public `SELECT` (`TO anon, authenticated` `USING (true)`), backoffice `INSERT` / `UPDATE` (`TO authenticated` requiring `COALESCE((SELECT auth.jwt() -> 'app_metadata' ->> 'role'), '') IN ('admin', 'superadmin')`), `REVOKE DELETE`, and full `service_role` grant synced cleanly into [supabase/seed.sql](../../supabase/seed.sql) and [supabase/dashboard-bootstrap.sql](../../supabase/dashboard-bootstrap.sql).
3. **Server-Side Zero-Key MyMemory Translation & Strict Validation (`src/lib/hero-translate.ts`, `src/lib/hero-utils.ts`, `src/actions/hero.ts`):**
   - Translation executes exclusively through an authenticated backoffice Server Action (`isBackofficeRole` / `resolveBackofficeActor`) calling `https://api.mymemory.translated.net/get` with `AbortSignal.timeout` (auto-chunked cleanly at `<= 450` chars/segment for long fields), per-field character caps (`title <= 65`, `eyebrow <= 40`, `spec <= 45`, `body <= 800`, `cta <= 32`, `pyramid row <= 48`, max `4` rows), relative route validation (`primaryCtaHref` / `secondaryCtaHref` starting cleanly with `/` inside app origins), and response guards rejecting HTTP failures or `MYMEMORY WARNING` payloads without mutating user inputs.
   - Admin UI displays a `"Draft Translated"` review badge whenever fields are populated automatically and **omits** raw non-translating `Copy ID -> EN` / `Copy EN -> ID` buttons.
4. **Storefront Rendering, Video Media Isolation & Revalidation (`src/app/page.tsx`, `src/components/home/VideoStoryHero.tsx`):**
   - Dual `.mp4` background videos and poster fallback ([HeroVideoCanvas.tsx](../../src/components/home/HeroVideoCanvas.tsx)) remain hardcoded and non-editable from `/admin`.
   - `src/app/page.tsx` fetches `getHeroActs()` via cookie-less `createPublicSupabaseClient()` (`ADR-0042`) safely alongside Next.js 16 `cacheComponents: true`, falling back deterministically to `HOME_DICTIONARY` defaults in offline mode, while `saveHeroActAction` calls `revalidatePath('/')` and `revalidatePath('/admin/hero')`.
   - `chrome` labels (`scrollToContinue`, `pauseVideo`, `playVideo`) remain managed inside `HOME_DICTIONARY` (`src/lib/i18n/home.ts`).

---

## 5. Consequences & Flagged Technical Debt

### Positive
- Empowers both `admin` and `superadmin` users to update all 3 Hero narrative acts, Act 3 pyramid rows, and CTA links in both `EN` and `ID` without developer deployments or API key management.
- Protects the `100dvh` scrollytelling video canvas (`ADR-0015`) from layout overflow, broken video streams, or unsafe external CTA URLs via schema slots, strict length bounds, and server validation.

### Accepted Negative Consequences / Flagged Technical Debt
- **TECH DEBT — Public MyMemory Free Tier Daily Limits & Machine Phrasing:** Anonymous MyMemory requests share a daily public quota (`~5,000` chars/day per source IP, or `50,000` chars/day if a contact `email` parameter is supplied cleanly via optional server env later) and may return overly literal Indonesian/English perfumery phrasing; human review in the side-by-side editor remains required before saving, and manual editing always remains available if MyMemory rate-limits.
- **TECH DEBT — Storefront Static/Cache Boundary vs Instant Drafts (`cacheComponents: true`):** Balancing instant hero paint (`LCP`) with live DB hero text on `/` under Next.js `16.4.6` `cacheComponents: true` requires verifying the clean `<Suspense>` / `'use cache'` boundary during Spec & Plan design so updated acts render reliably without an unstyled or conflicting text flash.

