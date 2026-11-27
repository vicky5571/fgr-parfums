# ADR-0030: Homepage Olfactory Guide Section Architecture

- **Status:** Accepted
- **Date:** 2026-11-25
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0002, ADR-0003, ADR-0007, ADR-0011, ADR-0016, ADR-0023

---

## 1. Context & Business Problem

On `src/app/page.tsx`, the homepage presently flows from visual storytelling (`VideoStoryHero`, `ProductHighlightShowcase`, `BrandManifesto`) straight into `EditorialTeasers`, which showcases only **one** latest journal article (`latestArticle`) alongside the Bespoke teaser.

Three product and technical limitations emerge for first-time visitors:
1. **No Structured Beginner Entry Ramp:** Visitors unfamiliar with perfumery (how Top/Heart/Base pyramid notes evolve, Eau de Parfum 20% vs Extrait de Parfum 35% longevity, or proper pulse-point application rituals) lack a quick 1-2-3 educational guide below `BrandManifesto` before entering `/catalog` or `/bespoke`.
2. **Homepage CMS Sync Gap (`src/app/page.tsx` Line 13):** `HomePage` synchronously calls `getAllArticles()` (reading in-memory `MOCK_JOURNAL_ARTICLES`) rather than `await fetchLiveArticles()` (used by `/journal`). Consequently, articles published or edited in `/admin/journal` fail to appear on `/`, even though `src/actions/journal.ts` already invokes `revalidatePath('/')`.
3. **Portfolio Fit Constraints:**
   - FRG Parfume offers **EDP (20%)** and **Extrait de Parfum (35%)**—adapting competitor copy referencing "EDT vs EDP" or a hardcoded "8 articles" count (when `mock-journal.ts` seeds 3) would confuse buyers.
   - The new band must preserve Dual-Canvas theming (`--bg`, `--surface`, `--line`, `--ink`, `--muted`, `--accent` per ADR-0003), `< 250 LOC` file bounds, and zero external dependencies.

---

## 2. Options Considered

### Option 1: Refocus `EditorialTeasers` into Bespoke/Provenance Strip + Guide Section
- Place the new Olfactory Guide card directly below `BrandManifesto` and rewrite `EditorialTeasers.tsx` below it to either remove its left `/journal` panel or filter it strictly to provenance articles.
- **Trade-offs:** Eliminates competing `/journal` promos cleanly, but alters ADR-0011's established `EditorialTeasers` split contract and touches existing component markup unnecessarily.

### Option 2: Additive Live-Fed `OlfactoryGuideSection` Above Untouched `EditorialTeasers` (Chosen)
- Insert a dedicated, framed two-column `OlfactoryGuideSection` component directly beneath `<BrandManifesto />` and immediately above an **untouched** `<EditorialTeasers />` inside `src/app/page.tsx`.
- Upgrade `HomePage` to `async` calling `await fetchLiveArticles()` cleanly, passing:
  - Up to 3 curated guide articles (prioritizing `OLFACTIVE_GUIDE` and `RITUAL` categories, gracefully falling back to other published articles) into `<OlfactoryGuideSection articles={guideArticles} />`.
  - `articles[0]` into `<EditorialTeasers latestArticle={latestArticle} />`.
- **Trade-offs:** Preserves zero regression on `EditorialTeasers` (keeping ADR-0011 intact), links directly to `/journal/[slug]` and `/journal` via the existing `/admin/journal` CMS (zero new DB tables or routes), and accepts minor vertical scroll growth + two distinct `/` links toward `/journal` (one beginner 01-03 curriculum, one latest-story teaser).

