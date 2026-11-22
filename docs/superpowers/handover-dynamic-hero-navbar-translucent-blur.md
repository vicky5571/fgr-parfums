# Handover: Dynamic Hero Navbar Translucent Blur Implementation

- **Date:** 2026-11-22
- **Status:** Execution-Ready
- **Refs:** ADR-0018, Spec (`docs/superpowers/specs/2026-11-22-dynamic-hero-navbar-translucent-blur-design.md`), Plan (`docs/superpowers/plans/2026-11-22-dynamic-hero-navbar-translucent-blur.md`)

---

## 1. Exact File Paths with One-Line Purpose

1. `src/components/common/Header.tsx` (Modify)
   - Adds `dynamicHero?: boolean` prop, rAF-throttled scroll observer, and dynamic frosted glassmorphism styling tokens.
2. `src/app/page.tsx` (Modify)
   - Mounts `<Header isFixed dynamicHero />` on the homepage.
3. `docs/SESSION_STATE.md` (Modify)
   - Synchronizes active phase, completed tasks, and verification gates.

---

## 2. Exact Current Code Snippets (Current Base State)

### Current `src/components/common/Header.tsx` (Lines 9-31)
```tsx
interface HeaderProps {
  showBackLink?: boolean;
  isFixed?: boolean;
}

export function Header({ showBackLink = false, isFixed = false }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalCount, isHydrated } = useCart();

  const navLinks = [
    { label: 'Home', href: '/', active: pathname === '/' },
    { label: 'Katalog', href: '/catalog', active: pathname.startsWith('/catalog') },
    { label: 'Jurnal', href: '/journal', active: pathname.startsWith('/journal') },
    { label: 'Bespoke', href: '/bespoke', active: pathname.startsWith('/bespoke') },
  ];

  return (
    <header
      className={`${
        isFixed ? 'fixed left-0 right-0' : 'sticky'
      } top-0 z-30 border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md transition-colors`}
    >
```

### Current `src/app/page.tsx` (Lines 18-24)
```tsx
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] transition-colors">
      <Header isFixed />

      <main className="w-full pb-24">
        {/* Full-Bleed Video Scrollytelling Hero */}
        <VideoStoryHero />
```

---

## 3. Exact Change Instructions

### Step 1: Modify `src/components/common/Header.tsx`
1. Update `HeaderProps` to include `dynamicHero?: boolean`:
```tsx
interface HeaderProps {
  showBackLink?: boolean;
  isFixed?: boolean;
  dynamicHero?: boolean;
}
```

2. Add `isOverHero` state and rAF-throttled scroll listener:
```tsx
export function Header({ showBackLink = false, isFixed = false, dynamicHero = false }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOverHero, setIsOverHero] = useState(dynamicHero);
  const { totalCount, isHydrated } = useCart();

  const isHeroActive = dynamicHero && isOverHero;

  React.useEffect(() => {
    if (!dynamicHero) return;

    let rafId: number | null = null;
    const updateScrollState = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        const heroThreshold = window.innerHeight * 2.0;
        setIsOverHero(window.scrollY < heroThreshold);
        rafId = null;
      });
    };

    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    updateScrollState();

    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [dynamicHero]);
```

3. Update `<header>` wrapper styling:
```tsx
  return (
    <header
      className={`${
        isFixed ? 'fixed left-0 right-0' : 'sticky'
      } top-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isHeroActive
          ? 'border-b border-white/10 bg-black/25 backdrop-blur-md text-white'
          : 'border-b border-[var(--line)] bg-[var(--bg)]/90 backdrop-blur-md text-[var(--ink)]'
      }`}
    >
```

