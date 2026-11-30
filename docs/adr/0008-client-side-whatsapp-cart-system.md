# ADR 0008: Client-Side WhatsApp Bundle Cart Architecture

## Status
Accepted

## Date
2026-11-19

## Context & Business Problem
In ADR-0001 and `docs/business-context.md`, FGR Parfums established a high-converting WhatsApp checkout flow where product orders are directed immediately to customer service rather than processed through automated payment gateways.

However, the existing checkout implementation is strictly **single-item**:
1. When a user clicks "Pesan via WhatsApp" on `/products/[slug]`, a message payload is generated for that specific product variant only.
2. If a customer desires to purchase multiple fragrances (e.g. 50ml Sello Cendana + 30ml Crimson Amber), they must either send separate WhatsApp messages for each bottle or manually compose the list in WhatsApp chat with CS.
3. This friction depresses the Average Order Value (AOV) and increases cognitive burden on both customer and customer service.

The challenge is to provide a multi-item cart experience without introducing server-side session bloat, user account requirements, or inventory reservation locking that would contradict our business reality.

## Options Considered

### Option 1: Dedicated `/cart` Page with Client-Side `localStorage` & Dual Product CTAs (Chosen)
- Provide a dedicated `/cart` page (inspired by Rhen Atelier) reachable from the header cart badge (`[👜 N]`).
- State managed purely on client (`localStorage`) with no database sessions or auth barriers.
- Product detail view (`/products/[slug]`) retains **Dual Action CTAs**:
  - *"Tambah ke Keranjang"* (+ quantity selector) for multi-item shoppers.
  - *"Beli Langsung via WA"* for 1-click impulse single-bottle buyers.
- Checkout button on `/cart` compiles all line items, quantities, subtotal, and optional customer details into a single structured WhatsApp payload.
- **Trade-offs:**
  - *Pros:* Zero database overhead, instant performance, zero login friction, supports both impulse single-buyers and multi-bottle bundlers.
  - *Cons:* Cart is bound to the client's current browser/device (which is standard and expected for client-side carts).

### Option 2: Slide-Over Cart Drawer / Sheet
- Render cart in a flyout drawer overlay on the right side of the screen on every page.
- **Trade-offs:**
  - *Pros:* Keeps user on their current browsing page.
  - *Cons:* More complex modal backdrop/z-index layering, restricted viewport on mobile screens for address input.

### Option 3: Full Server-Side Cart & Database Sessions
- Persist cart items in PostgreSQL tables (`cart_items`) with anonymous sessions and cookies.
- **Trade-offs:**
  - *Pros:* Cart syncs across devices if user logs in.
  - *Cons:* Massive over-engineering. Requires database migrations, RLS policies, session cookies, and introduces data drift risks without real business upside. Violates YAGNI.

## Decision & Implementation Details
Adopt **Option 1**: Dedicated `/cart` Page with Client-Side `localStorage` & Dual Action CTAs.

1. **SSOT Contract (`src/types/index.ts`):**
   - Add `CartItem` and `MultiItemWhatsAppOrderPayload`.
2. **Pure WhatsApp Formatting (`src/lib/whatsapp.ts`):**
   - Implement `generateMultiItemWhatsAppOrderText` and `generateMultiItemWhatsAppOrderUrl`.
   - Unit test 100% of calculation and markdown text formatting in `tests/whatsapp.test.ts`.
3. **Cart State Management (`src/lib/cart-store.ts`):**
   - Implement lightweight client store with hydration safety for Next.js SSR.
   - Synchronize with `localStorage`.
4. **Header Integration (`src/components/common/Header.tsx`):**
   - Add cart icon and dynamic counter badge linking to `/cart`.
5. **Product Detail Page Dual Action (`src/app/products/[slug]/page.tsx`):**
   - Quantity selector (− [ 1 ] +).
   - "Tambah ke Keranjang" button with temporary visual toast.
   - "Beli Langsung via WA" button for immediate single-item checkout.
6. **Dedicated Cart View (`src/app/cart/page.tsx`):**
   - Empty state with link to `/catalog`.
   - Populated state with itemized list, quantity adjustment, subtotal, optional customer fields, and "Pesan Semua via WhatsApp" CTA.

## Consequences & Trade-offs
- **Positive:**
  - Eliminates multi-purchase friction and boosts AOV.
  - 100% serverless, zero database migration, zero performance overhead.
  - Fully respects business invariants in `docs/business-context.md`.
- **Negative / Accepted Trade-off:**
  - Cart contents do not transfer across different devices (standard behavior for anonymous e-commerce).
