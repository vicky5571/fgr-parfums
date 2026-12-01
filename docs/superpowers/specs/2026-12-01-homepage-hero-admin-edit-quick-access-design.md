# Specification: Homepage Scrollytelling Hero Admin Quick-Edit Button & Act Deep-Linking

- **Date:** 2026-12-01
- **Status:** Approved Scope (`Checkpoint 2`) — Locked Contract
- **ADR:** [ADR-0054](../../adr/0054-homepage-hero-admin-edit-quick-access.md)
- **Specs Directory:** [README.md](README.md)

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. Executive Summary, Scope & UX Flow

### In Scope
1. Extend shared primitive [`src/components/common/AdminQuickEditButton.tsx`](../../../src/components/common/AdminQuickEditButton.tsx) (shipped in [ADR-0053](../../adr/0053-journal-admin-edit-quick-access.md), `54` LOC) with `variant?: 'detail' | 'section' | 'hero' | 'card'` and `tone?: 'surface' | 'hero'`.
2. Decompose [`src/components/home/VideoStoryHero.tsx`](../../../src/components/home/VideoStoryHero.tsx) (`244` LOC -> `< 160` LOC) using Strangler Pattern by extracting the 3-Act JSX stack into [`src/components/home/HeroStoryActs.tsx`](../../../src/components/home/HeroStoryActs.tsx) (`< 130` LOC).
3. Render `<AdminQuickEditButton variant="hero" tone="hero" />` right-aligned to the full `.page-container` edge beside each Act's headline (`Act 1 h1` & `Act 2 h2` `max-w-2xl`, `Act 3 h2` `max-w-[16ch]`), opening `/admin/hero?act=1|2|3` in a new tab (`target="_blank" rel="noopener noreferrer"`).
4. Add `editHeroActAria: (actNumber: 1 | 2 | 3) => string` to `HomeMessages['hero']` ([`src/lib/i18n/home-highlights.ts`](../../../src/lib/i18n/home-highlights.ts)) and EN/ID `HOME_DICTIONARY` ([`src/lib/i18n/home.ts`](../../../src/lib/i18n/home.ts)).
5. Add pure `parseHeroActParam(raw?: string | string[]): HeroActId` in [`src/lib/hero-utils.ts`](../../../src/lib/hero-utils.ts) and wire `searchParams: Promise<{ act?: string | string[] }>` in [`src/app/admin/hero/page.tsx`](../../../src/app/admin/hero/page.tsx) -> `initialActId?: HeroActId` in [`src/components/admin/hero/HeroEditorClient.tsx`](../../../src/components/admin/hero/HeroEditorClient.tsx).
6. Add pure-Node + React SSR contract tests covering `parseHeroActParam`, `editHeroActAria`, `VideoStoryHero`/`HeroStoryActs` `< 250` LOC & wiring, dark-overlay tone styling, SSR `data-admin="false"`, and `/` keeping `○` Static.

### Non-Goals
- No edit buttons on lower homepage sections (*ProductHighlightShowcase*, *BrandManifesto*, *OlfactoryGuideSection*, *EditorialTeasers*).
- No changes to `.mp4`/poster assets, `300vh` scroll timing, `hero_acts` schema, `src/actions/hero.ts`, `middleware.ts`, or RLS.
- No dynamic `cookies()` / `searchParams` inside public `/` ([src/app/(storefront)/page.tsx](../../../src/app/(storefront)/page.tsx)).

### End-to-End UX Flow
- **Signed-In Staff (`isBackofficeUser === true`):** On Homepage `/`, beside whichever Hero Act headline is currently faded in (`opacity > 0.5`), a translucent dark circular outline Pencil button appears right-aligned inside the `max-w-2xl` column. Clicking it opens `/admin/hero?act=1|2|3` in a new tab directly on the matching Act editor (`Act 01`, `Act 02`, or `Act 03`).
- **Retail Buyer / Anonymous (`isBackofficeUser === false`):** Returns `null` during SSR and client mount; Hero typography, alignment, and video stage render identically with zero layout shift.

---

## 2. Component, Pure Logic & Routing Contracts