4. Update child element styling tokens to adapt to `isHeroActive`:
```tsx
      <div className="page-container flex items-center justify-between py-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className={`font-serif text-lg sm:text-xl font-normal tracking-[0.2em] transition ${
              isHeroActive ? 'text-white hover:text-white/80' : 'text-[var(--ink)] hover:opacity-80'
            }`}
          >
            FRG PARFUME
          </Link>
          <span
            className={`hidden lg:inline-block font-mono text-[9px] uppercase tracking-[0.2em] border-l pl-6 ${
              isHeroActive ? 'border-white/20 text-white/60' : 'border-[var(--line)] text-[var(--muted)]'
            }`}
          >
            Haute Parfumerie
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-wider">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`group relative py-1 transition-colors ${
                link.active
                  ? 'text-amber-500 font-medium'
                  : isHeroActive
                  ? 'text-white/70 hover:text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {link.label}
              <span
                className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-amber-500 origin-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  link.active
                    ? 'scale-x-100 opacity-100'
                    : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-50'
                }`}
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          {/* WA Ready status */}
          <span
            className={`hidden sm:inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-wider ${
              isHeroActive ? 'text-white/70' : 'text-[var(--muted)]'
            }`}
            title="Pemesanan WhatsApp tersedia"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            WA Ready
          </span>

          <ThemeSwitcher />

          {/* Cart Button */}
          <Link
            href="/cart"
            className={`relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isHeroActive
                ? 'border-white/20 bg-white/10 text-white hover:border-amber-400 hover:text-amber-400 focus-visible:outline-white'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-[var(--accent)]'
            }`}
            aria-label={`Keranjang Belanja (${isHydrated ? totalCount : 0} item)`}
          >
            <svg
              className="h-[18px] w-[18px] stroke-current"
              viewBox="0 0 24 24"
              fill="none"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <path d="M16 10a4 4 0 0 1-8 0" />
            </svg>
            {isHydrated && totalCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[9px] font-bold leading-none text-black">
                {totalCount > 9 ? '9+' : totalCount}
              </span>
            )}
          </Link>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`md:hidden p-1.5 rounded-lg border cursor-pointer ${
              isHeroActive
                ? 'border-white/20 text-white hover:bg-white/10'
                : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
            aria-label="Buka navigasi menu"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
```

---

### Step 2: Modify `src/app/page.tsx`
Update `<Header isFixed />` to `<Header isFixed dynamicHero />`:
```tsx
// Replace:
<Header isFixed />

// With:
<Header isFixed dynamicHero />
```

---

## 4. Explicit "Do Not Touch" List

1. **Other Pages' Header Invocations**:
   - Do not pass `dynamicHero` on `/catalog`, `/journal`, `/cart`, or `/bespoke`; they must remain on standard theme sticky navbar.
2. **`src/components/home/VideoStoryHero.tsx`**:
   - The hero scrollytelling container geometry (`relative w-full h-[300vh]`) and video element contracts must remain untouched.
3. **`src/types/index.ts` SSOT**:
   - Do not modify domain entity schemas.
4. **Third-Party Package Manifest (`package.json`)**:
   - Do not install Framer Motion or GSAP.

---

## 5. Numbered Execution Order

1. Edit `src/components/common/Header.tsx` according to Section 3, Step 1.
2. Edit `src/app/page.tsx` according to Section 3, Step 2.
3. Run verification commands in sequence:
   ```bash
   npm run drift:check
   npm test
   npm run build:check
   ```
4. Update `docs/SESSION_STATE.md` and commit all files.

---

## 6. Acceptance Criteria Checklist

- [ ] `Header.tsx` remains strictly `< 210 LOC` (satisfies `< 250 LOC` invariant).
- [ ] At scroll position $y = 0$ on homepage, navbar renders translucent black with backdrop blur (`bg-black/25 backdrop-blur-md`) and luminous white text.
- [ ] Full-bleed video hero is visible through the translucent navbar without an opaque white block.
- [ ] Scrolling past $y \ge 2.0 \times \text{window.innerHeight}$ smoothly transitions the navbar back to standard theme (`bg-[var(--bg)]/90 text-[var(--ink)]`).
- [ ] In Light Mode, navigation text is white over the hero video, and dark ink over white/cream post-hero sections.
- [ ] Non-homepage routes (`/catalog`, `/journal`, etc.) continue using the standard theme header without visual changes.
- [ ] `npm run drift:check` passes with zero violations (all files < 250 LOC, zero emojis).
- [ ] `npm test` passes with 44/44 tests.
- [ ] `npm run build:check` succeeds with 36/36 static pages prerendered.


