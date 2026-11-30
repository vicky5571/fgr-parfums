# ADR-0027: Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows

- **Status:** Accepted
- **Date:** 2026-11-25
- **Deciders:** User & Antigravity AI
- **Refs:** ADR-0001, ADR-0008, ADR-0012, ADR-0025

---

## 1. Context & Business Problem

FGR Parfums operates an offline-manual courier & payment settlement model routed directly through WhatsApp Customer Service (`docs/business-context.md`). Currently, customer recipient and shipping destination capture across the three WhatsApp checkout entry points is asymmetric:

1. **`/cart` (`CartSummaryCard.tsx`, 130 LOC):** Already collects `Nama Pemesan`, `Alamat Pengiriman`, and `Catatan Tambahan`, serializing them via `generateMultiItemWhatsAppOrderText()`, though fields are stored only in ephemeral component state.
2. **`/products/[slug]` (`ProductDetailClient.tsx` $\rightarrow$ `WhatsAppOrderButton.tsx`, 72 LOC):** Direct single-bottle order jumps immediately to `wa.me` without capturing recipient info. `generateWhatsAppOrderText()` emits blank placeholders (`• Nama: `, `• Alamat Pengiriman: `).
3. **`/bespoke` (`BespokeCoordinator.tsx`, 158 LOC $\rightarrow$ `ReviewStep.tsx`, 206 LOC):** Stage 05 (*Penyerahan & Pemesanan*) selects box packaging and jumps directly to `wa.me`, while `generateBespokeOrderText()` omits buyer identity and shipping address completely.

**Business & Operational Cost:** Because alcohol-based perfumes are subject to land/sea cargo routing restrictions outside Java and manual shipping rate calculation, missing city/district and street address forces CS into manual back-and-forth WhatsApp messages on every direct product or bespoke order, slowing response times and risking drop-off before payment.

**Technical Constraints:**
- Maintain `< 250 LOC` across every module (`src/types/index.ts` is already 239 LOC; `ReviewStep.tsx` is 206 LOC).
- Preserve ADR-0012's clean, borderless product detail layout on `/products/[slug]`.
- Keep zero external runtime dependencies, zero emojis, static/PPR storefront rendering, and WebView/mobile-safe `<a href>` navigation (immune to async `window.open` popup blockers).

---

## 2. Options Considered

### Option 1: Shared Atomic Recipient Component Inline (`/cart`, `/bespoke`) + Contextual Modal Sheet on `/products/[slug]` (Chosen)
- Extract a single reusable, theme-aware `<RecipientDetailsForm />` component encapsulating buyer name, shipping address, notes, and inline validation feedback, backed by a lightweight client draft persistence hook (`sessionStorage`/`localStorage`).
- Mount `<RecipientDetailsForm />` **inline** inside `/cart` (`CartSummaryCard.tsx`) and `/bespoke` Stage 05 (`ReviewStep.tsx` / sub-container).
- On `/products/[slug]`, keep the main product detail column borderless and uncluttered (ADR-0012); clicking *"Pesan Sekarang via WhatsApp"* opens a focused **Atelier Pre-Checkout Modal** containing order summary, `<RecipientDetailsForm />`, and a reactive `<a href={waUrl}>` final CTA.

### Option 2: Always-Visible Inline Form on All 3 Routes
- Render name, address, and notes inputs directly in page flow above `WhatsAppOrderButton` on `/products/[slug]`, as well as inline in `/cart` and `/bespoke`.
- Eliminates modal/sheet UI code, but permanently injects multi-line form inputs onto the flagship `/products/[slug]` column—degrading editorial calm for users simply reading olfactive stories or adding bottles to cart.

### Option 3: Centralized `/checkout` Pre-WhatsApp Route
- Redirect all 3 checkout triggers (`/products/[slug]`, `/cart`, `/bespoke`) to a single `/checkout` page before jumping to WhatsApp.
- Produces one shared destination page, but adds an extra route transition for quick orders, overlaps awkwardly with `/cart`'s existing summary architecture (ADR-0008), and requires cross-route serialization of transient single-bottle and custom bespoke formulas.

