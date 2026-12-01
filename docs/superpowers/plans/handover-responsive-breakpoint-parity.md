# Handover: Cross-Breakpoint Responsive Parity & Desktop-Identical Mobile Scrollytelling

- **Status:** Execution-Ready (`Planning-Only Session Complete`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0049-responsive-breakpoint-and-fluid-scale-architecture.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-responsive-breakpoint-parity-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-responsive-breakpoint-parity.md`
- **Refs:** ADR-0002, ADR-0004, ADR-0009, ADR-0015, ADR-0023, ADR-0025, ADR-0034, ADR-0035, ADR-0036, ADR-0041, ADR-0047, ADR-0048, ADR-0049

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & One-Line Purpose

### Phase 1 — Foundation
1. `src/app/layout.tsx` — Export `viewport: Viewport` (`viewportFit: 'cover'`) cleanly alongside metadata.
2. `src/app/globals.css` — Add WCAG 1.4.4 `clamp()` `.type-*` display utilities, `.touch-target` (`pointer: coarse`), safe-area helpers, `@media (max-height: 580px)` landscape compaction classes, and `--manifesto-travel` breakpoint keyframes.

### Phase 2 — Navigation & Homepage Scroll Parity
3. `src/components/common/Header.tsx` — Tighten `md` desktop nav gap, add `.safe-top`, and constrain mobile drawer height (`max-h-[calc(100dvh-4rem)] overflow-y-auto safe-bottom`).
4. `src/components/common/AdminNavButton.tsx` — Add `hidden md:inline-flex` to inline desktop pill so `320px` bars stay uncluttered while preserving mobile drawer admin link.
5. `src/components/common/LanguageSwitcher.tsx` — Add `.touch-target` (`relative`) for `>= 44×44px` coarse-pointer tap area.
6. `src/components/common/ThemeSwitcher.tsx` — Add `.touch-target` (`relative`) for `>= 44×44px` coarse-pointer tap area.
7. `src/components/home/VideoStoryHero.tsx` — Apply `.hero-stage-shell`, `.type-hero-act1`/`.type-hero-act2`, and wrapping Act 3 pyramid rows while preserving pinned `300vh` scroll across all viewports.
8. `src/components/home/BrandManifesto.tsx` — Remove `hidden md:block`/`lg:block` on artifact cards & coordinate badges; wrap `< lg` top/bottom flow zones (`lg:contents`) + bounded `travelDist` fallback (`14px` `< 1024px`).
9. `src/components/home/HighlightSlideStage.tsx` — Apply `.type-page-display`, tune mobile padding and stage image height (`min-h-[280px]`).
10. `src/components/home/HighlightControls.tsx` — Shift chapter selector from `sm:grid-cols-4` to `grid-cols-2 lg:grid-cols-4` and add `.touch-target` on pause/prev/next buttons.

### Phase 3 — Product Scrollytelling, Commerce, Bespoke & Journal
11. `src/components/product/NoteStoryScrollytelling.tsx` — Remove `!isDesktop` switch so `320px–1360px+` renders identical sticky `100dvh` orbital sky scrollytelling (zero CLS) with compact `< lg` rail index.
12. `src/components/product/NoteStoryStage.tsx` — Apply `.type-page-display` and `.story-stage-compact` landscape spacing.
13. `src/components/product/ProductDetailHeader.tsx` — Add `flex-wrap` to breadcrumb `<nav>` and apply `.type-page-display` on `h1`.
14. `src/components/product/ProductNotesTable.tsx` — Allow Top/Heart/Base note rows to wrap cleanly at `320px` without pinching labels.
15. `src/components/product/ProductDetailClient.tsx` — Add `.touch-target` to steppers and constrain toast horizontally (`left-4 right-4 sm:left-auto safe-bottom`).
16. `src/components/cart/CartItemList.tsx` — Add `min-w-0`, wrap action row on `< 640px`, drop fixed `< sm` `min-w-[90px]`, and add `.touch-target` on `-`/`+`/remove.
17. `src/components/cart/CartView.tsx` — Reduce hydration loading container padding on mobile (`p-6 sm:p-12`).
18. `src/components/bespoke/BespokeStepperHeader.tsx` — Reveal active step title on `< 640px` and tighten mobile stepper padding.
19. `src/components/bespoke/HarmonizationStep.tsx` — Shift preset grid from `sm:grid-cols-3` to `md:grid-cols-3`.
20. `src/components/catalog/HeroSection.tsx` — Apply `.type-page-display` on `h1`.
21. `src/components/catalog/CatalogHeroHeader.tsx` — Apply `.type-section-display` on `h1`.
22. `src/components/bespoke/BespokeHeroHeader.tsx` — Apply `.type-section-display` on `h1`.
23. `src/components/journal/JournalFeedClient.tsx` — Apply `.type-page-display` on `h1`.
24. `src/components/journal/JournalArticleClient.tsx` — Add `flex-wrap` on breadcrumb `<nav>` and `.type-section-display` on `h1`.

### Phase 4 — Dialogs, Admin Backoffice & Variant `<Select>` Clipping Guard
25. `src/components/auth/ChangePasswordModal.tsx` — Add `max-h-[90dvh] overflow-y-auto` + `.touch-target` close button.
26. `src/components/admin/vessels/VesselRenameModal.tsx` — Add `max-h-[90dvh] overflow-y-auto` + `.touch-target` close button.
27. `src/components/admin/users/OneTimePasswordModal.tsx` — Add `max-h-[90dvh] overflow-y-auto`.
28. `src/components/product/DirectOrderModal.tsx` — Convert `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button.
29. `src/components/admin/notes/FragranceNoteModal.tsx` — Convert `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button.
30. `src/components/admin/users/UserFormModal.tsx` — Convert `max-h-[90vh]` -> `max-h-[90dvh]` + `.touch-target` close button.
31. `src/app/admin/layout.tsx` — Wrap admin sticky header cleanly at `320px` and adjust mobile container gutters (`px-4 sm:px-6`).
32. `src/components/admin/AdminHeaderControls.tsx` — Add `.touch-target` on utility switchers and tighten wrap gaps.
33. `src/components/admin/AdminHeaderTabs.tsx` — Tighten mobile pill padding (`px-3 py-1.5 sm:px-4 sm:py-2`) while preserving all 6 visible tabs.
34. `src/components/admin/form/ProductFormCoordinator.tsx` — Add `flex-wrap gap-3 p-3 sm:p-4 safe-bottom` to sticky save bar.
35. `src/components/ui/Select.tsx` — Add optional `portalMenu?: boolean` fixed viewport portal + `listboxRef.current` click-outside check.
36. `src/components/admin/form/VariantManagerTable.tsx` — Pass `portalMenu` to `<Select>` and add `tabIndex={0}` + `role="region"` + `aria-label` on scroll wrapper.
37. `src/components/admin/CatalogTable.tsx` — Add `tabIndex={0}` + `role="region"` + `aria-label` on `overflow-x-auto` table wrapper (keep all 5 columns/actions).
38. `src/components/admin/journal/JournalTable.tsx` — Add `tabIndex={0}` + `role="region"` + `aria-label` on `overflow-x-auto` table wrapper.
39. `src/components/admin/users/UserDirectoryTable.tsx` — Add `tabIndex={0}` + `role="region"` + `aria-label` on `overflow-x-auto` table wrapper.
40. `src/components/admin/notes/FragranceNoteTable.tsx` — Add `tabIndex={0}` + `role="region"` + `aria-label` on `overflow-x-auto` table wrapper.

---

## 2. Explicit "Do Not Touch" List

- **`src/types/*` (`index.ts`, `hero.ts`, `users.ts`, `i18n.ts`):** Zero SSOT schema changes requested; keeps `src/types/index.ts` cleanly untouched.
- **`supabase/migrations/*`, `supabase/seed.sql`, `supabase/dashboard-bootstrap.sql`:** Responsive work is purely frontend styling/DOM structure; zero database/RLS churn.
- **`src/actions/*`, `src/middleware.ts`, `src/lib/i18n/*`, `src/lib/whatsapp.ts`:** No API/localization text/WhatsApp message format mutations.
- **`src/components/home/HeroVideoCanvas.tsx` & `src/components/bespoke/LiveBottleMockup.tsx`:** Keep static dual `.mp4` crossfade canvas (`ADR-0015`/`ADR-0047`) and calibrated flacon SVG geometry (`ADR-0025`/`ADR-0026`) untouched.
- **Admin table columns & row actions (`CatalogTable`, `JournalTable`, `UserDirectoryTable`, `FragranceNoteTable`, `VariantManagerTable`):** Do **not** add `hidden sm:table-cell` or drop columns/actions on mobile (`Zero Feature Loss` invariant).
- **`package.json` / dependencies:** Zero new npm packages (`YAGNI`).

---

## 3. Numbered Execution Order

1. **Foundation (`layout.tsx`, `globals.css`):** Export `viewport` (`viewportFit: 'cover'`), define `.type-*`, `.touch-target`, `.safe-*`, `--manifesto-travel`, and `@media (max-height: 580px)` helpers. Run `npm run build:check`.
2. **Header & Homepage (`Header`, `AdminNavButton`, switchers, `VideoStoryHero`, `BrandManifesto`, `HighlightSlideStage`, `HighlightControls`):** Execute header, hero scroll containment, all-breakpoint `BrandManifesto` cards/parallax, and highlight strip updates. Verify `npm run drift:check`.
3. **Commerce, Scrollytelling, Bespoke & Journal (`NoteStoryScrollytelling`, `NoteStoryStage`, product/cart/bespoke/catalog/journal components):** Remove `!isDesktop` flattening, adapt mobile rail/stage, fix `CartItemList` `320px` wrapping, add Bespoke active mobile title + `md:grid-cols-3`, update headings. Verify `npm run drift:check` + `npm test`.
4. **Dialogs, Admin Shell, Select Portal & Tables (`modals`, `admin/layout`, controls/tabs, `ProductFormCoordinator`, `Select`, 5 tables):** Add `max-h-[90dvh]` modal scrolling, refine admin shell, wire `Select` `portalMenu`, add accessible table wrappers.
5. **Final Verification & Session Docs:** Run `npm run drift:check`, `npm test`, `npm run build:check`; inspect UI across `320px`, `375px`, `667×375` landscape, `768px`, `1024px`, `1440px` (Light/Dark + EN/ID); update `docs/SESSION_STATE.md` & `CHANGELOG.md`.

---

## 4. Exact Current Snippets & Concrete Change Instructions (Phases 1 & 2)

### 4.1 `src/app/layout.tsx`
- **Current (`lines 1, 22-25`):**
```tsx
import type { Metadata } from "next";
...
export const metadata: Metadata = {
  title: "FGR Parfums — Official Store",
  description: "Artisanal Haute Parfumerie fragrance collection from FGR Parfums",
};
```
- **Change:** Import `Viewport` and export `viewport` beside `metadata`:
```tsx
import type { Metadata, Viewport } from "next";
...
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
```

### 4.2 `src/app/globals.css`
- **Current (`lines 118-120`):**
```css
html, body {
  overflow-x: clip;
}
```
- **Current (`lines 224-231`):**
```css
    @keyframes manifesto-card-down {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(0, 38vh, 0); }
    }
    @keyframes manifesto-card-up {
      from { transform: translate3d(0, 0, 0); }
      to { transform: translate3d(0, -38vh, 0); }
    }
```
- **Change:** Add `scroll-padding-top: 5.5rem;` onto `html`; parameterize `.manifesto-section { --manifesto-travel: 14px; }` with `@media (min-width: 1024px) { .manifesto-section { --manifesto-travel: 38vh; } }` and replace `38vh` / `-38vh` with `var(--manifesto-travel)` / `calc(var(--manifesto-travel) * -1)`. Append semantic utilities (`@layer utilities` or direct utility classes below `.max-w-page-content`):
  - `.type-hero-act1`: `font-size: clamp(2.25rem, 1.4rem + 4.2vw, 5.625rem); overflow-wrap: anywhere;`
  - `.type-hero-act2`: `font-size: clamp(2.75rem, 1.6rem + 5.2vw, 6.875rem); overflow-wrap: anywhere;`
  - `.type-page-display`: `font-size: clamp(2rem, 1.35rem + 3vw, 4.75rem); overflow-wrap: anywhere;`
  - `.type-section-display`: `font-size: clamp(1.75rem, 1.25rem + 2.2vw, 3.75rem); overflow-wrap: anywhere;`
  - `.safe-top { padding-top: env(safe-area-inset-top, 0px); }` and `.safe-bottom { padding-bottom: max(1rem, env(safe-area-inset-bottom, 0px)); }`
  - Coarse pointer extended hit box:
```css
@media (pointer: coarse) {
  .touch-target {
    position: relative;
  }
  .touch-target::after {
    content: "";
    position: absolute;
    inset: -6px;
  }
}
@media (max-height: 580px) {
  .hero-stage-shell {
    padding-top: 4.25rem;
    padding-bottom: 0.75rem;
  }
  .hero-stage-shell .type-hero-act1 {
    font-size: clamp(1.75rem, 4.5dvh, 2.75rem);
  }
  .hero-stage-shell .type-hero-act2 {
    font-size: clamp(2rem, 5.5dvh, 3.25rem);
  }
  .hero-stage-shell .hero-cta-row {
    margin-top: 1rem;
  }
  .hero-stage-shell .hero-pyramid {
    margin-top: 0.75rem;
  }
  .story-stage-compact h3 {
    font-size: clamp(1.75rem, 5dvh, 2.75rem);
  }
}
```

### 4.3 `src/components/common/Header.tsx`, `AdminNavButton.tsx`, `LanguageSwitcher.tsx`, `ThemeSwitcher.tsx`
- **Current `Header.tsx` (`lines 33-38, 65, 136-138, 152-154`):**
```tsx
    <header
      className={`${
        isFixed ? 'fixed left-0 right-0' : 'sticky'
      } top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`}
    >
...
        <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-wider">
...
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
...
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--surface)] px-6 py-4 flex flex-col gap-3">
```
- **Change (`Header.tsx`):** Add `safe-top` on `<header>`; tighten nav to `hidden md:flex items-center md:gap-5 lg:gap-8 text-xs font-mono uppercase tracking-wider`; add `touch-target` to mobile menu button (`className="touch-target md:hidden p-2 rounded-lg ..."`); add `max-h-[calc(100dvh-4.25rem)] overflow-y-auto safe-bottom` to drawer wrapper.
- **Current `AdminNavButton.tsx` (`lines 89-92`):**
```tsx
  return (
    <Link
      href="/admin"
      className="relative inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400 transition-all hover:border-amber-400 hover:bg-amber-500/20 active:scale-95"
```
- **Change (`AdminNavButton.tsx`):** Swap `relative inline-flex` -> `hidden md:inline-flex` (keeping `isMobileDrawer` link on `lines 74-86` unchanged).
- **Change (`LanguageSwitcher.tsx:26` & `ThemeSwitcher.tsx:41`):** Prepend `touch-target ` inside each button's `className` (both already use `flex` / `relative` can be added by `.touch-target`).

### 4.4 `src/components/home/VideoStoryHero.tsx` (`244` LOC — keep `<= 246` LOC!)
- **Current (`lines 140, 149, 172, 195-210`):**
```tsx
        <div className="page-container relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12">
...
              <h1 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.05] tracking-tight">
...
              <h2 className="font-serif text-6xl sm:text-8xl lg:text-9xl font-normal leading-[1.02] tracking-tight">
...
              <h2 className="font-serif text-5xl sm:text-7xl lg:text-8xl font-normal leading-[1.08] tracking-tight max-w-[14ch]">
                {act3.title}
              </h2>
              <div className="mt-8 w-full max-w-sm flex flex-col font-mono text-xs tracking-wider">
                {act3.pyramidNotes.map((row, idx) => (
                  <div key={`${row.level}-${idx}`} className="flex justify-between py-2 border-b border-white/15">
                    <span className="text-white/50 uppercase">{row.level}</span>
                    <span className="text-white/90">{row.notes}</span>
                  </div>
                ))}
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-4">
```
- **Change (`VideoStoryHero.tsx`):**
  - Line `140`: add `hero-stage-shell safe-bottom` -> `className="page-container hero-stage-shell safe-bottom relative z-20 h-full flex flex-col justify-between pt-20 pb-8 sm:pb-12"`.
  - Line `149`: `text-5xl sm:text-7xl lg:text-8xl` -> `type-hero-act1`.
  - Line `172`: `text-6xl sm:text-8xl lg:text-9xl` -> `type-hero-act2`.
  - Line `195`: `text-5xl sm:text-7xl lg:text-8xl ... max-w-[14ch]` -> `type-hero-act1 ... max-w-[16ch]`.
  - Line `198`: add `hero-pyramid`; line `200`: `flex flex-wrap justify-between gap-x-4 gap-y-0.5 py-1.5 sm:py-2 border-b border-white/15`; lines `155`, `181`, `206`: append `hero-cta-row` class.

### 4.5 `src/components/home/BrandManifesto.tsx`
- **Current (`lines 48-52, 130, 145, 160, 167, 174, 181`):**
```tsx
      const travelDist = sectionHeight * 0.45;
      if (card1Ref.current) card1Ref.current.style.transform = `translate3d(0, ${next * travelDist}px, 0)`;
      if (card2Ref.current) card2Ref.current.style.transform = `translate3d(0, ${-next * travelDist}px, 0)`;
...
      <div ref={card1Ref} className="manifesto-card-down absolute left-6 sm:left-14 top-14 w-44 sm:w-52 p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 hidden md:block">
...
      <div ref={card2Ref} className="manifesto-card-up absolute right-6 sm:right-14 bottom-14 w-48 sm:w-56 p-3.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 shadow-2xl z-20 hidden md:block">
...
      <div ref={metaLeftRef} className="manifesto-meta-up absolute left-6 sm:left-14 bottom-14 font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest hidden lg:block z-10">
...
      <div ref={metaRightRef} className="manifesto-meta-down absolute right-6 sm:right-14 top-14 font-mono text-[9px] text-[var(--gold)] uppercase tracking-widest hidden lg:block z-10 text-right">
...
      <div className="page-container relative flex min-h-[85vh] flex-col items-center justify-center py-24 text-center z-10 pointer-events-none">
...
        <blockquote className="mt-8 max-w-3xl font-serif text-2xl leading-relaxed italic sm:text-3xl lg:text-4xl space-y-2 text-[var(--ink)]">
```
- **Change (`BrandManifesto.tsx`):**
  1. Line `48`: clamp mobile parallax cleanly (`const isDesktop = window.innerWidth >= 1024; const travelDist = isDesktop ? sectionHeight * 0.45 : 14; const metaDist = isDesktop ? 60 : 12;` applied cleanly to `metaLeftRef`/`metaRightRef` too).
  2. Replace `hidden md:block` & `hidden lg:block` on all 4 cards/marginalia with visible flow styling on `< lg` promoted to `lg:absolute` on desktop: wrap the inner center content + upper/lower flow bands inside `.page-container` (`py-14 lg:py-24`) so `<div className="mb-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-[auto_1fr] items-start lg:contents">` renders `card1Ref` (`w-full max-w-[210px] ... lg:absolute lg:left-8 xl:left-14 lg:top-14 lg:w-52`) + `metaRightRef` (`text-right ... lg:absolute lg:right-8 xl:right-14 lg:top-14`) above quote on `< lg`, and `<div className="mt-10 grid w-full grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] items-end lg:contents">` renders `metaLeftRef` (`lg:absolute lg:left-8 xl:left-14 lg:bottom-14`) + `card2Ref` (`justify-self-end w-full max-w-[224px] ... lg:absolute lg:right-8 xl:right-14 lg:bottom-14 lg:w-56`) below the paragraph on `< lg`. Narrow quote at `lg:` (`lg:max-w-xl xl:max-w-2xl`) so outer cards stay clear.

### 4.6 `src/components/home/HighlightSlideStage.tsx` & `HighlightControls.tsx`
- **Current `HighlightSlideStage.tsx` (`lines 22, 33, 35, 46`):**
```tsx
      className="relative min-h-[560px] overflow-hidden transition-all duration-700 lg:min-h-[640px]"
...
      <div className="relative grid min-h-[560px] grid-cols-1 lg:min-h-[640px] lg:grid-cols-12">
        {/* Narrative column */}
        <div className="z-10 flex flex-col justify-center px-8 py-14 sm:px-12 lg:col-span-6 lg:px-14 xl:px-20">
