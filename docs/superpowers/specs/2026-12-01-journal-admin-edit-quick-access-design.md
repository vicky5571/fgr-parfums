# Specification: Journal Quick-Edit Admin Button & Shared Polymorphic Primitive

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0053](../../adr/0053-journal-admin-edit-quick-access.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary, Scope & UX Flow

### In Scope
1. Extract shared polymorphic quick-edit button primitive into [`src/components/common/AdminQuickEditButton.tsx`](../../../src/components/common/AdminQuickEditButton.tsx) consuming the singleton `useIsBackofficeUser()` hook ([`src/lib/use-backoffice-auth.ts`](../../../src/lib/use-backoffice-auth.ts)).
2. Refactor [`src/components/product/AdminProductEditButton.tsx`](../../../src/components/product/AdminProductEditButton.tsx) into a thin domain wrapper delegating to `AdminQuickEditButton` (`< 25` LOC), preserving existing `/products/[slug]` and `/catalog` call sites and UI.
3. Add localized bilingual ARIA/tooltip label `editArticleAria: (title: string) => string` to `JournalCartMessages['journal']` in [`src/lib/i18n/journal-cart.ts`](../../../src/lib/i18n/journal-cart.ts).
4. Mount `<AdminQuickEditButton variant="section" />` aligned right beside `<h1>` inside [`src/components/journal/JournalArticleClient.tsx`](../../../src/components/journal/JournalArticleClient.tsx) (`/journal/[slug]`), opening `/admin/journal/${article.id}/edit` in a new tab.
5. Convert Featured Essay and Archive List items in [`src/components/journal/JournalFeedClient.tsx`](../../../src/components/journal/JournalFeedClient.tsx) (`/journal`) from outer `<Link>` wrappers into `<article>` cards with a stretched overlay `<Link>` on `<h2>`/`<h3>` (`after:z-10`) and sibling `<AdminQuickEditButton variant="card" />` at `z-20`.
6. Expand/add pure-Node + React SSR contract tests covering shared reuse, optical variants, SSR `false` parity, stretched-link layering, and zero nested `<a>` assertions.

### Non-Goals
- No quick-edit icon on Homepage [`EditorialTeasers.tsx`](../../../src/components/home/EditorialTeasers.tsx) (`/`).
- No changes to `/admin/journal/[id]/edit`, `src/actions/journal.ts`, `src/middleware.ts`, RLS policies, or `public.journal_articles` schema.
- No dynamic `cookies()` / `headers()` calls inside `/journal` or `/journal/[slug]` server page wrappers.

### End-to-End UX Flow
- **Backoffice Staff (`isBackofficeUser === true`):** On client mount, every article header (`/journal/[slug]`) and feed card (`/journal` featured & archive) reveals a right-aligned circular outline Pencil icon button beside the title. Clicking anywhere on the cover image, metadata, summary, or CTA opens `/journal/${article.slug}` via the stretched overlay link (`z-10`); clicking the Pencil button (`z-20`) opens `/admin/journal/${article.id}/edit` in a new tab (`target="_blank" rel="noopener noreferrer"`) without navigating the current storefront tab.
- **Retail Buyer / Anonymous (`isBackofficeUser === false`):** `AdminQuickEditButton` returns `null` during SSR and client render; layout and interactivity remain identical to the public storefront experience.

---

## 2. Component, i18n & Layout Contracts

### 2.1 Shared Primitive — `src/components/common/AdminQuickEditButton.tsx` (`< 65` LOC)
```ts
export type AdminQuickEditVariant = 'detail' | 'section' | 'card';

export interface AdminQuickEditButtonProps {
  href: string;
  ariaLabel: string;
  variant?: AdminQuickEditVariant;
}
```
- Guard: calls `useIsBackofficeUser()`; returns `null` immediately when `false`.
- Variant sizing & optical vertical offset map (pure lookup object, zero branching duplication):
  - `'detail'` (Product `.type-page-display` `<h1>`): wrapper `mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10`, SVG `h-4 w-4`.
  - `'section'` (Journal `.type-section-display` `<h1>` with `leading-[1.1]`): wrapper `mt-0.5 sm:mt-1.5 lg:mt-2.5 h-9 w-9 sm:h-10 sm:w-10`, SVG `h-4 w-4`.
  - `'card'` (Catalog & Journal feed `<h2>`/`<h3>` cards): wrapper `relative z-20 mt-0.5 h-8 w-8`, SVG `h-3.5 w-3.5`.
- Rendered element:
  - `<a href={href} target="_blank" rel="noopener noreferrer" aria-label={ariaLabel} title={ariaLabel} className={...}>`
  - Shared tokens: `touch-target ${buttonClasses} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`
  - Inline Pencil `<svg aria-hidden="true">` with crisp `strokeWidth="1.6"` (zero emojis).

### 2.2 Product Adapter — `src/components/product/AdminProductEditButton.tsx` (`< 25` LOC)
- Keeps existing props `{ productId: string; productName: string; variant?: 'detail' | 'card' }` (`variant = 'detail'`).
- Delegates exclusively to `<AdminQuickEditButton href={`/admin/products/${productId}/edit`} ariaLabel={t.catalog.card.editProductAria(productName)} variant={variant} />`.

### 2.3 Bilingual Dictionary — `src/lib/i18n/journal-cart.ts`
- Extend `JournalCartMessages['journal']`:
  - `editArticleAria: (title: string) => string;`
  - `en`: `editArticleAria: (title: string) => \`Edit ${title} in backoffice\``
  - `id`: `editArticleAria: (title: string) => \`Edit ${title} di backoffice\``

### 2.4 Journal Article Detail — `src/components/journal/JournalArticleClient.tsx`
- Inside `<header className="mb-12 border-b border-[var(--line)] pb-8">`:
  ```tsx
  <div className="flex items-start justify-between gap-4">
    <h1 className="min-w-0 font-serif type-section-display font-normal leading-[1.1] tracking-tight text-[var(--ink)]">
      {article.title}
    </h1>
    <AdminQuickEditButton
      href={`/admin/journal/${article.id}/edit`}
      ariaLabel={j.editArticleAria(article.title)}
      variant="section"
    />
  </div>
  ```

### 2.5 Journal Feed Cards — `src/components/journal/JournalFeedClient.tsx` (`< 180` LOC)
- **Featured Essay Container:** Replace outer `<Link ...>` (`lines 47-85`) with `<article className="group relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">`.
- **Archive Row Container:** Replace outer `<Link ...>` (`lines 103-136`) with `<article className="group relative grid grid-cols-1 gap-5 border-b border-[var(--line)] py-8 sm:grid-cols-12 sm:items-center">`.
- **Stacking & Overlay Rules (Both Featured & Archive):**
  - Cover image wrappers keep `relative z-[1]` so `group-hover:scale-[1.03]` still fires smoothly on card hover beneath the stretched overlay.
  - Enclosing text column divs (`lg:col-span-5` and `sm:col-span-8`) MUST NOT have `position: relative` or any `z-*` class, ensuring the stretched `<Link>` pseudo-element covers the entire `<article>` area.
  - Eyebrow/date metadata row, excerpt `<p>`, and bottom `Read article ↗` (`readEssay` label, `6b6abd6`) `<span>` sit at `relative z-[1]`.
  - Title row uses `<div className="mt-4 flex items-start justify-between gap-3">` (Featured `<h2>`) and `<div className="mt-3 flex items-start justify-between gap-3">` (Archive `<h3>`):
    - Heading carries `min-w-0` (`h2` / `h3`) containing `<Link href={`/journal/${article.slug}`} className="after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">...</Link>`.
    - `<AdminQuickEditButton href={`/admin/journal/${article.id}/edit`} ariaLabel={j.editArticleAria(article.title)} variant="card" />` renders strictly after `</h2>`/`</h3>` (outside `</Link>`) at `z-20`.

---

## 3. Failure Modes, Edge Cases & Verification

| Scenario | Guaranteed Behavior |
| :--- | :--- |
| **Anonymous / customer browsing** | `useIsBackofficeUser()` returns `false` on SSR (`getServerSnapshot() => false`) and client mount; button returns `null`; zero DOM shift. |
| **Multi-essay `/journal` feed scaling** | N cards share 1 `getSession()` request and 1 `onAuthStateChange` / `fgr-auth-changed` listener via `src/lib/use-backoffice-auth.ts`. |
| **Nested `<a>` & pointer isolation** | Title `</Link>` strictly precedes `<AdminQuickEditButton />`; card link overlay at `z-10` handles clicks anywhere except the `z-20` edit link (`e.g.` opening `/admin/journal/[id]/edit` never triggers `/journal/[slug]`). |
| **320px viewport wrapping** | `min-w-0` on `<h1>` / `<h2>` / `<h3>` plus `shrink-0` on `AdminQuickEditButton` prevents horizontal overflow on multi-word titles (`"Seni dan Ritual Pemakaian Parfum Berdaya Tahan Lama"`). |
| **Staff changes essay `slug` in new tab** | `href` uses immutable `article.id`; `saveArticleAction` calls `updateTag('journal')` + `revalidatePath`. Note: manually reloading the previous `/journal/[old-slug]` tab will return `404`; navigating from `/journal` picks up `[new-slug]`. |
| **Staff signs out / role revoked in another tab** | Listener flips `memoryIsBackoffice = false`, hiding all Pencil buttons; direct `/admin/journal/[id]/edit` access remains blocked by `src/middleware.ts` & RLS. |
| **Offline / Mock mode** | `isSupabaseConfigured()` false -> falls back cleanly to `fgr_ui_role` cookie check. |

### Acceptance & Verification Checklist
1. `node --experimental-strip-types --test tests/product-edit-button.test.ts` (plus any dedicated journal quick-edit assertions) passes with `0` failures, including `renderToString` SSR `data-admin="false"` check, variant mapping, `<article>` + stretched-link regex checks, and zero nested `<a>` checks across both `ProductCard` and `JournalFeedClient`.
2. Every touched file under `src/` stays strictly `< 250` LOC with zero emojis (`npm run drift:check` -> `✅ No drift detected`).
3. `npm test` -> `fail 0`.
4. `npm run build:check` -> `0` TypeScript/Next build errors, confirming `/journal`, `/journal/[slug]`, `/catalog`, and `/products/[slug]` remain `○` Static.
