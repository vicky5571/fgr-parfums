# Handover: Restored Mobile Brand Masthead & Persistent Floating Bottom Navigation Dock

- **Status:** Execution-Ready (`Planning-Only Session Complete`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0050-mobile-masthead-and-floating-bottom-dock.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-mobile-masthead-and-floating-bottom-dock-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-mobile-masthead-and-floating-bottom-dock.md`
- **Refs:** ADR-0014, ADR-0015, ADR-0018, ADR-0019, ADR-0034, ADR-0041, ADR-0045, ADR-0049, ADR-0050

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Manifest & Explicit Do-Not-Touch List

### Files Modified / Created / Deleted (Option B1 Execution Order)
1. `src/app/globals.css` *(Modify)* — Add `.mobile-bottom-dock`, `.mobile-footer-dock-pad`, `@media (max-height: 500px) and (max-width: 767px)` suppression, and `.hero-stage-shell` portrait `< 768px` dock clearance.
2. `src/components/common/MobileBottomDock.tsx` *(Create, ~85 LOC)* — Floating bottom pill navigation dock (`md:hidden`, `4` equal tabs, `48px` tap height, `z-30`, zero emojis).
3. `src/components/common/Header.tsx` *(Modify, ~200 LOC)* — Restore visible `"FGR PARFUMS"` wordmark `< 768px`, remove `<MobileIconNav />`, render `{!mobileMenuOpen && <MobileBottomDock links={navLinks} />}` as Fragment sibling **outside** `<header>`.
4. `src/components/common/MobileIconNav.tsx` *(Delete)* — Remove temporary top-bar icon navigation experiment.
5. `src/components/common/SiteFooter.tsx` *(Modify, ~22 LOC)* — Switch `py-10` to `pt-10 mobile-footer-dock-pad` covering all `10` storefront routes.
6. `src/components/product/NoteStoryScrollytelling.tsx` *(Modify, ~197 LOC)* — Reserve `< 768px` bottom dock clearance (`pb-24 md:pb-4 lg:py-0`) and slightly trimmed mobile panel height.
7. `src/components/product/ProductDetailClient.tsx` *(Modify, ~155 LOC)* — Raise mobile toast above dock (`bottom-24 left-4 right-4 md:bottom-6 ...`).
8. `tests/mobile-nav.test.ts` *(Create, ~65 LOC)* — Pure TS contract tests runnable under `node --experimental-strip-types --test`.

### Explicit Do-Not-Touch List (Preserve Cleanly)
- **UNCOMMITTED APPROVED WORKSPACE FIXES — DO NOT REVERT WITH `git checkout` / `git reset`:**
  - `src/components/home/BrandManifesto.tsx` (`219` LOC, lines `133, 193`: `hidden ... md:grid lg:contents` hides floating botanical/vessel cards on `< 768px` while keeping `768px+` untouched per user request).
  - `src/components/common/AdminNavButton.tsx` (`&#8599;` typographic arrow + `onNavigate` prop in drawer).
  - `src/components/home/HighlightSlideStage.tsx` (`line 86` `&#8599;`) & `src/components/home/EditorialTeasers.tsx` (`lines 54, 76` `&#8599;`).
  - `src/app/globals.css:216-230` (`.touch-target::after` horizontal `-2px` / `360px: -3px` inset).
  - `src/components/common/Header.tsx:104-107` (`hidden md:flex` moving `LanguageSwitcher` into drawer on `< 768px`).
- **`src/components/home/VideoStoryHero.tsx` (`244` LOC):** At tight `< 250` LOC ceiling; Hero clearance is handled completely via `.hero-stage-shell` in `src/app/globals.css`.
- **`src/app/admin/layout.tsx`, `src/components/admin/AdminFooter.tsx`, & all `/admin/*`:** Backoffice does NOT render storefront `<Header />` or `<SiteFooter />`; keep completely untouched.
- **Individual storefront `page.tsx` `<main>` tags (`cart/page.tsx`, `bespoke/page.tsx`, `login/page.tsx`, `account/page.tsx`, etc.):** Bottom dock clearance is centralized in `SiteFooter.tsx` + `globals.css`.
- **`src/types/*`, `src/lib/i18n/*`, `src/lib/whatsapp.ts`, `supabase/`:** No type, translation dictionary, checkout text, or database changes required.

---

## 2. Numbered Execution Instructions (With Verbatim Code Snippets)

### Step 1 — `src/app/globals.css`: Add Mobile Dock, Footer Clearance, Hero Shell & Landscape Suppression

#### Current Code (`src/app/globals.css:201-237`):
```css
  .safe-bottom {
    padding-bottom: max(1rem, env(safe-area-inset-bottom, 0px));
  }
}

.hero-stage-shell {
  padding-bottom: max(2rem, env(safe-area-inset-bottom, 0px));
}

@media (min-width: 640px) {
  .hero-stage-shell {
    padding-bottom: max(3rem, env(safe-area-inset-bottom, 0px));
  }
}

@media (pointer: coarse) {
  .touch-target {
    position: relative;
  }
  .touch-target::after {
    content: "";
    position: absolute;
    inset: -6px -2px;
  }
  @media (min-width: 360px) {
    .touch-target::after {
      inset: -6px -3px;
    }
  }
}

@media (max-height: 580px) {
  .hero-stage-shell {
    padding-top: 4.25rem;
    padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
  }
```

#### Action:
1. Replace `.hero-stage-shell` + `@media (min-width: 640px)` block (`lines 206-214`) so `< 768px` portrait reserves bottom space above the floating pill (`max(6.25rem, calc(5.25rem + env(safe-area-inset-bottom, 0px)))`), switching to `3rem` at `@media (min-width: 768px)`:
```css
.hero-stage-shell {
  padding-bottom: max(6.25rem, calc(5.25rem + env(safe-area-inset-bottom, 0px)));
}

@media (min-width: 768px) {
  .hero-stage-shell {
    padding-bottom: max(3rem, env(safe-area-inset-bottom, 0px));
  }
}

.mobile-bottom-dock {
  bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
}

.mobile-footer-dock-pad {
  padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
}

@media (min-width: 768px) {
  .mobile-footer-dock-pad {
    padding-bottom: 2.5rem;
  }
}
```
2. Inside `@media (max-height: 580px)` (`line 232-236`), remove `padding-bottom: max(0.75rem, ...)` from the general `580px` block (keep `padding-top: 4.25rem;`) AND add the dedicated `@media (max-height: 500px) and (max-width: 767px)` + desktop `@media (max-height: 580px) and (min-width: 768px)` guards right before/after so phones `501px–580px` tall do NOT overlap `.hero-footer-bar` with the dock:
```css
@media (max-height: 580px) {
  .hero-stage-shell {
    padding-top: 4.25rem;
  }
  /* keep existing .type-hero-act1 .. .story-panel-stage rules unchanged */
}

@media (max-height: 580px) and (min-width: 768px) {
  .hero-stage-shell {
    padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
  }
}

@media (max-height: 500px) and (max-width: 767px) {
  .mobile-bottom-dock {
    display: none !important;
  }
  .mobile-footer-dock-pad {
    padding-bottom: max(2rem, env(safe-area-inset-bottom, 0px));
  }
  .hero-stage-shell {
    padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));
  }
}
```

---

### Step 2 — Create `src/components/common/MobileBottomDock.tsx` (< 100 LOC)

Reuse the verified inline SVG glyphs from `src/components/common/MobileIconNav.tsx` (`lines 17-50`), switching styling from the cramped top bar into the detached floating bottom pill (`z-30`, `min-h-[48px]`, label under icon, `--gold-strong` on `--gold-soft` active indicator):

```tsx
'use client';

import React from 'react';
import Link from 'next/link';

export interface MobileNavItem {
  label: string;
  href: string;
  active: boolean;
}

interface MobileBottomDockProps {
  links: MobileNavItem[];
}

function DockRouteIcon({ href }: { href: string }) {
  if (href === '/') {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
        <path d="M9 21V12h6v9" />
      </svg>
    );
  }
  if (href.startsWith('/catalog')) {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="3" width="6" height="4" rx="1" />
        <rect x="6" y="7" width="12" height="14" rx="2" />
        <line x1="9" y1="13" x2="15" y2="13" />
      </svg>
    );
  }
  if (href.startsWith('/journal')) {
    return (
      <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z" />
        <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  }
  return (
    <svg className="h-4 w-4 shrink-0 stroke-current" viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 2h4" />
      <path d="M10 2v5l-4.5 9.2A2.5 2.5 0 0 0 7.7 20h8.6a2.5 2.5 0 0 0 2.2-3.8L14 7V2" />
      <path d="M7.5 15h9" />
    </svg>
  );
}

export function MobileBottomDock({ links }: MobileBottomDockProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className="mobile-bottom-dock fixed left-3 right-3 z-30 mx-auto max-w-[420px] grid grid-cols-4 gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/92 px-2 py-1.5 backdrop-blur-md [box-shadow:var(--panel-shadow)] md:hidden"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={link.active ? 'page' : undefined}
          className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            link.active
              ? 'border-[var(--gold-border)] bg-[var(--gold-soft)] text-[var(--gold-strong)] font-semibold'
              : 'border-transparent text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)]'
          }`}
        >
          <DockRouteIcon href={link.href} />
          <span className="max-w-full truncate font-mono text-[9px] min-[360px]:text-[10px] uppercase tracking-[0.08em] leading-none">
            {link.label}
          </span>
        </Link>
      ))}
    </nav>
  );
}
```

---

### Step 3 — `src/components/common/Header.tsx`: Restore Masthead & Mount Sibling Dock

#### Current Code (`src/components/common/Header.tsx:10-68` & `198-203`):
```tsx
import { AdminNavButton } from './AdminNavButton.tsx';
import { MobileIconNav } from './MobileIconNav.tsx';
import { useCart } from '../../lib/cart-store.ts';
```
```tsx
          <Link
            href="/"
            className="inline-flex items-center gap-2 sm:gap-3 whitespace-nowrap font-serif text-sm sm:text-xl font-normal tracking-[0.16em] sm:tracking-[0.2em] text-[var(--ink)] transition hover:opacity-80"
          >
            <span
              className="relative h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-md border border-[var(--line)] transition-colors"
              aria-hidden="true"
            >
              <Image
                src="/images/brand/fgr-logo.webp"
                alt=""
                fill
                sizes="36px"
                priority
                className="object-cover object-[50%_52%] scale-[1.5]"
              />
            </span>
            <span className="sr-only md:not-sr-only">FGR PARFUMS</span>
          </Link>
          <span className="hidden xl:inline-block font-mono text-[9px] uppercase tracking-[0.2em] border-l border-[var(--line)] pl-6 text-[var(--muted)]">
            {t.common.nav.brandTagline}
          </span>
        </div>

        {/* Mobile Quick Icon Navigation */}
        <MobileIconNav links={navLinks} onNavigate={() => setMobileMenuOpen(false)} />