...
          <h3 className="max-w-[9ch] font-serif text-5xl font-normal leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
```
- **Change (`HighlightSlideStage.tsx`):** Tighten padding `px-6 py-10 sm:px-10 sm:py-12 lg:col-span-6 lg:px-14 xl:px-20`, swap heading scale (`text-5xl ... xl:text-[5.25rem]` -> `type-page-display`), and reduce mobile stage image column (`line 93` `min-h-[360px]` -> `min-h-[280px] sm:min-h-[340px] lg:col-span-6 lg:min-h-full`).
- **Current `HighlightControls.tsx` (`lines 35, 91, 113, 125`):**
  - `grid-cols-2 sm:grid-cols-4 gap-5 flex-1` -> `grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 flex-1`.
  - Add `touch-target` on pause, prev, and next buttons.

---

## 5. Exact Current Snippets & Concrete Change Instructions (Phase 3)

### 5.1 `src/components/product/NoteStoryScrollytelling.tsx` & `NoteStoryStage.tsx`
- **Current `NoteStoryScrollytelling.tsx` (`lines 50-73, 122-146, 157-166, 187-200`):**
```tsx
  const [reducedMotion, setReducedMotion] = useState(false);
  // Desktop-first default keeps the prerendered markup identical to the
  // primary layout; mobile switches to static panels after hydration.
  const [isDesktop, setIsDesktop] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktop = window.matchMedia('(min-width: 1024px)');
    const update = () => {
      setReducedMotion(motion.matches);
      setIsDesktop(desktop.matches);
    };
