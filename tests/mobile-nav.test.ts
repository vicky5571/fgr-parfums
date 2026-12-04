import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Header restores mobile brand wordmark and renders MobileBottomDock as a sibling outside <header>', () => {
  const header = readRepoFile('src/components/common/Header.tsx');

  assert.match(header, /<span>FGR PARFUMS<\/span>/);
  assert.doesNotMatch(header, /sr-only md:not-sr-only/);
  assert.doesNotMatch(header, /MobileIconNav/);
  assert.equal(
    fs.existsSync(path.join(ROOT, 'src/components/common/MobileIconNav.tsx')),
    false,
    'Experimental MobileIconNav.tsx should be removed',
  );

  const headerCloseIndex = header.lastIndexOf('</header>');
  const dockMountIndex = header.indexOf('<MobileBottomDock');
  assert.ok(headerCloseIndex !== -1, 'Header must close </header>');
  assert.ok(dockMountIndex > headerCloseIndex, 'MobileBottomDock must mount outside </header> to avoid backdrop-filter fixed containment');
  assert.match(header, /<MobileBottomDock\s+links=\{navLinks\}\s+hidden=\{mobileMenuOpen\}\s*\/>/);
  assert.match(header, /aria-expanded=\{mobileMenuOpen\}/);
  assert.match(header, /aria-controls="mobile-nav-drawer"/);
  assert.match(header, /grid-rows-\[1fr\][\s\S]*grid-rows-\[0fr\]/);
  assert.match(header, /motion-reduce:transition-none/);
});

test('MobileBottomDock enforces layer, tap-target, landmark, animation, and <250 LOC invariants', () => {
  const dock = readRepoFile('src/components/common/MobileBottomDock.tsx');
  const lines = dock.split('\n').length;

  assert.ok(lines < 250, `Expected MobileBottomDock.tsx < 250 LOC, got ${lines}`);
  assert.match(dock, /\bz-30\b/);
  assert.match(dock, /\bmd:hidden\b/);
  assert.match(dock, /\bgrid-cols-4\b/);
  assert.match(dock, /min-h-\[48px\]/);
  assert.match(dock, /aria-current=/);
  assert.match(dock, /inert=\{hidden\}/);
  assert.match(dock, /translate-y-6 opacity-0 pointer-events-none invisible/);
  assert.match(dock, /motion-reduce:transition-none/);
  assert.doesNotMatch(dock, /[\u{1F300}-\u{1FAFF}]/u);
});

test('globals.css enforces mobile dock clearance and short-landscape / keyboard suppression', () => {
  const css = readRepoFile('src/app/globals.css');

  assert.match(css, /\.mobile-bottom-dock\s*\{/);
  assert.match(css, /\.mobile-footer-dock-pad\s*\{/);
  assert.match(css, /@media\s*\(max-height:\s*500px\)\s+and\s+\(max-width:\s*767px\)[\s\S]*\.mobile-bottom-dock\s*\{\s*display:\s*none\s*!important;/);
  assert.match(css, /@media\s*\(max-height:\s*500px\)\s+and\s+\(max-width:\s*767px\)[\s\S]*\.hero-stage-shell\s*\{/);
  assert.match(css, /@media\s*\(max-height:\s*580px\)\s+and\s+\(min-width:\s*768px\)[\s\S]*\.hero-stage-shell\s*\{/);
});

test('Storefront footer, scrollytelling, toast, and manifesto respect mobile dock boundaries', () => {
  const footer = readRepoFile('src/components/common/SiteFooter.tsx');
  const scrollytelling = readRepoFile('src/components/product/NoteStoryScrollytelling.tsx');
  const productDetail = readRepoFile('src/components/product/ProductDetailClient.tsx');
  const manifesto = readRepoFile('src/components/home/BrandManifesto.tsx');

  assert.match(footer, /mobile-footer-dock-pad/);
  assert.match(scrollytelling, /pb-24[\s\S]*md:pb-4/);
  assert.match(productDetail, /bottom-24[\s\S]*md:bottom-6/);
  assert.match(manifesto, /hidden[\s\S]*md:grid\s+lg:contents/);
  assert.doesNotMatch(manifesto, /manifesto-card-|Santalum Album|card1Ref|card2Ref/);
  assert.match(manifesto, /\(next - 0\.28\) \/ 0\.16/);
  const globalsCss = readRepoFile('src/app/globals.css');
  assert.match(globalsCss, /@keyframes manifesto-line-3-gold[\s\S]*0%, 28%[\s\S]*44%, 100%/);
});

test('Mobile drawer keeps pending navigation visible until pathname changes and styles immediate tap feedback', () => {
  const header = readRepoFile('src/components/common/Header.tsx');
  const pending = readRepoFile('src/components/common/NavLinkPending.tsx');
  const accountBtn = readRepoFile('src/components/common/AccountNavButton.tsx');
  const adminBtn = readRepoFile('src/components/common/AdminNavButton.tsx');

  assert.match(header, /if\s*\(\s*pathname\s*!==\s*prevPathname\s*\)/);
  assert.match(header, /handleDrawerNavigate\s*=\s*\(targetHref:\s*string\)/);
  assert.match(header, /if\s*\(\s*targetHref\s*===\s*pathname\s*\)\s*setMobileMenuOpen\(false\)/);
  assert.doesNotMatch(header, /onNavigate=\{\(\)\s*=>\s*setMobileMenuOpen\(false\)\}/);

  assert.match(pending, /export const MOBILE_DRAWER_LINK_CLASS/);
  assert.match(pending, /active:scale-\[0\.99\]/);
  assert.match(pending, /active:bg-\[var\(--surface-hover\)\]/);
  assert.match(pending, /variant\s*===\s*'drawer'/);
  assert.match(pending, /animate-spin\s+motion-reduce:animate-\[spin_6s_linear_infinite\]/);

  for (const [name, src] of [
    ['AccountNavButton.tsx', accountBtn],
    ['AdminNavButton.tsx', adminBtn],
  ]) {
    assert.ok(src.split('\n').length <= 250, `${name} must stay <= 250 LOC`);
    assert.match(src, /<NavLinkPending\s+variant="drawer"\s*\/>/, `${name} mobile drawer needs pending indicator`);
    assert.match(src, /<NavLinkPending\s+variant="ring"\s*\/>/, `${name} desktop pill needs pending indicator`);
    assert.match(src, /MOBILE_DRAWER_LINK_CLASS/, `${name} must reuse shared mobile drawer link classes`);
  }

  assert.match(accountBtn, /const prefetch = isCustomer \? undefined : true;/);
  assert.match(accountBtn, /onNavigate\?\.\(href\)/);
  assert.match(adminBtn, /onNavigate\?\.\('\/admin'\)/);
});