### 2.1 Shared Primitive Extension — `src/components/common/AdminQuickEditButton.tsx` (`< 75` LOC)
```ts
export type AdminQuickEditVariant = 'detail' | 'section' | 'hero' | 'card';
export type AdminQuickEditTone = 'surface' | 'hero';

export interface AdminQuickEditButtonProps {
  href: string;
  ariaLabel: string;
  variant?: AdminQuickEditVariant;
  tone?: AdminQuickEditTone;
}
```
- `VARIANT_CLASSES` lookup adds `'hero'`:
  - `button: 'mt-2 sm:mt-3.5 lg:mt-5 h-9 w-9 sm:h-10 sm:w-10'`, `icon: 'h-4 w-4'` (aligned optically with Act 1 `.type-hero-act1` and Act 2 `.type-hero-act2` first-line cap-height).
- `TONE_CLASSES` lookup maps `tone = 'surface'` vs `'hero'`:
  - `'surface'`: `border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)]`
  - `'hero'`: `border-white/25 bg-black/45 text-white/85 backdrop-blur-sm hover:border-white/70 hover:bg-black/65 hover:text-white`
- Preserves `useIsBackofficeUser()` singleton guard (`false` on SSR), `target="_blank" rel="noopener noreferrer"`, `.touch-target`, `shrink-0`, focus outline tokens, and zero emojis.

### 2.2 Extracted Hero Acts Layer — `src/components/home/HeroStoryActs.tsx` (`< 125` LOC)
- Strangler extraction of `VideoStoryHero.tsx` lines `143–218`.
- Props:
  ```ts
  type ResolvedActCopy = HeroLocaleCopy & { primaryCtaHref: string; secondaryCtaHref: string };

  interface HeroStoryActsProps {
    act1: ResolvedActCopy;
    act2: ResolvedActCopy;
    act3: ResolvedActCopy;
    act1Ref: React.RefObject<HTMLDivElement | null>;
    act2Ref: React.RefObject<HTMLDivElement | null>;
    act3Ref: React.RefObject<HTMLDivElement | null>;
    editLabel: (actNumber: 1 | 2 | 3) => string;
  }
  ```
- Keeps `div.grid.grid-cols-1.w-full.max-w-2xl.my-auto` and identical initial `style` / `aria-hidden="true"` attributes on `act2Ref` & `act3Ref` so `VideoStoryHero`'s scroll choreography (`applyActStyle`) behaves identically.
- Headline rows inside `max-w-2xl`:
  - **Act 1:** `<div className="flex w-full items-start justify-between gap-4">` wrapping `<h1 className="min-w-0 font-serif type-hero-act1 font-normal leading-[1.05] tracking-tight">{act1.title}</h1>` and `<AdminQuickEditButton href="/admin/hero?act=1" ariaLabel={editLabel(1)} variant="hero" tone="hero" />`.
  - **Act 2:** Keeps `<span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60 mb-2">{act2.eyebrow}</span>` above `<div className="flex w-full items-start justify-between gap-4">` wrapping `<h2 className="min-w-0 font-serif type-hero-act2 font-normal leading-[1.02] tracking-tight">{act2.title}</h2>` and `<AdminQuickEditButton href="/admin/hero?act=2" ariaLabel={editLabel(2)} variant="hero" tone="hero" />`.
  - **Act 3:** `<div className="flex w-full items-start justify-between gap-4">` wrapping `<h2 className="min-w-0 font-serif type-hero-act1 font-normal leading-[1.08] tracking-tight max-w-[16ch]">{act3.title}</h2>` and `<AdminQuickEditButton href="/admin/hero?act=3" ariaLabel={editLabel(3)} variant="hero" tone="hero" />`.

### 2.3 VideoStoryHero Coordinator — `src/components/home/VideoStoryHero.tsx` (`< 160` LOC)
- Replaces inline Acts 1–3 block (`lines 143–218`) with `<HeroStoryActs act1={act1} act2={act2} act3={act3} act1Ref={act1Ref} act2Ref={act2Ref} act3Ref={act3Ref} editLabel={heroChrome.editHeroActAria} />`.
- Zero scroll React state added; stays ~90 lines below the `250` LOC limit.

