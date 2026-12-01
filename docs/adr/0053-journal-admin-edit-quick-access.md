# ADR-0053: Journal Quick-Edit Admin Button & Shared Polymorphic Quick-Edit Primitive

- **Status:** Accepted (`Checkpoint 1` Approved — Option 1 Selected)
- **Date:** 2026-12-01
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0014, ADR-0016, ADR-0019, ADR-0041, ADR-0042, ADR-0043, ADR-0045, ADR-0051, ADR-0052

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Context & Business Problem

Authenticated `admin` and `superadmin` curators inspecting the fragrance journal feed (`/journal`) or an individual essay (`/journal/[slug]`) currently have no direct shortcut to open that essay's editor (`/admin/journal/[id]/edit`) while browsing the public storefront. Under [ADR-0052](0052-product-detail-admin-edit-quick-access.md), products (`/products/[slug]` and `/catalog`) already expose a circular Pencil quick-edit button powered by the singleton `useIsBackofficeUser()` store (`src/lib/use-backoffice-auth.ts`). Extending this capability to Journal exposes two architectural questions:
1. How to avoid duplicating the SVG icon, styling, `.touch-target`, and `useIsBackofficeUser()` boilerplate inside a separate domain component alongside `AdminProductEditButton.tsx`.
2. How to mount the quick-edit trigger on `/journal` ([JournalFeedClient.tsx](../../src/components/journal/JournalFeedClient.tsx)) where both the Featured Essay (`lines 47-85`) and every Archive List item (`lines 103-136`) currently wrap the entire row in a full-card `<Link href={\`/journal/${article.slug}\`}>`, where inserting an `<a>` inside `<Link>` would produce invalid nested anchors.
3. Public storefront routes (`/journal`, `/journal/[slug]`, and `/`) must preserve `○ Static` prerendering (`ADR-0019`, zero `cookies()`/`headers()`), and homepage `EditorialTeasers.tsx` remains clean for B2C storytelling.

---

## 2. Options Considered

### Option 1 (Chosen): Shared Polymorphic `AdminQuickEditButton` + Journal Detail (`/journal/[slug]`) & Stretched-Link Feed (`/journal`)
- Extract the UI primitive from [`src/components/product/AdminProductEditButton.tsx`](../../src/components/product/AdminProductEditButton.tsx) into [`src/components/common/AdminQuickEditButton.tsx`](../../src/components/common/AdminQuickEditButton.tsx) accepting `{ href: string; ariaLabel: string; variant?: 'detail' | 'section' | 'card' }`, consuming the existing `useIsBackofficeUser()` singleton (`src/lib/use-backoffice-auth.ts`). Keep `AdminProductEditButton.tsx` as a thin domain adapter (`< 20` LOC) or migrate call sites cleanly without changing product visuals.
- Add `editArticleAria: (title: string) => string` to EN/ID messages in [`src/lib/i18n/journal-cart.ts`](../../src/lib/i18n/journal-cart.ts).
- Mount `<AdminQuickEditButton variant="section" />` aligned right beside `<h1>` inside [`JournalArticleClient.tsx`](../../src/components/journal/JournalArticleClient.tsx) (`/journal/[slug]`).
- Restructure featured (`<h2>`) and archive (`<h3>`) cards in [`JournalFeedClient.tsx`](../../src/components/journal/JournalFeedClient.tsx) (`/journal`) from outer `<Link>` wrappers into `<article>` containers with stretched-overlay `<Link>` inside the title (`after:z-10`) and sibling `<AdminQuickEditButton variant="card" />` at `z-20`, while leaving homepage `EditorialTeasers.tsx` unchanged.
- **Pros:** Zero duplicated Pencil SVG/token/auth logic; O(1) singleton auth check regardless of feed length; unified quick-edit UX across Products & Journal; static `○` routes preserved.
- **Cons / Risks:** Refactoring `JournalFeedClient.tsx` (`142` LOC -> ~160 LOC) requires disciplined layer `z-index` verification so image hover scaling (`group-hover:scale-[1.03]`) and title link underline hover keep functioning intact under `<article>`.

### Option 2: Domain-Specific Duplicate `AdminJournalEditButton.tsx`
- Leave `AdminProductEditButton.tsx` untouched and create a standalone `src/components/journal/AdminJournalEditButton.tsx` (`~55` LOC) duplicating the SVG Pencil button, tokens, and `useIsBackofficeUser()` guard.
- **Cons:** Violates DRY / YAGNI abstraction hygiene in `AGENTS.md`; styling drift between product and journal edit buttons must be fixed in two files.

### Option 3: Shared `AdminQuickEditButton` on `/journal/[slug]` Only
- Extract shared `AdminQuickEditButton.tsx`, mount only beside `<h1>` in `JournalArticleClient.tsx`, and leave `/journal` (`JournalFeedClient.tsx`) completely untouched.
- **Cons:** Inconsistent with `/catalog` where every product card offers instant 1-click access into backoffice editing.