### Option 3: Standalone Hardcoded `"Kelas Parfum 101"` Data Source / Dedicated DB Table
- Create a separate `/kelas-parfum` route and static data module or DB table isolated from `/admin/journal`.
- **Trade-offs:** Keeps curriculum fully separate from magazine stories, but duplicates CMS CRUD, breaks DRY/YAGNI when `JournalCategory` already includes `OLFACTIVE_GUIDE` and `RITUAL`, and leaves `/admin/journal` out of control.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Refocus `EditorialTeasers` + Guide | Option 2: Additive Band Above Untouched `EditorialTeasers` (Chosen) | Option 3: Standalone `/kelas-parfum` CMS |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | High (single destination flow, modifies ADR-0011 split) | **High** (zero regression on `EditorialTeasers`; instant `/admin/journal` updates + rollback) | Low (dual CMS maintenance; stale copy risk) |
| **Engineering Cost & `< 250 LOC` Compliance** | Moderate (refactors `EditorialTeasers.tsx`) | **Very Low** (1 isolated `< 120 LOC` component + `page.tsx` wiring) | High (new table/actions/admin route) |
| **Data Integrity & Performance** | Strong | **Strong** (0 new DB tables; `content-visibility: auto`; static server HTML with `revalidatePath('/')`) | Redundant tables / sync drift |

---

## 4. Decision & Architectural Contracts

We adopt **Option 2: Additive Live-Fed `OlfactoryGuideSection` Above Untouched `EditorialTeasers`**.

### 4.1 Homepage Flow & Live Sync (`src/app/page.tsx`)
1. Section cadence becomes:
   `VideoStoryHero` $\rightarrow$ `ApothecaryTicker` $\rightarrow$ `ProductHighlightShowcase` $\rightarrow$ `BrandManifesto` $\rightarrow$ **`OlfactoryGuideSection`** $\rightarrow$ `EditorialTeasers` $\rightarrow$ `Footer`.
2. `HomePage` converts to an `async` Server Component calling `await fetchLiveArticles()` (resolving live Supabase articles edited in `/admin/journal`, with automatic fallback to `getAllArticles()` offline), closing the static mock-only read gap while keeping `revalidatePath('/')` from `src/actions/journal.ts` active.

### 4.2 Pure Guide Selection Contract (`selectGuideArticles` in `src/lib/journal.ts` / `journal-utils.ts`)
- Filters `articles.filter((a) => a.isPublished !== false)`.
- Selects up to `3` items prioritizing beginner-focused categories (`OLFACTIVE_GUIDE`, `RITUAL`), backfilling any remaining slots up to 3 from other published categories (`CRAFT`, `PROVENANCE`) so the list never renders sparsely when guides exist.
- Pure and unit-tested without DOM/Supabase runtime dependencies.

### 4.3 Dual-Canvas Presentation Contract (`src/components/home/OlfactoryGuideSection.tsx`)
- Zero client state or JavaScript event listeners (renders pure static SSR HTML with CSS hover transitions and optional `content-visibility: auto`).
- Uses FRG design tokens exclusively (`--surface`, `--line`, `--ink`, `--muted`, `--accent`) per ADR-0003 so Light Atelier (`#1A00AA` / `#F6F6F7`) and Dark Noir (`#8F80FF` / `#111113`) render cleanly.
- Left column: inline SVG concentric horizon arcs motif (`--accent`), eyebrow `"Panduan Olfaktori"`, display serif heading (`"Baru mengenal dunia parfum?"`), honest non-numeric copy highlighting FRG's concentrations and notes, and contrast pill `<Link href="/journal">` (`"Buka Panduan Parfum"`).
- Right column: hairline-divided indexed rows (`01`, `02`, `03`) linking each entry directly to `/journal/${article.slug}` with hover chevron reveal.
- `EditorialTeasers.tsx` remains structurally unmodified beneath it.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Provides newcomers a clear, accessible 3-step fragrance entry point right below `BrandManifesto` without bloating bundle size or adding CMS maintenance overhead.
- Unlocks live CMS publishing on `/` via `await fetchLiveArticles()`, aligning homepage teasers with `/journal`.
- Zero regressions to `EditorialTeasers.tsx` or `ADR-0011`.

### Accepted Negative Consequences / Technical Debt
- Adds one additional vertical section above `EditorialTeasers`, increasing homepage scroll height slightly (~450px on desktop).
- Two distinct homepage blocks (`OlfactoryGuideSection` and the left half of `EditorialTeasers`) both navigate toward `/journal` (`01–03` beginner guides vs single latest editorial highlight). If editorial redundancy feels unnecessary later, `EditorialTeasers` can easily switch to a Provenance-only or Bespoke-only band per Option 1 without touching `OlfactoryGuideSection`.
