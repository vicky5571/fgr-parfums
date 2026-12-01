# Handover: Journal Quick-Edit Admin Button & Shared Polymorphic Primitive

- **Status:** Execution-Ready (`Planning-Only Session Complete`)
- **Date:** 2026-12-01
- **ADR:** `docs/adr/0053-journal-admin-edit-quick-access.md`
- **Spec:** `docs/superpowers/specs/2026-12-01-journal-admin-edit-quick-access-design.md`
- **Plan:** `docs/superpowers/plans/2026-12-01-journal-admin-edit-quick-access.md`
- **Refs:** ADR-0014, ADR-0016, ADR-0019, ADR-0041, ADR-0051, ADR-0052, ADR-0053

---

<!-- Sections added incrementally per Planning-Only file-first protocol -->

## 1. File Paths, Purpose & Do-Not-Touch List

### Target Files & Responsibilities
1. `src/components/common/AdminQuickEditButton.tsx` *(Create)* — Shared polymorphic Pencil edit button (`detail` | `section` | `card`, `target="_blank" rel="noopener noreferrer"`, singleton `useIsBackofficeUser()`).
2. `src/components/product/AdminProductEditButton.tsx` *(Modify)* — Thin domain adapter delegating product URL/copy to `AdminQuickEditButton`.
3. `src/lib/i18n/journal-cart.ts` *(Modify)* — Add `editArticleAria` to `JournalCartMessages['journal']` (`en` and `id`).
4. `src/components/journal/JournalArticleClient.tsx` *(Modify)* — Render `variant="section"` beside `<h1>` inside `<header>`.
5. `src/components/journal/JournalFeedClient.tsx` *(Modify)* — Restructure Featured Essay (`<h2>`) and Archive List (`<h3>`) cards to `<article>` + stretched overlay `<Link>` + `variant="card"`.
6. `tests/product-edit-button.test.ts` *(Modify)* — Verify shared primitive/adapter contracts, bilingual `editArticleAria`, SSR `data-admin="false"`, and zero nested `<a>` in `JournalFeedClient` + `JournalArticleClient`.

### Explicit Do-Not-Touch List & Reasons
- **`src/app/(storefront)/journal/page.tsx` & `src/app/(storefront)/journal/[slug]/page.tsx`:** Must remain `○` Static (never import `next/headers` cookies or force dynamic rendering; violates `ADR-0019` / `ADR-0051`).
- **`src/components/home/EditorialTeasers.tsx`:** Explicitly out of scope; homepage landing teaser links to `/journal` and keeps clean B2C presentation.
- **`src/lib/use-backoffice-auth.ts`:** Already upgraded to `useSyncExternalStore` singleton (`76` LOC, `next/navigation`-free); no edits needed.
- **`src/app/admin/journal/[id]/edit/page.tsx`, `src/actions/journal.ts`, `src/middleware.ts`, `supabase/`:** Existing RBAC, RLS, and `updateTag('journal')` revalidation work out of the box when linking by `article.id`.

## 2. Numbered Execution Order
1. Create `src/components/common/AdminQuickEditButton.tsx`
2. Refactor `src/components/product/AdminProductEditButton.tsx`
3. Update `src/lib/i18n/journal-cart.ts`
4. Update `src/components/journal/JournalArticleClient.tsx`
5. Update `src/components/journal/JournalFeedClient.tsx`
6. Update `tests/product-edit-button.test.ts` and update `docs/SESSION_STATE.md` & `CHANGELOG.md`
7. Run mandatory verification gates (`npm run drift:check`, `npm test`, `npm run build:check`)

---

## 3. Exact Change Instructions (Steps 1–3)

### Step 1 — Create `src/components/common/AdminQuickEditButton.tsx`
Create shared component using uniform lookup table for `variant`:
```tsx
'use client';

import React from 'react';
import { useIsBackofficeUser } from '../../lib/use-backoffice-auth.ts';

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
      <svg
        className={`${icon} stroke-current`}
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
      </svg>
    </a>
  );
}
```