```
```tsx
      )}
    </header>
  );
}
```

#### Action:
1. Replace `import { MobileIconNav } from './MobileIconNav.tsx';` with `import { MobileBottomDock } from './MobileBottomDock.tsx';`.
2. Wrap return in React Fragment (`<>` before `<header ...>` and `</>` after `</header>`).
3. Restore `<span className="sr-only md:not-sr-only">FGR PARFUMS</span>` to `<span>FGR PARFUMS</span>` with compact `320px` wordmark scale on `<Link href="/">`:
   `text-[13px] min-[360px]:text-sm sm:text-xl font-normal tracking-[0.14em] min-[360px]:tracking-[0.16em] sm:tracking-[0.2em]`
4. Delete `{/* Mobile Quick Icon Navigation */}` + `<MobileIconNav ... />` from inside `<header>` (`lines 65-66`).
5. Directly after `</header>` (inside `<>...</>`), mount sibling dock with drawer mutual exclusion:
```tsx
    </header>
    {!mobileMenuOpen && <MobileBottomDock links={navLinks} />}
    </>
```

---

### Step 4 — Delete `src/components/common/MobileIconNav.tsx`
Remove the obsolete top-bar icon bar file cleanly (`rm src/components/common/MobileIconNav.tsx` or `git rm` if tracked) after Step 3 updates `Header.tsx`.

---

### Step 5 — `src/components/common/SiteFooter.tsx`: Centralize Storefront Bottom Dock Clearance

#### Current Code (`src/components/common/SiteFooter.tsx:13-20`):
```tsx
  return (
    <footer
      className={`border-t border-[var(--line)] bg-[var(--surface)] py-10 text-center text-xs text-[var(--muted)] font-sans ${className}`.trim()}
    >
      <div className="page-container">
        <p>{t.common.footerRights}</p>
      </div>
    </footer>
  );
