# Spec: Brand Manifesto Parallax Design

- **Status:** Approved
- **Date:** 2026-11-21
- **Refs:** ADR-0013, ADR-0002, ADR-0004

---

## 1. Executive Summary

This specification defines the visual anatomy, scroll-driven parallax mechanics, and accessibility guards for the **Brand Manifesto** section (`<BrandManifesto />`) located on the FRG Parfume homepage. Guided by ADR-0013, the component delivers an atmospheric, three-tiered spatial experience communicating the house's solivagant philosophy (*"Buat yang jalan sendiri"*), executing at a locked 60fps without third-party animation libraries.

---

## 2. Spatial Architecture & Layer Anatomy

### 2.1 Section Geometry
- **Height**: `min-h-[85vh]` full-bleed responsive container.
- **Background**: Continuous canvas matching `var(--bg)` with `overflow-hidden`.
- **Z-Index Layering**:
  ```
  Layer 0 (Base Canvas)   ──> var(--bg)
  Layer 1 (Ambient Glow)  ──> Radial gradient (drift 0.25x)
  Layer 2 (Orbit Rings)   ──> SVG concentric rings (drift 0.10x)
  Layer 3 (Noise Grain)   ──> SVG feTurbulence static overlay (opacity 0.04)
  Layer 4 (Content Stage) ──> Eyebrow, 3-line serif quote, narrative paragraphs, scroll hairline
  ```

### 2.2 Layer Details
1. **Layer 1: Ambient Radial Glow**:
   - Styling: `radial-gradient(circle at 50% 50%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 70%)`.
   - Motion: `translateY(offset * 0.25px)` calculated relative to the section's viewport entry.
2. **Layer 2: Celestial Orbit Rings**:
   - Styling: Concentric SVG circular strokes (`stroke-[var(--line)] stroke-opacity-40`).
   - Motion: `translateY(offset * 0.10px)` providing foreground/background parallax separation.
3. **Layer 3: Noise Grain Filter**:
   - Filter: `<filter id="noiseFilter"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" /></filter>`.
   - Role: Imparts a tactile, analog paper texture over the dark gradient.

---

## 3. Scroll Engine & Lifecycle Performance

### 3.1 IntersectionObserver & rAF Coordination
```typescript
// 'use client'
export function BrandManifesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const isVisibleRef = useRef<boolean>(false);
  const rafIdRef = useRef<number | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    // 1. Accessibility gate
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    // 2. Viewport visibility gate
    const observer = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
    }, { threshold: 0.05 });

    if (sectionRef.current) observer.observe(sectionRef.current);

    // 3. Passive rAF-throttled scroll handler
    const onScroll = () => {
      if (!isVisibleRef.current) return;
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = requestAnimationFrame(() => {
        const rect = sectionRef.current?.getBoundingClientRect();
        if (!rect) return;
        const progress = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / (window.innerHeight + rect.height)));
        setScrollProgress(progress);
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);
```

### 3.2 Typographic Hierarchy
| Element | Typography & Style | Content |
| :--- | :--- | :--- |
| **Eyebrow** | `font-mono text-xs uppercase tracking-[0.25em] text-[var(--accent)] font-semibold` | "MANIFESTO SOLIVAGANT" |
| **Hero Quote** | `font-serif text-3xl sm:text-5xl lg:text-6xl text-[var(--ink)] font-normal leading-tight max-w-4xl` | "Wangi yang tidak memohon perhatian, melainkan tinggal dalam ingatan yang memilih untuk mengingat." |
| **Body Narrative** | `font-sans text-base sm:text-lg text-[var(--muted)] font-light leading-relaxed max-w-2xl` | 2 short paragraphs detailing raw artisanal extraction. |
| **Scroll Indicator** | `h-px bg-[var(--accent)] transition-all duration-75` | Scaled width `style={{ width: `${scrollProgress * 100}%` }}` |

---

## 4. Architectural Invariants

- **LOC Limit**: `src/components/home/BrandManifesto.tsx` must remain strictly < 200 LOC (implemented at 159 LOC).
- **Zero Package Bloat**: 0 external animation dependencies installed.
- **Zero Emojis**: All decorative dividers and markers rely strictly on SVG lines and geometry.
- **Hydration Invariant**: SSR HTML outputs the complete static typography; hydration attaches the passive observer cleanly without layout shift.

---

## 5. Acceptance Criteria

- [x] Three-tier visual canvas (ambient radial glow, orbit rings SVG, noise grain) renders smoothly.
- [x] Scroll engine executes inside `requestAnimationFrame` with passive listener.
- [x] `IntersectionObserver` disconnects/pauses updates whenever the section is outside viewport bounds.
- [x] `prefers-reduced-motion` cleanly suppresses all transforms and renders a static layout.
- [x] Component length strictly < 250 LOC (159 LOC).
- [x] Zero drift detected, 40/40 tests pass, and Next.js Turbopack build succeeds.

---

## 6. Verification Results

- `npm run drift:check` → No drift detected (0 violations).
- `npm test` → 40/40 tests pass (0 failures).
- `npm run build:check` → Static page generation (30/30) succeeds with 0 errors.



