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
  assert.match(header, /\{!mobileMenuOpen\s*&&\s*<MobileBottomDock\s+links=\{navLinks\}\s*\/>\}/);
});

test('MobileBottomDock enforces layer, tap-target, landmark, and <250 LOC invariants', () => {
  const dock = readRepoFile('src/components/common/MobileBottomDock.tsx');
  const lines = dock.split('\n').length;

  assert.ok(lines < 250, `Expected MobileBottomDock.tsx < 250 LOC, got ${lines}`);
  assert.match(dock, /\bz-30\b/);
  assert.match(dock, /\bmd:hidden\b/);
  assert.match(dock, /\bgrid-cols-4\b/);
  assert.match(dock, /min-h-\[48px\]/);
  assert.match(dock, /aria-current=/);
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
});