...
  const staticMode = reducedMotion || !isDesktop;
...
      <div className="flex flex-col justify-center px-8 py-10 sm:px-12 lg:col-span-4 lg:px-12">
...
        <ul className="mt-8 flex flex-col gap-3">
...
      <div
        suppressHydrationWarning
        className="relative overflow-hidden rounded-2xl lg:h-[85vh]"
...
        <div className="relative grid min-h-[520px] grid-cols-1 lg:h-full lg:grid-cols-12">
          {renderRail(activeIndex)}
          <div className="flex items-center px-8 pb-24 sm:px-12 lg:col-span-8 lg:px-16 lg:pb-0">
...
      <div
        ref={containerRef}
        className="relative lg:h-[calc(var(--story-steps)*100vh)]"
        style={{ '--story-steps': steps.length } as React.CSSProperties}
      >
        <div className="py-10 lg:sticky lg:top-0 lg:flex lg:h-screen lg:items-center lg:py-0">
          {renderPanel(active, sunProgress)}
        </div>
        {steps.map((_, i) => (
          <div
            key={i}
            data-story-step={i}
            className="pointer-events-none absolute left-0 hidden h-screen w-px lg:block"
            style={{ top: `${i * 100}vh` }}
          />
        ))}
```
- **Change (`NoteStoryScrollytelling.tsx`):**
  1. Remove `isDesktop` state, `(min-width: 1024px)` listener, and desktop-only comment; set `const staticMode = reducedMotion;`.
  2. `renderRail` container (`line 122`): `px-5 pt-5 pb-2 sm:px-8 sm:pt-7 lg:col-span-4 lg:flex lg:flex-col lg:justify-center lg:px-12 lg:py-10`; `<ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 lg:mt-8 lg:flex-col lg:gap-3">`.
  3. `renderPanel` container (`line 157`): `className="story-stage-compact relative h-[min(78dvh,640px)] overflow-hidden rounded-2xl sm:h-[82dvh] lg:h-[85vh]"`; grid (`line 161`): `className="relative grid h-full min-h-[400px] grid-cols-1 grid-rows-[auto_1fr] lg:min-h-[520px] lg:grid-cols-12 lg:grid-rows-none"`; stage slot (`line 163`): `px-5 pb-16 sm:px-8 sm:pb-20 lg:col-span-8 lg:px-16 lg:pb-0`.
  4. Scrollytelling track (`line 187`): `className="relative h-[calc(var(--story-steps)*100dvh)]"`; sticky wrapper (`line 190`): `className="sticky top-0 flex h-[100dvh] items-center pt-16 pb-3 sm:pt-20 lg:py-0"`; sensor divs (`line 197`): `className="pointer-events-none absolute left-0 block h-[100dvh] w-px"` and `style={{ top: `${i * 100}dvh` }}`.
