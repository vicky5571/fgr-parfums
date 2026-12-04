# Architecture Decision Records (ADR) — FGR Parfums

Direktori ini mencatat keputusan arsitektur penting untuk project FGR Parfums.
Format penamaan: `NNNN-<slug>.md`.

| ADR | Judul | Status |
| :--- | :--- | :--- |
| [0001](0001-catalog-and-availability-schema.md) | Catalog and Availability Schema | Accepted |
| [0002](0002-typography-and-visual-identity-system.md) | Typography and Visual Identity System | Accepted |
| [0003](0003-adaptive-atelier-design-system.md) | Adaptive Atelier Design System | Accepted |
| [0004](0004-fluid-edge-editorial-layout.md) | Fluid Edge Editorial Layout | Accepted |
| [0005](0005-rhen-atelier-product-card.md) | Rhen Atelier Product Card | Accepted |
| [0006](0006-chromatic-ambient-hover-glow.md) | Chromatic Ambient Hover Glow | Accepted |
| [0007](0007-multi-route-editorial-architecture.md) | Multi-Route Editorial Architecture | Accepted |
| [0008](0008-client-side-whatsapp-cart-system.md) | Client-Side WhatsApp Bundle Cart System | Accepted |
| [0009](0009-homepage-cinematic-product-highlight-showcase.md) | Homepage Cinematic Product Highlight Showcase | Accepted |
| [0010](0010-per-product-note-storytelling.md) | Per-Product Note Storytelling Storage on product_notes Pivot | Accepted |
| [0011](0011-editorial-teasers-shared-canvas-architecture.md) | Editorial Teasers Shared Canvas Architecture | Accepted |
| [0012](0012-unified-atelier-editorial-surface-architecture.md) | Unified Rhen Atelier Editorial Surface Architecture across Public Routes | Accepted |
| [0013](0013-parallax-brand-manifesto-architecture.md) | Parallax Brand Manifesto Layering and Scroll Architecture | Accepted |
| [0014](0014-polymorphic-interactive-hover-button-and-cart-action.md) | Polymorphic Interactive Hover Button and Header Cart Micro-Interactions | Accepted |
| [0015](0015-full-bleed-video-scrollytelling-hero.md) | Full-Bleed Video Scrollytelling Hero Architecture | Accepted |
| [0016](0016-journal-articles-supabase-crud-architecture.md) | Journal Articles Supabase Schema, Server Actions CRUD & Storage Architecture | Accepted |
| [0017](0017-accessible-atelier-checkbox-component.md) | Accessible Atelier Checkbox Component | Accepted |
| [0018](0018-dynamic-hero-navbar-translucent-blur-architecture.md) | Dynamic Hero Navbar Translucent Blur Architecture | Superseded (Theme-Adaptive) |
| [0019](0019-storefront-navbar-admin-quick-access-button.md) | Storefront Navbar Admin Quick-Access Button Architecture | Accepted |
| [0020](0020-catalog-instant-search-and-multimodal-filtering.md) | Catalog Instant Search and Multi-Modal Filtering Architecture | Accepted |
| [0021](0021-dynamic-multicategory-and-fragrance-notes-crud-architecture.md) | Dynamic Multi-Category and Fragrance Notes CRUD Architecture | Superseded in Part (Notes CRUD Accepted) |
| [0022](0022-accessible-atelier-custom-select-dropdown-component.md) | Accessible Atelier Custom Select Dropdown Component | Accepted |
| [0023](0023-hybrid-kinetic-parallax-brand-manifesto.md) | Hybrid Kinetic Parallax Brand Manifesto Architecture | Accepted (Amended 2026-12-04 — Cards Removed) |
| [0024](0024-taxonomy-nomenclature-unification-and-gender-schema-refactor.md) | Taxonomy Nomenclature Unification and Full-Stack Gender Schema Refactor | Accepted |
| [0025](0025-interactive-bespoke-custom-fragrance-formulation-architecture.md) | Interactive Bespoke Custom Fragrance Formulation Architecture | Accepted |
| [0026](0026-stratified-compounding-liquid-animation-architecture.md) | Stratified Compounding Liquid Animation Architecture | Accepted |
| [0027](0027-unified-recipient-shipping-capture-whatsapp-checkout.md) | Unified Recipient & Shipping Address Capture Across WhatsApp Checkout Flows | Accepted |
| [0028](0028-admin-managed-bespoke-surcharges-and-liquid-colors.md) | Admin-Managed Bespoke Surcharges & Custom Liquid Colors on Master Fragrance Notes | Accepted |
| [0029](0029-bespoke-vessel-readiness-and-admin-management.md) | Bespoke Vessel Readiness & Admin Management | Accepted |
| [0030](0030-homepage-olfactory-guide-section.md) | Homepage Olfactory Guide Section Architecture | Accepted |
| [0031](0031-master-backed-product-fragrance-pyramid-picker.md) | Master-Backed Product Fragrance Pyramid Picker | Accepted |
| [0032](0032-note-categories-table-and-tier-filtering.md) | Normalized Note Categories Lookup Table & Tier-Scoped Note Availability | Accepted |
| [0033](0033-brand-logo-radial-aurora-background.md) | Brand Logo Radial Aurora Storefront Background Architecture | Accepted |
| [0034](0034-maximize-light-atelier-theme-parity.md) | Storefront Light Atelier Theme Parity & Warm Canvas Calibration | Accepted |
| [0035](0035-bespoke-light-atelier-wcag-contrast-and-control-legibility.md) | Bespoke Light Atelier WCAG Contrast & Interactive Control Legibility | Accepted |
| [0036](0036-shared-admin-light-dark-theme-and-semantic-status-tokens.md) | Shared Admin Light/Dark Theme Toggle & Semantic Status Tokens | Accepted |
| [0037](0037-gender-only-taxonomy-and-category-purge.md) | Gender-Only Catalog Taxonomy & Full Removal of Product Categories | Accepted |
| [0038](0038-per-product-note-display-name-alias.md) | Per-Product Fragrance Note Display Name Alias on `product_notes` | Accepted |
| [0039](0039-bespoke-vessel-rename-modal-and-label-editing.md) | Bespoke Vessel Separate Label & Subtitle Editing via Rename Modal | Superseded in Part (`ADR-0040`) |
| [0040](0040-bespoke-vessel-slot-id-and-editable-size-ml.md) | Numeric Bespoke Vessel Slot ID & Editable Integer `size_ml` | Accepted |
| [0041](0041-shared-en-id-i18n-dictionary-and-navbar-toggle.md) | Shared EN/ID Localization Dictionary, Client Context (`fgr_lang`), and Pill Toggle Architecture | Accepted |
| [0042](0042-production-supabase-integration-and-hardened-rls.md) | Production Supabase Integration, Dual-Client Caching Split, and Hardened `app_metadata` Admin RLS | Accepted |
| [0043](0043-multi-role-rbac-profiles-and-user-management.md) | Multi-Role RBAC (`superadmin` / `admin` / `customer`), `public.profiles` Sync, and User Management (`/admin/users`) | Accepted |
| [0044](0044-webp-asset-optimization-and-client-upload-compression.md) | WebP Static Asset Optimization and Client-Side Admin Upload Compression | Accepted |
| [0045](0045-unified-login-and-self-service-change-password.md) | Unified Single Login (`/login`) and Self-Service Change Password Across All User Levels | Accepted |
| [0046](0046-forgot-password-email-recovery-flow.md) | Forgot Password Email Recovery Flow (`/login` -> `/auth/callback` -> `/reset-password`) | Accepted |
| [0047](0047-editable-bilingual-hero-admin.md) | Admin-Managed Bilingual Scrollytelling Hero (`/admin/hero` + Zero-Key MyMemory Draft Translation) | Accepted |
| [0048](0048-full-deep-rebrand-to-fgr-parfums.md) | Full Deep Rebrand to FGR Parfums Across Codebase, Internal Identifiers & Documentation | Accepted |
| [0049](0049-responsive-breakpoint-and-fluid-scale-architecture.md) | Hybrid Fluid Scale, CSS-Driven Responsive Breakpoints & Touch Adaptation | Accepted |
| [0050](0050-mobile-masthead-and-floating-bottom-dock.md) | Restored Mobile Brand Masthead & Persistent Floating Bottom Navigation Dock | Accepted |
| [0051](0051-persistent-storefront-shell-pending-feedback-and-router-caching.md) | Persistent Storefront Shell Layout, Native Pending Route Feedback & Layered Next.js Caching | Accepted |
| [0052](0052-product-detail-admin-edit-quick-access.md) | Storefront Product Detail & Catalog Admin Edit Quick-Access Button & Shared Backoffice Auth Singleton | Accepted & Implemented |
| [0053](0053-journal-admin-edit-quick-access.md) | Journal Quick-Edit Admin Button & Shared Polymorphic Quick-Edit Primitive | Accepted (`Checkpoint 1`) |
| [0054](0054-homepage-hero-admin-edit-quick-access.md) | Homepage Scrollytelling Hero Admin Quick-Edit Button & Act Deep-Linking | Accepted (`Checkpoint 1`) |
| [0055](0055-highlight-collection-slots-studio.md) | Curated Highlight Collection Slots Schema & Backoffice Studio (`/admin/highlights`) | Accepted & Implemented |
| [0056](0056-olfactory-guide-admin-curation-and-settings.md) | Homepage Olfactory Guide Curation & Bilingual Settings (`/admin/journal/guide`) | Accepted & Implemented (Nav Amended by ADR-0057) |
| [0057](0057-unified-backoffice-homepage-navigation.md) | Unified Backoffice `HOMEPAGE` Tab Navigation (`/admin/hero`, `/admin/highlights`, `/admin/guide`) | Accepted & Implemented |
| [0058](0058-editorial-teasers-admin-curation-and-settings.md) | Editorial Teasers Curation & Bilingual Settings (`/admin/teasers`) | Accepted & Implemented |
| [0059](0059-store-checkout-settings-and-whatsapp-config.md) | Store Checkout Settings & WhatsApp Configuration (`/admin/settings`) | Accepted & Implemented |
| [0060](0060-customer-signup-account-profile-and-bespoke-archive.md) | Self-Service Customer Sign-Up, Account Profile & Bespoke Archive (`/login`, `/account`, & `/admin` Header) | Accepted (`Checkpoint 1` Approved — Option 1 + Admin Option A) |
| [0061](0061-auth-form-input-hygiene-and-password-ux.md) | Auth Form Input Hygiene, Autofill Isolation & Password Placeholder UX (`/login`, `/reset-password`, & `PasswordInput`) | Accepted & Implemented |
| [0062](0062-shared-skeleton-loaders-for-dynamic-and-cart-routes.md) | Shared Shape-Matched Skeleton Loaders for Dynamic Storefront, Cart & Backoffice Routes (`Priority 1 + Priority 2`) | Accepted & Implemented |
| [0063](0063-hero-video-readiness-reveal-and-asset-optimization.md) | Non-Blocking Hero Poster-to-Video Reveal, Readiness-Gated Dual-Video Loop & Asset Optimization | Accepted & Implemented |
| [0064](0064-single-wooden-box-bespoke-packaging.md) | Single Complimentary Bespoke Wooden Box Packaging (`WOODEN_BOX`) | Accepted & Implemented |
| [0065](0065-shared-wooden-box-packaging-across-catalog-and-cart.md) | Shared Wooden Box Packaging Primitive & Checkout Transparency Across Catalog and Cart | Accepted (`Checkpoint 1` Approved — Option 1) |