### Step 2 — Refactor `src/components/product/AdminProductEditButton.tsx`
**Current (`lines 1-56`):**
```tsx
'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { useIsBackofficeUser } from '../../lib/use-backoffice-auth.ts';

interface AdminProductEditButtonProps {
  productId: string;
  productName: string;
  variant?: 'detail' | 'card';
}

/** Backoffice shortcut opening the product editor in a new tab without altering static storefront prerendering. */
export function AdminProductEditButton({
  productId,
  productName,
  variant = 'detail',
}: AdminProductEditButtonProps) {
  const isBackofficeUser = useIsBackofficeUser();
  const { t } = useLanguage();

  if (!isBackofficeUser) {
    return null;
  }

  const label = t.catalog.card.editProductAria(productName);
  const sizeClasses =
    variant === 'card'
      ? 'relative z-20 mt-0.5 h-8 w-8'
      : 'mt-1.5 sm:mt-3 lg:mt-4 h-9 w-9 sm:h-10 sm:w-10';
  const iconSizeClasses = variant === 'card' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <a
      href={`/admin/products/${productId}/edit`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className={`touch-target ${sizeClasses} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] transition-colors hover:border-[var(--gold-border)] hover:bg-[var(--gold-soft)] hover:text-[var(--gold-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]`}
    >
      <svg
        className={`${iconSizeClasses} stroke-current`}
        viewBox="0 0 24 24"
        fill="none"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
      </svg>
    </a>
  );
}
```
**Replace with thin adapter:**
```tsx
'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';

interface AdminProductEditButtonProps {
  productId: string;
  productName: string;
  variant?: 'detail' | 'card';
}

/** Product-scoped quick-edit adapter delegating to shared AdminQuickEditButton. */
export function AdminProductEditButton({
  productId,
  productName,
  variant = 'detail',
}: AdminProductEditButtonProps) {
  const { t } = useLanguage();

  return (
    <AdminQuickEditButton
      href={`/admin/products/${productId}/edit`}
      ariaLabel={t.catalog.card.editProductAria(productName)}
      variant={variant}
    />
  );
}
```

### Step 3 — Update `src/lib/i18n/journal-cart.ts`
**Current interface (`lines 33-38`):**
```ts
    publishedAt: (date: string) => string;
    relatedPerfumes: string;
    exploreCta: string;
    backToAll: string;
    categories: Record<JournalCategory, string>;
```
Add `editArticleAria: (title: string) => string;` before `categories`.

**Current `en.journal` (`lines 78-82`):**
```ts
      relatedPerfumes: 'Fragrances Featured in This Essay',
      exploreCta: 'Explore',
      backToAll: 'Back to All Essays',
      categories: {
```
**Add before `categories`:**
```ts
      editArticleAria: (title: string) => `Edit ${title} in backoffice`,
```

**Current `id.journal` (`lines 126-130`):**
```ts
      relatedPerfumes: 'Wewangian Terkait Esai Ini',
      exploreCta: 'Eksplorasi',
      backToAll: 'Kembali ke Seluruh Jurnal',
      categories: {
```
**Add before `categories`:**
```ts
      editArticleAria: (title: string) => `Edit ${title} di backoffice`,
```

---

## 4. Exact Change Instructions (Steps 4–7) & Acceptance Checklist

### Step 4 — Update `src/components/journal/JournalArticleClient.tsx`
Add import: `import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';`
**Current (`lines 40-44`):**
```tsx
        <header className="mb-12 border-b border-[var(--line)] pb-8">
          <h1 className="font-serif type-section-display font-normal leading-[1.1] tracking-tight text-[var(--ink)]">
            {article.title}
          </h1>
```
**Replace with:**
```tsx
        <header className="mb-12 border-b border-[var(--line)] pb-8">
          <div className="flex items-start justify-between gap-4">
            <h1 className="min-w-0 font-serif type-section-display font-normal leading-[1.1] tracking-tight text-[var(--ink)]">
              {article.title}
            </h1>
            <AdminQuickEditButton
              href={`/admin/journal/${article.id}/edit`}
              ariaLabel={j.editArticleAria(article.title)}
              variant="section"
            />
          </div>
```

### Step 5 — Update `src/components/journal/JournalFeedClient.tsx`
Add import: `import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';`

**5A. Featured Essay (`lines 47-85`) — Current:**
```tsx
            <Link
              href={`/journal/${featuredArticle.slug}`}
              className="group grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center"
            >
              <div className="relative aspect-16/10 overflow-hidden lg:col-span-7">
                <Image
                  src={featuredArticle.coverImage}
                  alt={featuredArticle.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="lg:col-span-5">
                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">
                    {getCategoryLabel(featuredArticle.category)}
                  </span>
                  <span>·</span>
                  <span>{formatArticleDate(featuredArticle.publishedAt, lang)}</span>
                </div>
                <h2 className="mt-4 font-serif text-3xl font-normal leading-tight sm:text-4xl">
                  {featuredArticle.title}
                </h2>
                {featuredArticle.subtitle && (
                  <p className="mt-3 font-serif text-base italic text-[var(--muted)]">
                    {featuredArticle.subtitle}
                  </p>
                )}
                <p className="mt-5 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-4">
                  {featuredArticle.excerpt}
                </p>
                <span className="mt-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
```
**Replace with:**
```tsx
            <article className="group relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
              <div className="relative z-[1] aspect-16/10 overflow-hidden lg:col-span-7">
                <Image
                  src={featuredArticle.coverImage}
                  alt={featuredArticle.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="lg:col-span-5">
                <div className="relative z-[1] flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">
                    {getCategoryLabel(featuredArticle.category)}
                  </span>
                  <span>·</span>
                  <span>{formatArticleDate(featuredArticle.publishedAt, lang)}</span>
                </div>
                <div className="mt-4 flex items-start justify-between gap-3">
                  <h2 className="min-w-0 font-serif text-3xl font-normal leading-tight sm:text-4xl">
                    <Link
                      href={`/journal/${featuredArticle.slug}`}
                      className="after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {featuredArticle.title}
                    </Link>
                  </h2>
                  <AdminQuickEditButton
                    href={`/admin/journal/${featuredArticle.id}/edit`}
                    ariaLabel={j.editArticleAria(featuredArticle.title)}
                    variant="card"
                  />
                </div>
                {featuredArticle.subtitle && (
                  <p className="relative z-[1] mt-3 font-serif text-base italic text-[var(--muted)]">
                    {featuredArticle.subtitle}
                  </p>
                )}
                <p className="relative z-[1] mt-5 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-4">
                  {featuredArticle.excerpt}
                </p>
                <span className="relative z-[1] mt-7 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </article>
```

**5B. Archive List Items (`lines 103-136`) — Current:**
```tsx
          {secondaryArticles.map((article) => (
            <Link
              key={article.id}
              href={`/journal/${article.slug}`}
              className="group grid grid-cols-1 gap-5 border-b border-[var(--line)] py-8 sm:grid-cols-12 sm:items-center"
            >
              <div className="relative aspect-16/10 overflow-hidden sm:col-span-4">
                <Image
                  src={article.coverImage}
                  alt={article.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 30vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="sm:col-span-8">
                <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">{getCategoryLabel(article.category)}</span>
                  <span>·</span>
                  <span>{formatArticleDate(article.publishedAt, lang)}</span>
                  <span>·</span>
                  <span>{formatArticleReadingTime(article.readingTime, lang)}</span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-normal leading-snug group-hover:text-[var(--accent)] sm:text-3xl">
                  {article.title}
                </h3>
                <p className="mt-3 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-2">
                  {article.excerpt}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          ))}
```
**Replace with:**
```tsx
          {secondaryArticles.map((article) => (
            <article
              key={article.id}
              className="group relative grid grid-cols-1 gap-5 border-b border-[var(--line)] py-8 sm:grid-cols-12 sm:items-center"
            >
              <div className="relative z-[1] aspect-16/10 overflow-hidden sm:col-span-4">
                <Image
                  src={article.coverImage}
                  alt={article.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 30vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <div className="sm:col-span-8">
                <div className="relative z-[1] flex items-center gap-3 font-mono text-[10px] uppercase tracking-wider text-[var(--muted)]">
                  <span className="text-[var(--accent)]">{getCategoryLabel(article.category)}</span>
                  <span>·</span>
                  <span>{formatArticleDate(article.publishedAt, lang)}</span>
                  <span>·</span>
                  <span>{formatArticleReadingTime(article.readingTime, lang)}</span>
                </div>
                <div className="mt-3 flex items-start justify-between gap-3">
                  <h3 className="min-w-0 font-serif text-2xl font-normal leading-snug group-hover:text-[var(--accent)] sm:text-3xl">
                    <Link
                      href={`/journal/${article.slug}`}
                      className="after:content-[''] after:absolute after:inset-0 after:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {article.title}
                    </Link>
                  </h3>
                  <AdminQuickEditButton
                    href={`/admin/journal/${article.id}/edit`}
                    ariaLabel={j.editArticleAria(article.title)}
                    variant="card"
                  />
                </div>
                <p className="relative z-[1] mt-3 font-sans text-xs sm:text-sm font-light leading-relaxed text-[var(--muted)] line-clamp-2">
                  {article.excerpt}
                </p>
                <span className="relative z-[1] mt-5 inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)] group-hover:underline">
                  {j.readEssay} <span aria-hidden="true">↗</span>
                </span>
              </div>
            </article>
          ))}
```

### Step 6 — Update Tests (`tests/product-edit-button.test.ts`)
**Current (`lines 16-59`):**
```ts
test('useIsBackofficeUser is shared cleanly by AdminNavButton and AdminProductEditButton', () => {
  const hook = readRepoFile('src/lib/use-backoffice-auth.ts');
  const navBtn = readRepoFile('src/components/common/AdminNavButton.tsx');
  const editBtn = readRepoFile('src/components/product/AdminProductEditButton.tsx');
  const detailHeader = readRepoFile('src/components/product/ProductDetailHeader.tsx');
  const productPage = readRepoFile('src/app/(storefront)/products/[slug]/page.tsx');

  assert.match(hook, /export function useIsBackofficeUser\(\): boolean/);
  assert.match(hook, /onAuthStateChange[\s\S]*fgr-auth-changed/);
  assert.match(navBtn, /useIsBackofficeUser\(/);
  assert.doesNotMatch(navBtn, /fgr-auth-changed/);
  assert.match(editBtn, /useIsBackofficeUser\(/);
  assert.match(editBtn, /href=\{`\/admin\/products\/\$\{productId\}\/edit`\}/);
  assert.match(editBtn, /target="_blank"[\s\S]*rel="noopener noreferrer"/);
  assert.match(editBtn, /touch-target/);
  assert.doesNotMatch(editBtn, /[\u{1F300}-\u{1FAFF}]/u);
  assert.match(detailHeader, /flex items-start justify-between gap-4[\s\S]*min-w-0[\s\S]*<AdminProductEditButton/);
  assert.doesNotMatch(productPage, /next\/headers/);

  assert.equal(getDictionary('en').catalog.card.editProductAria('Sello Cendana'), 'Edit Sello Cendana in backoffice');
  assert.equal(getDictionary('id').catalog.card.editProductAria('Sello Cendana'), 'Edit Sello Cendana di backoffice');
});
```
And lines `44-59`:
```ts
test('ProductCard mounts compact AdminProductEditButton beside title via shared singleton auth store without nested <a>', () => {
  const ssrHtml = renderToString(React.createElement(AuthProbe));
  assert.match(ssrHtml, /data-admin="false"/);

  const hook = readRepoFile('src/lib/use-backoffice-auth.ts');
  const editBtn = readRepoFile('src/components/product/AdminProductEditButton.tsx');
  const card = readRepoFile('src/components/catalog/ProductCard.tsx');

  assert.match(hook, /useSyncExternalStore/);
  assert.match(editBtn, /variant\s*=\s*'detail'/);
  assert.match(editBtn, /relative z-20/);
  assert.match(card, /return\s*\(\s*<article\b[\s\S]*<\/article>/);
  assert.match(card, /after:absolute after:inset-0 after:z-10/);
  assert.match(card, /<\/Link>\s*<\/h3>\s*<AdminProductEditButton[\s\S]*variant="card"/);
  assert.doesNotMatch(card, /return\s*\(\s*<Link\b/);
});
```

**Replace assertions & append Journal tests:**
1. Move `useIsBackofficeUser()`, `target="_blank"[\s\S]*rel="noopener noreferrer"`, `touch-target`, `variant = 'detail'`, `section:`, `card:` (`relative z-20`), and zero-emoji checks onto `const quickBtn = readRepoFile('src/components/common/AdminQuickEditButton.tsx');`.
2. Assert `editBtn` (`AdminProductEditButton.tsx`) imports & renders `<AdminQuickEditButton` with `href={`/admin/products/${productId}/edit`}`.
3. Add Journal test:
```ts
test('JournalArticleClient and JournalFeedClient mount shared AdminQuickEditButton without nested <a>', () => {
  const articleClient = readRepoFile('src/components/journal/JournalArticleClient.tsx');
  const feedClient = readRepoFile('src/components/journal/JournalFeedClient.tsx');
  const journalPage = readRepoFile('src/app/(storefront)/journal/page.tsx');
  const journalSlugPage = readRepoFile('src/app/(storefront)/journal/[slug]/page.tsx');

  assert.equal(
    getDictionary('en').journalCart.journal.editArticleAria('Ritual Pemakaian'),
    'Edit Ritual Pemakaian in backoffice'
  );
  assert.equal(
    getDictionary('id').journalCart.journal.editArticleAria('Ritual Pemakaian'),
    'Edit Ritual Pemakaian di backoffice'
  );

  assert.match(articleClient, /flex items-start justify-between gap-4[\s\S]*min-w-0[\s\S]*<AdminQuickEditButton[\s\S]*variant="section"/);
  assert.match(articleClient, /href=\{`\/admin\/journal\/\$\{article\.id\}\/edit`\}/);

  assert.match(feedClient, /<article\b[\s\S]*<\/Link>\s*<\/h2>\s*<AdminQuickEditButton[\s\S]*variant="card"/);
  assert.match(feedClient, /<article\b[\s\S]*<\/Link>\s*<\/h3>\s*<AdminQuickEditButton[\s\S]*variant="card"/);
  assert.doesNotMatch(
    feedClient,
    /className="[^"]*\brelative\b[^"]*\b(lg:col-span-5|sm:col-span-8)\b|className="[^"]*\b(lg:col-span-5|sm:col-span-8)\b[^"]*\brelative\b/
  );
  assert.doesNotMatch(feedClient, /<Link\b[\s\S]{0,160}\bgrid\b/);
  assert.doesNotMatch(journalPage, /next\/headers/);
  assert.doesNotMatch(journalSlugPage, /next\/headers/);
});
```

### Step 7 — Mandatory Verification Gates
Run sequentially after final edit:
1. `npm run drift:check` (`< 250` LOC & zero emojis)
2. `npm test` (`0` failures)
3. `npm run build:check` (`tsc --noEmit && next build`, `0` errors; confirm `/journal` and `/journal/[slug]` stay `○`)

---

## 5. Acceptance Criteria Checklist
- [ ] `AdminQuickEditButton.tsx` shared cleanly across Product Detail, Catalog, Journal Detail, and Journal Feed with zero duplicated SVG/CSS/auth listeners.
- [ ] `AdminProductEditButton.tsx` delegates cleanly without changing `/products/[slug]` or `/catalog` visuals.
- [ ] Signed-in backoffice user sees Pencil icon aligned right beside title on `/journal/[slug]` (`variant="section"`) and every card on `/journal` (`variant="card"`), opening `/admin/journal/[id]/edit` in a new tab.
- [ ] Anonymous / customer visitors see `null` (SSR & client) with zero layout shift; `EditorialTeasers.tsx` on `/` remains untouched.
- [ ] Zero nested `<a>` in `/journal` cards; clicking card image or excerpt still opens `/journal/[slug]`; clicking Pencil never triggers card navigation.
- [ ] `npm run drift:check`, `npm test`, and `npm run build:check` all pass cleanly after the final edit.
