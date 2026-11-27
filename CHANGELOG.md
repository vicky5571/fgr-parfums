# Changelog

All notable architectural and feature updates to FRG Parfume are documented here with Spec/Plan/ADR traceability.

## [2026-11-25]
### Added
- **Homepage Olfactory Guide Section (`/`, `/journal`):**
  - Added pure category-priority selector `selectGuideArticles()` (`src/lib/journal-utils.ts`, re-exported from `src/lib/journal.ts`) prioritizing `OLFACTIVE_GUIDE` and `RITUAL` essays with draft exclusion and deterministic backfill.
  - Added starter concentration guide `'memilih-edp-vs-extrait'` (`src/lib/mock-journal.ts`) and idempotent PostgreSQL seed (`supabase/migrations/20261125000003_seed_edp_extrait_guide.sql`) plus unit tests (`tests/journal.test.ts`).
  - Added pure SSR Dual-Canvas component `OlfactoryGuideSection` (`src/components/home/OlfactoryGuideSection.tsx`) and upgraded `HomePage` (`src/app/page.tsx`) to `async` `await fetchLiveArticles()` directly below `BrandManifesto` and above untouched `EditorialTeasers`.
  - Spec: `docs/superpowers/specs/2026-11-25-homepage-olfactory-guide-section-design.md` | Plan: `docs/superpowers/plans/2026-11-25-homepage-olfactory-guide-section.md` | Refs: `ADR-0030`
- **Bespoke Vessel Readiness & Admin Management (`/admin/vessels`, `/bespoke`):**
  - Added PostgreSQL schema `public.bespoke_vessels` (`supabase/migrations/20261125000002_create_bespoke_vessels.sql`) and matching idempotent seed in `supabase/seed.sql` for `30ml` (`Travel Flacon`) and `50ml` (`Standard Atelier`) with RLS policies.
  - Added SSOT contracts (`src/types/bespoke-vessels.ts` re-exported from `src/types/index.ts`), dual Supabase/offline memory persistence (`src/lib/bespoke-vessels.ts`), Server Action cache revalidation (`src/actions/bespoke-vessels.ts`), and fifth Admin navigation tab `"Bejana Bespoke"` (`BespokeVesselManager.tsx`).
  - Added dynamic pricing catalog support in `calculateBespokePrice()` (`src/lib/bespoke.ts`), smart initial vessel selection in `createInitialBespokeState()` (`src/lib/bespoke-reducer.ts`), `"Sedang Habis"` disabled card state, and all-out-of-stock WhatsApp restock consultation guard in `VesselStep.tsx`.
  - Spec: `docs/superpowers/specs/2026-11-25-bespoke-vessel-readiness-design.md` | Plan: `docs/superpowers/plans/2026-11-25-bespoke-vessel-readiness.md` | Refs: `ADR-0029`
- **Admin-Managed Bespoke Surcharges, Custom Liquid Colors & Visibility (`/admin/notes`, `/bespoke`):**
  - Extended `public.fragrance_notes` (`20261125000001_extend_fragrance_notes_bespoke_fields.sql`) and `FragranceNote` SSOT with `bespokeSurcharge`, `liquidColor`, and `isBespokeActive`, backed by dynamic card pricing/color rendering and `/bespoke` cache invalidation.
  - Spec: `docs/superpowers/specs/2026-11-25-admin-managed-bespoke-surcharges-and-liquid-colors-design.md` | Refs: `ADR-0028`
- **Unified Recipient & Shipping Capture Across WhatsApp Flows (`/cart`, `/products/[slug]`, `/bespoke`):**
  - Unified validated buyer name, shipping address, and optional notes across direct PDP order modal (`DirectOrderModal.tsx`), cart summary, and bespoke review checkout backed by `sessionStorage` draft sync (`src/lib/recipient-store.ts`).
  - Spec: `docs/superpowers/specs/2026-11-25-unified-recipient-shipping-capture-design.md` | Refs: `ADR-0027`