- **Change (`NoteStoryStage.tsx` `line 19`):** Replace `text-5xl leading-none sm:text-6xl lg:text-7xl` -> `type-page-display leading-none`.

### 5.2 Product Detail, Cart, Catalog & Journal
- **Current `ProductDetailHeader.tsx` (`lines 19, 54`):**
```tsx
      <nav className="mb-8 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
...
      <h1 className="mt-4 font-serif text-5xl font-normal tracking-tight text-[var(--ink)] sm:text-6xl lg:text-7xl">
```
- **Change:** Add `flex-wrap` to `<nav>` (`line 19`); change `text-5xl ... lg:text-7xl` (`line 54`) -> `type-page-display`.
- **Current `ProductNotesTable.tsx` (`lines 36-41`):**
```tsx
                className="flex items-baseline justify-between gap-6 border-b border-[var(--accent)]/25 py-4"
...
                <span className="text-right font-serif text-lg font-normal text-[var(--ink)] sm:text-xl">
```
- **Change:** Add `flex-wrap gap-x-6 gap-y-1` on `line 36`; set `text-left sm:text-right` on `line 41` (or keep `text-right` only when wrapping doesn't orphan).
- **Current `ProductDetailClient.tsx` (`lines 86, 98, 145`):**
  - Steppers: prepend `touch-target ` to `-` and `+` buttons.
  - Toast (`line 145`): replace `fixed bottom-6 right-6 z-50` -> `fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-50 safe-bottom max-w-sm sm:max-w-md`.
- **Current `CartItemList.tsx` (`lines 36, 53, 79, 85, 96, 104, 114`) & `CartView.tsx` (`line 26`):**
```tsx
            <div className="flex items-center gap-4">
...
              <div className="flex flex-col">
...
            <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto mt-2 sm:mt-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--line)]">
...
              <div className="text-right min-w-[90px]">
```
- **Change (`CartItemList.tsx`):** Add `min-w-0` onto `line 36` and `line 53`; change `line 79` `gap-6` -> `flex-wrap gap-3 sm:flex-nowrap sm:gap-6`; change `line 104` `min-w-[90px]` -> `min-w-0 sm:min-w-[90px]`; prepend `touch-target ` on `-`, `+`, and Remove buttons (`lines 85, 96, 114`). Change `CartView.tsx:26` `p-12` -> `p-6 sm:p-12`.
- **Display Headings (`HeroSection.tsx:19`, `CatalogHeroHeader.tsx:19`, `BespokeHeroHeader.tsx:24`, `JournalFeedClient.tsx:34`, `JournalArticleClient.tsx:28, 41`):**
  - Replace large fixed Tailwind heading sizes cleanly with `.type-page-display` (`HeroSection`, `JournalFeedClient`) and `.type-section-display` (`CatalogHeroHeader`, `BespokeHeroHeader`, `JournalArticleClient`), and add `flex-wrap` to `JournalArticleClient.tsx:28` breadcrumb `<nav>`.

### 5.3 Bespoke Stepper & Presets (`BespokeStepperHeader.tsx`, `HarmonizationStep.tsx`)
- **Current `BespokeStepperHeader.tsx` (`lines 28, 68`):**
```tsx
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
...
                <span className="hidden sm:inline">{step.title}</span>
```
- **Change:** Tighten bar padding `px-3 py-2.5 sm:px-6 sm:py-3`; swap `line 68` to `<span className={isActive ? 'inline truncate max-w-[11ch] sm:max-w-none' : 'hidden sm:inline'}>{step.title}</span>` (and add `touch-target` on clickable `<button>` `line 40`).
- **Current `HarmonizationStep.tsx` (`line 49`):** `grid grid-cols-1 gap-3 sm:grid-cols-3` -> `grid grid-cols-1 gap-3 md:grid-cols-3`.

---

## 6. Exact Current Snippets & Concrete Change Instructions (Phase 4)

### 6.1 Modal Scroll Containment & Close Hit Targets
- **Current `ChangePasswordModal.tsx` (`line 38`):**
```tsx
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)] space-y-5">
```
- **Current `VesselRenameModal.tsx` (`line 93`):**
```tsx
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)]">
```
- **Current `OneTimePasswordModal.tsx` (`line 51`):**
```tsx
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] [box-shadow:var(--panel-shadow)] space-y-4">
```
- **Change across Modals:**
  - Add `max-h-[90dvh] overflow-y-auto` into `ChangePasswordModal.tsx:38`, `VesselRenameModal.tsx:93`, and `OneTimePasswordModal.tsx:51`.
  - Update `max-h-[90vh]` -> `max-h-[90dvh]` in `DirectOrderModal.tsx:80`, `FragranceNoteModal.tsx:125`, and `UserFormModal.tsx:118`.
  - Prepend `touch-target ` to dialog close (`X`) buttons across `ChangePasswordModal.tsx:52`, `VesselRenameModal.tsx:107`, `DirectOrderModal.tsx:94`, `FragranceNoteModal.tsx:133`, and `UserFormModal.tsx:128`.

### 6.2 Admin Shell, Tabs & Sticky Form Footer
- **Current `src/app/admin/layout.tsx` (`lines 18, 30`):**
```tsx
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-serif text-lg font-bold tracking-wider text-[var(--gold)]">
...
      <main className="mx-auto max-w-7xl w-full flex-1 px-6 py-8">
```
- **Change:** Add `flex-wrap gap-3 px-4 py-3 sm:px-6 sm:py-4` to header container (`line 18`), `whitespace-nowrap` to `FGR BACKOFFICE` (`line 20`), and `px-4 sm:px-6 py-6 sm:py-8` to `<main>` (`line 30`).
- **Change `AdminHeaderControls.tsx` (`lines 28-33`):** `gap-2 sm:gap-4`, prepend `.touch-target` wrapping utility slot / pass touch target cleanly (via `LanguageSwitcher` + `ThemeSwitcher` updates already applied globally!).
- **Change `AdminHeaderTabs.tsx` (`lines 31, 36`):** Update `<Link>` padding `rounded-lg px-3 py-1.5 sm:px-4 sm:py-2 transition-colors` keeping all 6 tabs visible (`flex-wrap`).
- **Current `ProductFormCoordinator.tsx` (`line 211`):**
```tsx
        <div className="sticky bottom-6 z-20 flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-4 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
```
- **Change:** Add `flex-wrap gap-3 p-3 sm:p-4 safe-bottom` keeping Save/Cancel buttons aligned at `320px`.

### 6.3 `Select.tsx` Portal Menu + 5 Accessible Admin Tables
- **Current `src/components/ui/Select.tsx` (`lines 21-24, 57-67, 149-158`):**
```tsx
  className?: string;
  size?: 'sm' | 'md';
  align?: 'bottom' | 'top';
}
...
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        handleClose();
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, handleClose]);
...
      {isOpen && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className={`absolute left-0 right-0 z-50 rounded-xl border border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-md py-1.5 [box-shadow:var(--panel-shadow)] max-h-60 overflow-y-auto focus:outline-none ${
            align === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
```
- **Change (`Select.tsx`):**
  1. Add `import { createPortal } from 'react-dom';` and optional `portalMenu?: boolean` prop (default `false`).
  2. Update `handleClickOutside` (`lines 58-62`):
     ```ts
     const target = e.target as Node;
     const inContainer = containerRef.current?.contains(target);
     const inListbox = listboxRef.current?.contains(target);
     if (!inContainer && !inListbox) handleClose();
     ```
  3. Compute `menuCoords` (`top`, `left`, `width`) from `triggerRef.current.getBoundingClientRect()` when `isOpen && portalMenu` (updating on scroll/resize or closing on container scroll), and render the `<ul role="listbox">` inside `createPortal(..., document.body)` with `style={{ position: 'fixed', top: ..., left: ..., width: ... }}` when `portalMenu` is active (keeping default inline `<ul>` intact when `portalMenu` is `false`).
- **Change (`VariantManagerTable.tsx` `lines 78, 128`):** Add `tabIndex={0} role="region" aria-label={vText.heading}` on `overflow-x-auto` wrapper (`line 78`) and pass `portalMenu` prop to `<Select>` (`line 128`).
- **Change (`CatalogTable.tsx:63`, `JournalTable.tsx:60`, `UserDirectoryTable.tsx:45`, `FragranceNoteTable.tsx:84`):** Keep ALL existing `<thead>` / `<tbody>` columns and actions intact; add `tabIndex={0} role="region" aria-label="..."` on every `overflow-x-auto` wrapper so keyboard users can horizontally scroll full-feature tables cleanly.

---

## 7. Acceptance Criteria Checklist

- [x] `npm run drift:check` passes (`✅ No drift detected` — every TS/TSX file `< 250 LOC`, zero emojis).
- [x] `npm test` passes (`0` failures).
- [x] `npm run build:check` passes (`0` TypeScript / Next.js build errors).
- [ ] **Zero horizontal page overflow (`320px` floor):** *(Pending `chrome_devtools` MCP reconnection / manual visual QA)* Verify `document.documentElement.scrollWidth <= window.innerWidth` across `/`, `/catalog`, `/products/[slug]`, `/bespoke`, `/cart`, `/journal`, `/journal/[slug]`, `/login`, `/account`, and `/admin/*` at `320×568` & `375×812`.
- [ ] **Mobile scroll & feature parity visually verified:** *(Pending `chrome_devtools` MCP reconnection / manual visual QA)*
  - `VideoStoryHero` stays pinned with 3 readable acts & pyramid wrap on both `320×568` and `667×375` landscape.
  - `BrandManifesto` shows all 4 cards/marginalia with active bounded parallax motion and zero quote overlap from `320px` to `1440px`.
  - `NoteStoryScrollytelling` stays pinned with live orbital sun/sky transitions and step triggers across `320px–1360px+` (zero `< 1024px` hydration CLS).
  - `CartItemList` (`320px`), `BespokeStepperHeader` active mobile label, `Admin` headers/tabs, `VariantManagerTable` `Select` dropdown, and `90dvh` modals all operate cleanly in **Light Atelier & Dark Noir** and **EN & ID**.




