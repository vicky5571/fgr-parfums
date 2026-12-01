# Handover: Homepage Scrollytelling Hero Admin Quick-Edit Button & Act Deep-Linking

- **Status:** Execution-Ready (`Planning-Only Session Complete`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0054-homepage-hero-admin-edit-quick-access.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-homepage-hero-admin-edit-quick-access-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-homepage-hero-admin-edit-quick-access.md`
- **Refs:** ADR-0014, ADR-0015, ADR-0019, ADR-0041, ADR-0047, ADR-0051, ADR-0052, ADR-0053, ADR-0054

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Paths, Purpose & Do-Not-Touch List

### Target Files & Responsibilities
1. `src/components/common/AdminQuickEditButton.tsx` *(Modify, `54 -> ~68` LOC)* — Extend shipped `ADR-0053` primitive with `'hero'` variant and `tone?: 'surface' | 'hero'`.
2. `src/lib/i18n/home-highlights.ts` & `src/lib/i18n/home.ts` *(Modify)* — Add `editHeroActAria` to `HomeMessages['hero']` in `en` and `id`.
3. `src/lib/hero-utils.ts` *(Modify, `100 -> ~107` LOC)* — Add pure `parseHeroActParam(raw?: string | string[]): HeroActId`.
4. `src/components/home/HeroStoryActs.tsx` *(Create, `< 125` LOC)* — Extracted 3-Act JSX grid stack mounting right-aligned `<AdminQuickEditButton variant="hero" tone="hero" />` beside Act 1/2/3 titles.
5. `src/components/home/VideoStoryHero.tsx` *(Modify, `244 -> ~162` LOC)* — Strangler refactor rendering `<HeroStoryActs />`.
6. `src/app/admin/hero/page.tsx` & `src/components/admin/hero/HeroEditorClient.tsx` *(Modify, `230 -> ~231` LOC)* — Pass & honor `initialActId` from `?act=1|2|3` inside `<Suspense>`.
7. `tests/hero.test.ts` & `tests/product-edit-button.test.ts` *(Modify)* — Verify pure helper, bilingual labels, Strangler DOM wiring, dark-overlay tone, `applyActStyle` pointer isolation, SSR `false`, and static `/`.

### Explicit Do-Not-Touch List & Reasons
- **`src/app/(storefront)/page.tsx`:** Public homepage MUST stay `○` Static (zero `cookies()`, `headers()`, or `searchParams`).
- **`src/components/product/AdminProductEditButton.tsx`, `ProductCard.tsx`, `ProductDetailHeader.tsx`, `JournalArticleClient.tsx`, `JournalFeedClient.tsx`:** Already shipped in `ADR-0052`/`ADR-0053`; preserve `tone = 'surface'` default behavior cleanly.
- **`.hero-stage-shell` & `.pcard-glow` in `src/app/globals.css`, `HeroVideoCanvas.tsx`, `BrandManifesto.tsx`, `ProductHighlightShowcase.tsx`, `OlfactoryGuideSection.tsx`, `EditorialTeasers.tsx`:** Keep scroll timings, video/poster paths, and other homepage sections untouched.
- **`src/actions/hero.ts`, `src/lib/hero-data.ts`, `src/middleware.ts`, `supabase/`:** Existing save mutations, `updateTag('hero-acts')`, and RBAC guards already satisfy security & cache requirements.
- **`VideoStoryHero.tsx` `updateActs` / `applyActStyle` math:** Keep exact scroll offsets and `opacity > 0.5 ? 'auto' : 'none'` behavior intact.

## 2. Numbered Execution Order
1. Extend `src/components/common/AdminQuickEditButton.tsx` (`variant="hero"` & `tone?: 'surface' | 'hero'`)
2. Add `editHeroActAria` in `src/lib/i18n/home-highlights.ts` and `src/lib/i18n/home.ts`
3. Add `parseHeroActParam` in `src/lib/hero-utils.ts`
4. Create `src/components/home/HeroStoryActs.tsx` and slim `src/components/home/VideoStoryHero.tsx`
5. Update `src/app/admin/hero/page.tsx` and `src/components/admin/hero/HeroEditorClient.tsx` (`<= 235` LOC)
6. Update `tests/hero.test.ts`, `tests/product-edit-button.test.ts`, `docs/SESSION_STATE.md`, and `CHANGELOG.md`
7. Run mandatory verification gates (`npm run drift:check`, `npm test`, `npm run build:check`)

---

## 3. Exact Change Instructions (Steps 1–4)

### Step 1 — Extend `src/components/common/AdminQuickEditButton.tsx` (`lines 1-54`)
**Current (`lines 6-40`):**
```tsx
export type AdminQuickEditVariant = 'detail' | 'section' | 'card';

interface AdminQuickEditButtonProps {
  href: string;
  ariaLabel: string;
  variant?: AdminQuickEditVariant;
}

const VARIANT_CLASSES: Record<AdminQuickEditVariant, { button: string; icon: string }> = {
  detail: { button: 'mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  section: { button: 'mt-0.5 sm:mt-1.5 lg:mt-2.5 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  card: { button: 'relative z-20 mt-0.5 h-8 w-8', icon: 'h-3.5 w-3.5' },
};

/** Shared backoffice Pencil shortcut opening the target admin editor in a new tab without SSR drift. */
export function AdminQuickEditButton({
  href,
  ariaLabel,
  variant = 'detail',
}: AdminQuickEditButtonProps) {
  const isBackofficeUser = useIsBackofficeUser();
  if (!isBackofficeUser) return null;

  const { button, icon } = VARIANT_CLASSES[variant];

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`touch-target ${button} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
    >
```
**Replace lines `6-40` with (`hero` variant + `tone` defaulting to `'surface'`):**
```tsx
export type AdminQuickEditVariant = 'detail' | 'section' | 'hero' | 'card';
export type AdminQuickEditTone = 'surface' | 'hero';

interface AdminQuickEditButtonProps {
  href: string;
  ariaLabel: string;
  variant?: AdminQuickEditVariant;
  tone?: AdminQuickEditTone;
}

const VARIANT_CLASSES: Record<AdminQuickEditVariant, { button: string; icon: string }> = {
  detail: { button: 'mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  section: { button: 'mt-0.5 sm:mt-1.5 lg:mt-2.5 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  hero: { button: 'mt-2 sm:mt-3.5 lg:mt-5 h-9 w-9 sm:h-10 sm:w-10', icon: 'h-4 w-4' },
  card: { button: 'relative z-20 mt-0.5 h-8 w-8', icon: 'h-3.5 w-3.5' },
};

const TONE_CLASSES: Record<AdminQuickEditTone, string> = {
  surface:
    'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)]',
  hero:
    'border-white/25 bg-black/45 text-white/85 backdrop-blur-sm hover:border-white/70 hover:bg-black/65 hover:text-white',
};

/** Shared backoffice Pencil shortcut opening the target admin editor in a new tab without SSR drift. */
export function AdminQuickEditButton({
  href,
  ariaLabel,
  variant = 'detail',
  tone = 'surface',
}: AdminQuickEditButtonProps) {
  const isBackofficeUser = useIsBackofficeUser();
  if (!isBackofficeUser) return null;

  const { button, icon } = VARIANT_CLASSES[variant];

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`touch-target ${button} ${TONE_CLASSES[tone]} inline-flex shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
    >
```

### Step 2 — Add `editHeroActAria` (`src/lib/i18n/home-highlights.ts` & `src/lib/i18n/home.ts`)
1. In `src/lib/i18n/home-highlights.ts` (`lines 1, 20-23`):
   - Import `HeroActId`: `import type { AppLanguage, HeroActId, JournalCategory } from '../../types/index.ts';`
   - Current:
     ```ts
         scrollToContinue: string;
         pauseVideo: string;
         playVideo: string;
       };
     ```
   - Add inside `hero`: `editHeroActAria: (actNumber: HeroActId) => string;`
2. In `src/lib/i18n/home.ts`:
   - Current `en.hero` (`lines 28-31`):
     ```ts
           scrollToContinue: 'Scroll to continue',
           pauseVideo: 'Pause video',
           playVideo: 'Play video',
         },
     ```
     Add: `editHeroActAria: (actNumber) => \`Edit Hero Act ${actNumber} in backoffice\`,`
   - Current `id.hero` (`lines 114-117`):
     ```ts
           scrollToContinue: 'Gulir untuk melanjutkan',
           pauseVideo: 'Jeda video',
           playVideo: 'Putar video',
         },
     ```
     Add: `editHeroActAria: (actNumber) => \`Edit Hero Act ${actNumber} di backoffice\`,`

### Step 3 — Add `parseHeroActParam` in `src/lib/hero-utils.ts`
Append after `resolveHeroActCopy` (`line 100`):
```ts
export function parseHeroActParam(raw?: string | string[]): HeroActId {
  const first = Array.isArray(raw) ? raw[0] : raw;
  const parsed = Number(first);
  if (parsed === 1 || parsed === 2 || parsed === 3) {
    return parsed;
  }
  return 1;
}
```

### Step 4 — Create `src/components/home/HeroStoryActs.tsx` & Refactor `src/components/home/VideoStoryHero.tsx`
**Create `src/components/home/HeroStoryActs.tsx`:**
```tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';
import type { HeroActId, HeroLocaleCopy } from '../../types/index.ts';

type ResolvedActCopy = HeroLocaleCopy & {
  primaryCtaHref: string;
  secondaryCtaHref: string;
};

interface HeroStoryActsProps {
  act1: ResolvedActCopy;
  act2: ResolvedActCopy;
  act3: ResolvedActCopy;
  act1Ref: React.RefObject<HTMLDivElement | null>;
  act2Ref: React.RefObject<HTMLDivElement | null>;
  act3Ref: React.RefObject<HTMLDivElement | null>;
  editLabel: (actNumber: HeroActId) => string;
}

/** Three stacked scrollytelling hero acts sharing one physical grid cell with per-act quick edit triggers. */
export function HeroStoryActs({
  act1,
  act2,
  act3,
  act1Ref,
  act2Ref,
  act3Ref,
  editLabel,
}: HeroStoryActsProps) {
  return (
    <div className="grid grid-cols-1 w-full my-auto">
      {/* Act 1 */}
      <div
        ref={act1Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
      >
        <div className="flex w-full items-start justify-between gap-4">
          <h1 className="min-w-0 max-w-2xl font-serif type-hero-act1 font-normal leading-[1.05] tracking-tight">
            {act1.title}
          </h1>
          <AdminQuickEditButton
            href="/admin/hero?act=1"
            ariaLabel={editLabel(1)}
            variant="hero"
            tone="hero"
          />
        </div>
        <p className="hero-body-copy mt-6 font-sans text-base sm:text-lg text-white/80 max-w-lg leading-relaxed font-light">
          {act1.body}
        </p>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act1.primaryCtaHref} variant="amber">
            {act1.primaryCtaLabel}
          </InteractiveHoverButton>
        </div>
      </div>

      {/* Act 2 */}
      <div
        ref={act2Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <span className="font-mono text-xs uppercase tracking-[0.25em] text-white/60 mb-2">
          {act2.eyebrow}
        </span>
        <div className="flex w-full items-start justify-between gap-4">
          <h2 className="min-w-0 max-w-2xl font-serif type-hero-act2 font-normal leading-[1.02] tracking-tight">
            {act2.title}
          </h2>
          <AdminQuickEditButton
            href="/admin/hero?act=2"
            ariaLabel={editLabel(2)}
            variant="hero"
            tone="hero"
          />
        </div>
        <span className="mt-2 font-mono text-xs uppercase tracking-widest text-white/70">
          {act2.spec}
        </span>
        <p className="hero-body-copy mt-6 font-sans text-base sm:text-lg text-white/80 max-w-md leading-relaxed font-light">
          {act2.body}
        </p>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act2.primaryCtaHref} variant="amber">
            {act2.primaryCtaLabel}
          </InteractiveHoverButton>
        </div>
      </div>

      {/* Act 3 */}
      <div
        ref={act3Ref}
        className="col-start-1 row-start-1 flex flex-col items-start justify-center will-change-transform"
        style={{ opacity: 0, visibility: 'hidden', pointerEvents: 'none' }}
        aria-hidden="true"
      >
        <div className="flex w-full items-start justify-between gap-4">
          <h2 className="min-w-0 font-serif type-hero-act1 font-normal leading-[1.08] tracking-tight max-w-[16ch]">
            {act3.title}
          </h2>
          <AdminQuickEditButton
            href="/admin/hero?act=3"
            ariaLabel={editLabel(3)}
            variant="hero"
            tone="hero"
          />
        </div>
        <div className="hero-pyramid mt-8 w-full max-w-sm flex flex-col font-mono text-xs tracking-wider">
          {act3.pyramidNotes.map((row, idx) => (
            <div key={`${row.level}-${idx}`} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5 sm:py-2 border-b border-white/15">
              <span className="text-white/50 uppercase">{row.level}</span>
              <span className="text-white/90">{row.notes}</span>
            </div>
          ))}
        </div>
        <div className="hero-cta-row mt-10 flex flex-wrap items-center gap-4">
          <InteractiveHoverButton href={act3.primaryCtaHref} variant="amber">
            {act3.primaryCtaLabel}
          </InteractiveHoverButton>
          <Link
            href={act3.secondaryCtaHref}
            className="rounded-full border border-white/30 px-6 py-3.5 font-mono text-xs uppercase tracking-wider text-white hover:border-white hover:bg-white/10 transition"
          >
            {act3.secondaryCtaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
```

**In `src/components/home/VideoStoryHero.tsx`:**
- Replace `import Link from 'next/link';` + `import { InteractiveHoverButton } from '../ui/InteractiveHoverButton.tsx';` (`lines 4–5`) with `import { HeroStoryActs } from './HeroStoryActs.tsx';`.
- Replace lines `142–218` with:
  ```tsx
          <HeroStoryActs
            act1={act1}
            act2={act2}
            act3={act3}
            act1Ref={act1Ref}
            act2Ref={act2Ref}
            act3Ref={act3Ref}
            editLabel={heroChrome.editHeroActAria}
          />
  ```

---

## 4. Exact Change Instructions (Steps 5–7) & Acceptance Checklist

### Step 5 — Wire `?act=1|2|3` Deep-Linking in `/admin/hero`
1. **Update `src/app/admin/hero/page.tsx` (`lines 1–28`)**:
   - **Current (`lines 3, 13-27`):**
     ```tsx
     import { getHeroActs } from '../../../lib/hero-data.ts';
     ...
     async function AdminHeroContent() {
       const acts = await getHeroActs();
       return <HeroEditorClient initialActs={acts} />;
     }

     export default function AdminHeroPage() {
       return (
         <div className="flex flex-col gap-6">
           <AdminHeaderTabs />
           <AdminPageHeader section="hero" />
           <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
             <AdminHeroContent />
           </Suspense>
         </div>
       );
     }
     ```
   - **Replace with:**
     ```tsx
     import { getHeroActs } from '../../../lib/hero-data.ts';
     import { parseHeroActParam } from '../../../lib/hero-utils.ts';
     ...
     interface AdminHeroPageProps {
       searchParams: Promise<{ act?: string | string[] }>;
     }

     async function AdminHeroContent({ searchParams }: AdminHeroPageProps) {
       const [acts, resolvedSearchParams] = await Promise.all([getHeroActs(), searchParams]);
       const initialActId = parseHeroActParam(resolvedSearchParams.act);
       return <HeroEditorClient initialActs={acts} initialActId={initialActId} />;
     }

     export default function AdminHeroPage({ searchParams }: AdminHeroPageProps) {
       return (
         <div className="flex flex-col gap-6">
           <AdminHeaderTabs />
           <AdminPageHeader section="hero" />
           <Suspense fallback={<div className="h-96 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 animate-pulse" />}>
             <AdminHeroContent searchParams={searchParams} />
           </Suspense>
         </div>
       );
     }
     ```
2. **Update `src/components/admin/hero/HeroEditorClient.tsx` (`lines 20-45`)** *(strictly <= 235 LOC)*:
   - **Current:**
     ```tsx
     interface HeroEditorClientProps {
       initialActs: HeroActConfig[];
     }
     ...
     export function HeroEditorClient({ initialActs }: HeroEditorClientProps) {
     ...
       const [activeActId, setActiveActId] = useState<HeroActId>(1);
     ```
   - **Replace with:**
     ```tsx
     interface HeroEditorClientProps {
       initialActs: HeroActConfig[];
       initialActId?: HeroActId;
     }
     ...
     export function HeroEditorClient({ initialActs, initialActId = 1 }: HeroEditorClientProps) {
     ...
       const [activeActId, setActiveActId] = useState<HeroActId>(initialActId);
     ```

### Step 6 — Expand Tests (`tests/hero.test.ts` & `tests/product-edit-button.test.ts`)
1. **In `tests/hero.test.ts`:**
   - Import `parseHeroActParam` from `../src/lib/hero-utils.ts` and `getDictionary` from `../src/lib/i18n/index.ts`.
   - Assert `parseHeroActParam` handles `'1'`, `'2'`, `'3'`, `['3', '1']`, `undefined`, `'0'`, `'99'`, `'invalid'` (returning `1|2|3` or safe fallback `1`).
   - Assert `getDictionary('en').home.hero.editHeroActAria(2) === 'Edit Hero Act 2 in backoffice'` and `getDictionary('id').home.hero.editHeroActAria(2) === 'Edit Hero Act 2 di backoffice'`.
2. **In `tests/product-edit-button.test.ts`:**
   - Append test verifying:
     - `AdminQuickEditButton.tsx` defines `hero:` variant and `tone = 'surface'` + `TONE_CLASSES` with `hero:` overlay styles.
     - `HeroStoryActs.tsx` mounts `<AdminQuickEditButton` for `act=1`, `act=2`, `act=3` with `variant="hero"` and `tone="hero"` beside `h1`/`h2` inside `flex w-full items-start justify-between gap-4`.
     - `VideoStoryHero.tsx` renders `<HeroStoryActs`, retains `applyActStyle` (`opacity > 0.5 ? 'auto' : 'none'`), and stays `< 250` LOC.
     - `src/app/(storefront)/page.tsx` stays `next/headers`-free (`○` Static).

### Step 7 — Mandatory Verification Gates & Docs Sync
1. Update `docs/SESSION_STATE.md` and `CHANGELOG.md` referencing `ADR-0054`.
2. Run sequentially after the final edit:
   - `npm run drift:check` (`< 250` LOC across all files & zero emojis)
   - `npm test` (`0` failures)
   - `npm run build:check` (`tsc --noEmit && next build`, confirm `/` stays `○` Static & `/admin/hero` stays `◐ Partial Prerender`)

---

## 5. Acceptance Criteria Checklist
- [x] Every Hero Act (`Act 1`, `Act 2`, `Act 3`) displays translucent dark circular Pencil edit button aligned to the `.page-container` right edge opposite its title for signed-in staff.
- [ ] Clicking Pencil opens `/admin/hero?act=1|2|3` in a new tab directly on the matching Act tab.
- [ ] Anonymous / customer visitors see `null` (`renderToString` SSR & client mount) with `/` remaining `○` Static.
- [ ] Inactive Hero Acts (`opacity <= 0.5`) have `pointer-events: none` and `visibility: hidden` so hidden Act buttons never intercept clicks.
- [ ] `VideoStoryHero.tsx` (`< 170` LOC), `HeroStoryActs.tsx` (`< 130` LOC), `HeroEditorClient.tsx` (`<= 235` LOC), and `AdminQuickEditButton.tsx` (`< 80` LOC) satisfy the `< 250` LOC invariant.
- [ ] `npm run drift:check`, `npm test`, and `npm run build:check` all pass cleanly after final edit.
