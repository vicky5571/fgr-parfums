# Implementation Plan: Editorial Teasers Restyle

- **Status:** Implemented & Verified
- **Date:** 2026-11-21
- **Refs:** ADR-0011, Spec `docs/superpowers/specs/2026-11-21-editorial-teasers-restyle-design.md`, ADR-0004

---

## 1. Goal & Scope

Replace the boxed Journal/Bespoke teaser cards above the homepage footer with a quiet editorial two-column block. No domain, data, or dependency changes — purely presentational.

### In scope
- Editorial component with two columns separated by a hairline, not two `rounded-3xl border bg-surface` boxes.
- Violet `var(--accent)` eyebrows replacing amber.
- Serif titles, short copy, and one consistent `↗` link treatment for both columns.
- Journal column: latest article title/excerpt plus its real cover JPEG as a small thumbnail.
- Bespoke column: static copy with a subtle violet-tinted background.
- Graceful behaviour when `latestArticle` is absent.

### Out of scope
- No changes to `JournalArticle`, `Product`, or any SSOT type.
- No changes to `src/lib/journal.ts`, `mock-journal.ts`, or the journal/product pages.
- No changes to the newly added `BrandManifesto`, `ProductHighlightShowcase`, or `InteractiveHoverButton`.
- No new external dependencies.

---

## 2. Guards & Risks

| Item | Guard |
| :--- | :--- |
| LOC | Every touched file < 250 lines; extraction keeps `page.tsx` at ~52 lines. |
| Image | `next/image` with `fill` requires a `relative` parent with explicit dimensions. |
| Cover path | `latestArticle.coverImage` now points at a real JPEG (fixed in `6edd642`); still guard against a missing article. |
| Import hygiene | `Link` in `page.tsx` removed as no longer needed in root scope. |
| Accessibility | Decorative thumbnail `alt`, focus-visible on links, `aria-hidden` on decorative arrows. |
| Consistency | Use `var(--accent)`, never amber; use `↗`, never the hardcoded `→`. |

---

## 3. Phases

### Phase 1 — Create `src/components/home/EditorialTeasers.tsx` (new, < 120 LOC)
- [x] Props: `latestArticle?: JournalArticle` (import type from SSOT `src/types/index.ts`).
- [x] `<section className="py-20">` with `page-container`.
- [x] Two-column grid separated by a single hairline (`divide-y lg:divide-y-0 lg:divide-x border-y lg:border-y-0`), no card backgrounds or `rounded-3xl`.
- [x] Each column: mono `text-[10px] uppercase tracking-[0.24em] text-[var(--accent)]` eyebrow, serif title, short sans copy, and a mono `Baca esai ↗` / `Mulai konsultasi ↗` link with `focus-visible` outline.
- [x] Journal column: small `aspect-4/3` relative thumbnail using `<Image src={latestArticle.coverImage} fill sizes=... className="object-cover" />`; fall back to plain text-only column when `latestArticle` is undefined.
- [x] Bespoke column: subtle `bg-[var(--accent)]/[0.04]` tint, no border.
- **Gate:** `npm run build:check` (type-check passes).

### Phase 2 — Mount in `src/app/page.tsx`
- [x] Import `EditorialTeasers` from `../components/home/EditorialTeasers.tsx`.
- [x] Replace the entire `{/* Editorial Teasers: Journal & Bespoke */}` block with `<EditorialTeasers latestArticle={latestArticle} />`.
- [x] Remove unused `Link` import.
- **Gate:** `npm run build:check`.

### Phase 3 — Verification
- [x] `npm run drift:check` → No drift detected.
- [x] `npm test` → pass, fail 0 (40/40 tests).
- [x] `npm run build:check` → 0 errors (30/30 pages).
- [x] Runtime HTML on `/`: no `rounded-3xl border` teaser markup, no `text-amber-500` in this section, real cover JPEG rendered, both `↗` links present.
- [x] Update `docs/SESSION_STATE.md`.

---

## 4. File Manifest

| File | Action | LOC est. |
| :--- | :--- | :--- |
| `src/components/home/EditorialTeasers.tsx` | new | 75 LOC |
| `src/app/page.tsx` | edit | 52 LOC |
| `docs/SESSION_STATE.md` | edit | +6 |

---

## 5. Acceptance Criteria

- [x] No bordered/boxed card wrappers in the teaser section.
- [x] No amber in the teaser section; accent is `var(--accent)`.
- [x] Both columns use the same `↗` link treatment.
- [x] Latest journal article cover renders from its real JPEG path.
- [x] Missing `latestArticle` does not break the page.
- [x] All verification gates pass.