```

#### Action:
Replace `py-10` with `pt-10 mobile-footer-dock-pad` so every storefront page footer (especially `/cart`, `/bespoke`, `/products/[slug]`, `/login`, `/account`, `/reset-password`) keeps scroll clearance above the mobile dock cleanly while `/admin/*` `AdminFooter.tsx` stays compact:
```tsx
    <footer
      className={`border-t border-[var(--line)] bg-[var(--surface)] pt-10 mobile-footer-dock-pad text-center text-xs text-[var(--muted)] font-sans ${className}`.trim()}
    >
```

---

### Step 6 — `src/components/product/NoteStoryScrollytelling.tsx`: Clear Bottom Dock on Sticky Sky

#### Current Code (`src/components/product/NoteStoryScrollytelling.tsx:148-152` & `183`):
```tsx
      <div
        suppressHydrationWarning
        className="story-stage-compact relative h-[min(80dvh,640px)] overflow-hidden rounded-2xl sm:h-[82dvh] lg:h-[85vh]"
        style={{ backgroundColor: palette.background, color: palette.foreground }}
      >
```
```tsx
        <div className="sticky top-0 flex h-[100dvh] items-center pt-16 pb-3 sm:pt-20 sm:pb-4 lg:py-0">
          {renderPanel(active, sunProgress)}
        </div>
```

#### Action:
1. Update the panel container height (`line 150`) to clear the dock in portrait phones/small tablets cleanly:
```tsx
        className="story-stage-compact relative h-[min(74dvh,600px)] overflow-hidden rounded-2xl sm:h-[min(78dvh,620px)] md:h-[82dvh] lg:h-[85vh]"
```
2. Update the sticky alignment wrapper (`line 183`) from `pb-3 sm:pb-4 lg:py-0` to `pb-24 md:pb-4 lg:py-0`:
```tsx
        <div className="sticky top-0 flex h-[100dvh] items-center pt-16 pb-24 sm:pt-20 md:pb-4 lg:py-0">
```

---

### Step 7 — `src/components/product/ProductDetailClient.tsx`: Lift Toast Above Floating Dock (`< md`)

#### Current Code (`src/components/product/ProductDetailClient.tsx:143-147`):
```tsx
        <div
          role="status"
          className="fixed bottom-4 left-4 right-4 sm:bottom-6 sm:left-auto sm:right-6 sm:max-w-md z-50 safe-bottom flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-3.5 shadow-2xl backdrop-blur-md text-xs font-mono text-[var(--ink)] animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
```

#### Action:
Lift mobile toast to `bottom-24` and align desktop reset to `md:` (`768px+`, matching dock visibility boundary):
```tsx
          className="fixed bottom-24 left-4 right-4 md:bottom-6 md:left-auto md:right-6 md:max-w-md z-50 safe-bottom flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-3.5 shadow-2xl backdrop-blur-md text-xs font-mono text-[var(--ink)] animate-in fade-in slide-in-from-bottom-2 duration-200"
```

---

### Step 8 — Create `tests/mobile-nav.test.ts`: Source Contract & Stacking Tests

Author a pure Node test (`node --experimental-strip-types --test`, matching `tests/smoke.test.ts` — do **not** directly import `.tsx` files as JSX modules) asserting structural invariants via `fs.readFileSync`:
1. `Header.tsx` restores `FGR PARFUMS` without `sr-only md:not-sr-only`, renders `MobileBottomDock` **after** `</header>` (`!mobileMenuOpen && <MobileBottomDock`), and removes `MobileIconNav`.
2. `MobileIconNav.tsx` does not exist on disk.
3. `MobileBottomDock.tsx` enforces `z-30`, `md:hidden`, `grid-cols-4`, `min-h-[48px]`, `aria-current`, zero emojis, and `< 250 LOC`.
4. `globals.css` contains `.mobile-bottom-dock`, `.mobile-footer-dock-pad`, and `@media (max-height: 500px) and (max-width: 767px)` suppression for dock & hero shell.
5. `SiteFooter.tsx` applies `mobile-footer-dock-pad`, `ProductDetailClient.tsx` lifts toast (`bottom-24` + `md:bottom-6`), and `BrandManifesto.tsx` retains mobile `< 768px` floating card hiding (`hidden ... md:grid lg:contents`).

---

## 3. Acceptance Criteria Checklist (Verification Before Claiming Done)

- [x] `npm run drift:check` exits `0` (`✅ No drift detected`; all TS/TSX `< 250 LOC`, zero emojis).
- [x] `npm test` exits `0` (`fail 0`, including `tests/mobile-nav.test.ts`).
- [x] `npm run build:check` exits `0` (`tsc --noEmit` + `next build` clean).
- [ ] Live responsive QA (Chrome DevTools / browser preview) verified across `320×568`, `375×812`, `667×375` (landscape `<= 500px`), `680×800` (`sm`–`< md`), `768×1024`, and `1280×800` (Light & Dark themes, EN & ID):
  - Top bar renders `[Logo] FGR PARFUMS ... [Theme] [Bag] [≡]` with zero wordmark hiding/wrap at `320px`.
  - Bottom dock renders in portrait `< 768px`, hides cleanly on `≡` drawer open & height `<= 500px` (landscape / keyboard), and clears Hero controls, Scrollytelling waves, Product `"Added to Bag"` toast, Cart/Bespoke CTAs, and `SiteFooter`.
  - Update `CHANGELOG.md` and `docs/SESSION_STATE.md` upon implementation completion and commit all verified changes cleanly.