---

## 3. Deep Trade-Off Matrix

| Evaluation Dimension | Option 1: Shared Form + Direct Sheet (Chosen) | Option 2: Always-Visible Inline Everywhere | Option 3: Centralized `/checkout` Route |
| :--- | :--- | :--- | :--- |
| **Business & Operational Continuity** | **High** (1-round-trip CS courier quotes across all 3 channels; easy client rollback) | High (same data parity, higher bounce from visual clutter on PDP) | Moderate (extra funnel hop depresses direct impulse orders) |
| **Engineering Cost & `< 250 LOC` Risk** | **Low** (1 reusable form + 1 lightweight sheet; prevents duplicating forms inside `ReviewStep` / `ProductDetailClient`) | Moderate (risks pushing PDP & `ReviewStep` over 250 LOC unless extracted anyway) | High (route state serialization for bespoke formula + PDP intent + cart sync) |
| **Editorial Integrity (ADR-0012)** | **100% Preserved** (PDP stays borderless until user triggers order CTA) | Degraded (permanent form inputs inside product gallery column) | Preserved |
| **Data Integrity & WebView Safety** | **Strong** (`<a href>` computed synchronously from reactive state avoids IG/TikTok popup blocks; SSOT extended cleanly) | Strong | Fragile across route hydration |

---

## 4. Decision & Architectural Contracts

We adopt **Option 1: Shared Atomic Recipient Component Inline (`/cart`, `/bespoke`) + Contextual Modal Sheet on `/products/[slug]`**.

### 4.1 SSOT Modularity Guard (`< 250 LOC` Compliance)
Because `src/types/index.ts` is already at **239 LOC** (`MAX_LOC = 250` in `scripts/drift-check.ts`), new shared checkout/recipient contracts (e.g. `RecipientDetails` and bespoke recipient payload extensions) will reside in a dedicated sub-module (`src/types/checkout.ts`) and be **re-exported from `src/types/index.ts`**, keeping every type file safely under 250 lines while preserving the single-import SSOT rule.

### 4.2 Uniform WhatsApp Serialization (`src/lib/whatsapp.ts`)
All three generators (`generateWhatsAppOrderText`, `generateMultiItemWhatsAppOrderText`, `generateBespokeOrderText` + `generateBespokeOrderUrl`) must support consistent buyer details (`customerName`, `shippingAddress`, `notes`) formatted cleanly with `encodeURIComponent` safety and zero emoji characters.

### 4.3 WebView & Mobile Resilience
All final "Lanjutkan ke WhatsApp" / "Pesan" triggers remain native anchor links (`<a href={whatsappUrl} target="_blank" rel="noopener noreferrer">`) rather than imperative `window.open()` calls, guarding against popup blockers inside Instagram/TikTok in-app browsers while supporting `onClick` validation interception (`e.preventDefault()`) when required fields are incomplete.

---

## 5. Consequences & Accepted Technical Debt

### Positive
- Eliminates CS back-and-forth across direct product purchases (`/products/[slug]`), multi-item bundles (`/cart`), and custom atelier formulas (`/bespoke`).
- Reuses a single `<RecipientDetailsForm />` component so field labels, validation rules, and placeholders stay identical across Light/Dark Atelier and Bespoke Dark Noir surfaces.
- Zero runtime dependencies, zero database migrations, and 100% preservation of static SSG/PPR storefronts.

### Accepted Negative Consequences / Technical Debt
- Direct single-bottle orders on `/products/[slug]` shift from 1-click redirect to 2-step (click order CTA $\rightarrow$ fill/confirm sheet $\rightarrow$ click WA link), intentionally trading minor impulse friction for complete shipping data.
- Because `src/app/bespoke/page.tsx` stays stateless on the server, recipient draft data persisted in client storage is local to the active browser session/device and will not follow a user across devices.
- Future addition of automated RajaOngkir shipping-cost lookup would extend `<RecipientDetailsForm />` to structured city/district IDs rather than free-text address strings.