### 2.4 Bilingual Dictionary — `src/lib/i18n/home-highlights.ts` & `src/lib/i18n/home.ts`
- Add `editHeroActAria: (actNumber: HeroActId) => string;` to `HomeMessages['hero']`.
- `en.hero`: `editHeroActAria: (actNumber) => \`Edit Hero Act ${actNumber} in backoffice\``
- `id.hero`: `editHeroActAria: (actNumber) => \`Edit Hero Act ${actNumber} di backoffice\``

### 2.5 Act Query Parsing & Backoffice Entry
- **`src/lib/hero-utils.ts` (`~109` LOC):**
  ```ts
  export function parseHeroActParam(raw?: string | string[]): HeroActId {
    const first = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(first);
    if (parsed === 1 || parsed === 2 || parsed === 3) return parsed;
    return 1;
  }
  ```
- **`src/app/admin/hero/page.tsx` (`~32` LOC):**
  - `AdminHeroPage({ searchParams }: { searchParams: Promise<{ act?: string | string[] }> })` forwards `searchParams` into `<AdminHeroContent searchParams={searchParams} />` inside existing `<Suspense>`.
  - `const initialActId = parseHeroActParam((await searchParams).act);` -> passes `<HeroEditorClient initialActs={acts} initialActId={initialActId} />`.
- **`src/components/admin/hero/HeroEditorClient.tsx` (`~232` LOC):**
  - Extend `HeroEditorClientProps`: `{ initialActs: HeroActConfig[]; initialActId?: HeroActId }`.
  - Initialize `useState<HeroActId>(initialActId ?? 1)`.

---

## 3. Failure Modes, Edge Cases & Verification

| Scenario | Guaranteed Behavior |
| :--- | :--- |
| **Anonymous / customer browsing `/`** | `useIsBackofficeUser()` returns `false` on SSR (`getServerSnapshot() => false`) and client mount; Hero renders zero admin DOM nodes; `/` stays `○` Static. |
| **Inactive overlapping Act click trap** | When Act 1 is visible (`p < 0.22`), `applyActStyle` sets `pointer-events: none; visibility: hidden` on Act 2 and Act 3 containers (and symmetrically across Acts 1–3), so only the active Act's Pencil link receives clicks or focus. |
| **320px–375px portrait & landscape hero** | `min-w-0` on `h1` / `h2` + `shrink-0` on button prevents text collision or horizontal overflow across `type-hero-act1` / `type-hero-act2`. |
| **Malformed `?act=` URL (`/admin/hero?act=99`, `?act=abc`, duplicate array)** | `parseHeroActParam` deterministically falls back to `1` (`Act 01 · Brand Opening`) without runtime exceptions. |
| **Admin signs out in another tab** | Listener flips `memoryIsBackoffice = false`, hiding Hero quick-edit links immediately; direct `/admin/hero` access remains blocked by `src/middleware.ts` & RLS. |
| **Revalidation after saving in new tab (`ADR-0051`)** | `saveHeroActAction` calls `updateTag('hero-acts')` + `revalidatePath('/')`. Note: prior `/` browser tab shows Router Cache snapshot (`staleTimes.static: 300`) until reloaded. |
| **Compatibility with shipped `ADR-0053`** | `AdminQuickEditButton.tsx` (`54` LOC) uses `tone = 'surface'` by default, so existing `ProductDetailHeader`, `ProductCard`, `JournalArticleClient`, and `JournalFeedClient` callers require zero changes. |

### Acceptance & Verification Checklist
1. `node --experimental-strip-types --test tests/hero.test.ts tests/product-edit-button.test.ts` passes with `0` failures, covering `parseHeroActParam` (`1`, `'2'`, `['3','1']`, `'invalid'`, `undefined`), `editHeroActAria` EN/ID, `HeroStoryActs` wiring (`/admin/hero?act=1|2|3`, `tone="hero"`, `variant="hero"`), `applyActStyle` pointer isolation intact, SSR `data-admin="false"`, and zero `cookies()` in `src/app/(storefront)/page.tsx`.
2. `npm run drift:check` passes (`< 250` LOC including `VideoStoryHero.tsx < 160` LOC, `HeroStoryActs.tsx < 125` LOC, `HeroEditorClient.tsx <= 235` LOC; zero emojis).
3. `npm test` -> `0` failures.
4. `npm run build:check` -> `tsc --noEmit && next build` succeeds with `/` remaining `○` Static and `/admin/hero` remaining `◐ Partial Prerender`.