---

## 3. Deep Trade-Off Matrix

| Criteria | Option 1: Shared `AdminQuickEditButton` + Detail & Feed [WINNER] | Option 2: Duplicate `AdminJournalEditButton` | Option 3: Detail Page Only (`/journal/[slug]`) |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** (1-click edit from both `/journal` feed & `/journal/[slug]`) | High (UX parity, but divergent styling risk) | Medium (extra click from `/journal` feed required) |
| **Engineering Cost & DRY Maintainability** | **Optimal** (1 shared SVG/token primitive, 0 duplication) | Poor (duplicated UI button component) | Good (lowest touch on `JournalFeedClient`, asymmetric UX) |
| **Data Integrity, DOM & Static Performance** | **Strict** (O(1) singleton auth store, zero nested `<a>`, routes stay `○` static) | Strict (static routes & valid DOM) | Strict (static routes, untouched feed DOM) |

---

## 4. Decision & Architectural Contracts

1. **Shared Primitive ([src/components/common/AdminQuickEditButton.tsx](../../src/components/common/AdminQuickEditButton.tsx), `< 65` LOC):**
   - Exports `AdminQuickEditButton({ href, ariaLabel, variant = 'detail' })` guarded by `useIsBackofficeUser()` (`src/lib/use-backoffice-auth.ts`, `getServerSnapshot() => false`).
   - Renders `null` for non-backoffice users; renders `<a href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} title={ariaLabel} ...>` with inline Pencil SVG (zero emojis), `.touch-target`, `shrink-0`, and semantic size/top-offset variants (`'detail'` for `.type-page-display`, `'section'` for `.type-section-display`, `'card'` `relative z-20 mt-0.5 h-8 w-8` for feed/catalog cards).
   - [`AdminProductEditButton.tsx`](../../src/components/product/AdminProductEditButton.tsx) delegates cleanly to `AdminQuickEditButton` (`< 25` LOC), preserving existing `ProductDetailHeader.tsx` & `ProductCard.tsx` call sites.
2. **Bilingual Label Contract ([src/lib/i18n/journal-cart.ts](../../src/lib/i18n/journal-cart.ts)):** Adds `editArticleAria: (title: string) => string` (`EN`: `Edit ${title} in backoffice`, `ID`: `Edit ${title} di backoffice`).
3. **Journal Detail Header ([JournalArticleClient.tsx](../../src/components/journal/JournalArticleClient.tsx)):** Places `<h1>` (`min-w-0 font-serif type-section-display leading-[1.1] ...`) + `<AdminQuickEditButton href={`/admin/journal/${article.id}/edit`} ariaLabel={j.editArticleAria(article.title)} variant="section" />` inside `<div className="flex items-start justify-between gap-4">`.
4. **Journal Feed Stretched-Link Cards ([JournalFeedClient.tsx](../../src/components/journal/JournalFeedClient.tsx)):** Converts Featured Essay (`lg:grid-cols-12`) and Archive rows (`sm:grid-cols-12`) to `<article className="group relative ...">` roots; places `<Link href={`/journal/${article.slug}`} className="after:content-[''] after:absolute after:inset-0 after:z-10 ...">` strictly around the title inside `<h2>`/`<h3>`, keeps cover image/metadata at `z-[1]` and enclosing text column container un-positioned so stretched overlay reaches the `<article>` boundary, and mounts `<AdminQuickEditButton ... variant="card" />` beside `<h2>`/`<h3>` (outside `</Link>`) at `z-20`.
5. **Boundaries Preserved:** Homepage [`EditorialTeasers.tsx`](../../src/components/home/EditorialTeasers.tsx), `middleware.ts`, RLS policies, and `journal/[slug]/page.tsx` / `journal/page.tsx` static prerendering remain untouched.

---

## 5. Consequences & Accepted Technical Debt
- **Positive:** Single DRY quick-edit UI primitive across both Products and Journal; O(1) auth checks across arbitrary catalog and journal feed lengths; zero SSR/PPR performance regression (`○` static routes); valid accessible HTML without nested anchors.
- **Negative / Accepted Technical Debt:** Same ~30–60ms initial client auth resolution delay (`ADR-0019` / `ADR-0052`); if an operator changes an article's `slug` inside the new admin tab and hits refresh on the old `/journal/[slug]` tab, it returns `404` because the URL slug changed (`saveArticleAction` calls `updateTag('journal')` so navigating from `/journal` picks up the new slug); `ADR-0051` Router Cache (`staleTimes.static: 300`) may serve a cached snapshot on instant tab/back return until revalidated or reloaded.
