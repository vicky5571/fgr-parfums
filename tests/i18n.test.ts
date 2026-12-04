import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, SUPPORTED_LANGUAGES } from '../src/types/index.ts';
import { getDictionary, normalizeLanguage } from '../src/lib/i18n/index.ts';
import { formatPyramidUsageSummary } from '../src/lib/note-defaults.ts';

function assertDictionaryParity(enNode: unknown, idNode: unknown, path = 'root') {
  assert.equal(typeof enNode, typeof idNode, `Type mismatch at ${path}`);

  if (typeof enNode === 'string' && typeof idNode === 'string') {
    assert.ok(enNode.trim().length > 0, `Empty EN string at ${path}`);
    assert.ok(idNode.trim().length > 0, `Empty ID string at ${path}`);
    return;
  }

  if (typeof enNode === 'function' || Array.isArray(enNode)) {
    return;
  }

  if (enNode && typeof enNode === 'object' && idNode && typeof idNode === 'object') {
    const enKeys = Object.keys(enNode as Record<string, unknown>).sort();
    const idKeys = Object.keys(idNode as Record<string, unknown>).sort();
    assert.deepEqual(enKeys, idKeys, `Key mismatch at ${path}`);

    for (const key of enKeys) {
      assertDictionaryParity(
        (enNode as Record<string, unknown>)[key],
        (idNode as Record<string, unknown>)[key],
        `${path}.${key}`
      );
    }
  }
}

test('i18n core: enforces en default and normalizes invalid values safely', () => {
  assert.deepEqual(SUPPORTED_LANGUAGES, ['en', 'id']);
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.equal(LANGUAGE_STORAGE_KEY, 'fgr_lang');

  assert.equal(normalizeLanguage(undefined), 'en');
  assert.equal(normalizeLanguage(null), 'en');
  assert.equal(normalizeLanguage('fr'), 'en');
  assert.equal(normalizeLanguage('id'), 'id');
  assert.equal(normalizeLanguage('en'), 'en');
});

test('i18n dictionary: enforces deep structural parity across all storefront and admin slices', () => {
  const enDict = getDictionary('en');
  const idDict = getDictionary('id');

  assertDictionaryParity(enDict, idDict);

  assert.equal(enDict.common.nav.catalog, 'Catalog');
  assert.equal(idDict.common.nav.catalog, 'Katalog');
  assert.equal(enDict.common.availabilityShort.IN_STOCK, 'In Stock');
  assert.equal(idDict.common.availabilityShort.IN_STOCK, 'Ready');
  assert.equal(enDict.journalCart.cart.bottleCountValue(1), '1 bottle');
  assert.equal(enDict.journalCart.cart.bottleCountValue(3), '3 bottles');
  assert.equal(idDict.journalCart.cart.bottleCountValue(3), '3 botol');
  assert.equal(enDict.admin.header.signOut, 'Sign Out');
  assert.equal(idDict.admin.header.signOut, 'Keluar');
  assert.equal(enDict.admin.ops.vessels.modal.saveBtn, 'Save Changes');
  assert.equal(idDict.admin.ops.vessels.modal.saveBtn, 'Simpan Perubahan');
  assert.equal(enDict.admin.header.tabs.users, 'Users');
  assert.equal(idDict.admin.header.tabs.users, 'Pengguna');
  assert.equal(enDict.admin.users.secretModal.doneBtn, 'Done / I Have Saved This');
  assert.equal(idDict.admin.users.secretModal.doneBtn, 'Selesai / Sudah Saya Simpan');
  assert.equal(enDict.auth.nav.signIn, 'Sign In');
  assert.equal(idDict.auth.nav.signIn, 'Masuk');
  assert.equal(enDict.auth.changePassword.triggerBtn, 'Change Password');
  assert.equal(idDict.auth.changePassword.triggerBtn, 'Ubah Password');
  assert.equal(enDict.auth.account.roles.customer, 'Customer');
  assert.equal(idDict.auth.account.roles.customer, 'Pelanggan');
  assert.equal(enDict.auth.forgotPassword.linkBtn, 'Forgot password?');
  assert.equal(idDict.auth.forgotPassword.linkBtn, 'Lupa password?');
  assert.equal(enDict.auth.resetPassword.submitBtn, 'Update Password');
  assert.equal(idDict.auth.resetPassword.submitBtn, 'Simpan Password Baru');
  assert.equal(enDict.admin.header.tabs.homepage, 'Homepage');
  assert.equal(idDict.admin.header.tabs.homepage, 'Beranda');
  assert.equal(enDict.admin.header.homepageSubNav.hero, 'Hero Narrative');
  assert.equal(idDict.admin.header.homepageSubNav.hero, 'Narasi Hero');
  assert.equal(enDict.admin.header.homepageSubNav.highlights, 'Highlights');
  assert.equal(idDict.admin.header.homepageSubNav.highlights, 'Sorotan Koleksi');
  assert.equal(enDict.admin.header.homepageSubNav.guide, 'Olfactory Guide');
  assert.equal(idDict.admin.header.homepageSubNav.guide, 'Panduan Olfaktori');
  assert.equal(enDict.admin.header.homepageSubNav.teasers, 'Editorial Teasers');
  assert.equal(idDict.admin.header.homepageSubNav.teasers, 'Sorotan Editorial');
  assert.equal(enDict.admin.ops.hero.autoTranslateIdToEn, 'Auto-Translate ID -> EN');
  assert.equal(idDict.admin.ops.hero.autoTranslateIdToEn, 'Terjemah Otomatis ID -> EN');
  assert.equal(enDict.admin.ops.highlights.autoTranslateIdToEn, 'Auto-Translate ID -> EN');
  assert.equal(idDict.admin.ops.highlights.autoTranslateIdToEn, 'Terjemah Otomatis ID -> EN');
  assert.equal(enDict.admin.header.tabs.journal, 'Journal');
  assert.equal(idDict.admin.header.tabs.journal, 'Jurnal');
  assert.equal(enDict.admin.pages.journal.title, 'Olfactory Journal');
  assert.equal(idDict.admin.pages.journal.title, 'Jurnal Olfaktori');
  assert.equal(enDict.journalCart.journal.readEssay, 'Read article');
  assert.equal(idDict.journalCart.journal.readEssay, 'Baca artikel');
  assert.equal(enDict.journalCart.journal.essayCount(2), '2 articles');
  assert.equal(idDict.journalCart.journal.essayCount(2), '2 artikel');
  assert.equal(enDict.admin.ops.journal.bodyLabel, 'Article Body Copy');
  assert.equal(idDict.admin.ops.journal.bodyLabel, 'Naskah Narasi Artikel');
  assert.equal(enDict.admin.ops.highlights.picker.journalLabel, 'Linked Journal Article (Optional)');
  assert.equal(idDict.admin.ops.highlights.picker.journalLabel, 'Artikel Jurnal Terkait (Opsional)');
  assert.equal(enDict.admin.pages.journalGuide.title, 'Homepage Olfactory Guide');
  assert.equal(idDict.admin.pages.journalGuide.title, 'Panduan Olfaktori Beranda');
  assert.equal(enDict.admin.ops.guide.saveBtn, 'Save Guide & Publish');
  assert.equal(idDict.admin.ops.guide.saveBtn, 'Simpan & Publikasikan');
  assert.equal(enDict.home.guide.editSectionAria, 'Edit Olfactory Guide section & curated articles');
  assert.equal(idDict.home.guide.editSectionAria, 'Edit bagian Panduan Olfaktori & artikel pilihan');
  assert.equal(enDict.admin.pages.editorialTeasers.title, 'Homepage Editorial Teasers');
  assert.equal(idDict.admin.pages.editorialTeasers.title, 'Sorotan Editorial Beranda');
  assert.equal(enDict.admin.ops.teasers.saveBtn, 'Save & Publish');
  assert.equal(idDict.admin.ops.teasers.saveBtn, 'Simpan & Publikasikan');
  assert.equal(enDict.home.teasers.editSectionAria, 'Edit Editorial Teasers section (Journal & Bespoke)');
  assert.equal(idDict.home.teasers.editSectionAria, 'Edit bagian Sorotan Editorial (Jurnal & Bespoke)');
  assert.equal(enDict.admin.header.tabs.settings, 'Settings');
  assert.equal(idDict.admin.header.tabs.settings, 'Pengaturan');
  assert.equal(enDict.admin.pages.settings.title, 'Store & WhatsApp Settings');
  assert.equal(idDict.admin.pages.settings.title, 'Pengaturan Toko & WhatsApp');
  assert.equal(enDict.admin.ops.settings.saveBtn, 'Save Settings');
  assert.equal(idDict.admin.ops.settings.saveBtn, 'Simpan Pengaturan');
  assert.equal(enDict.product.orderButton.preOrder('5-7 Hari'), 'Pre-Order via WhatsApp (5-7 Hari)');
  assert.equal(idDict.bespoke.review.coldAgingTitle('5-7 Hari Kerja'), 'Waktu Maserasi Dingin: 5-7 Hari Kerja');
  assert.equal(enDict.auth.login.signUpTab, 'Create Account');
  assert.equal(idDict.auth.login.signUpTab, 'Buat Akun');
  assert.equal(enDict.auth.signUp.confirmSentNotice('a@b.com').includes('a@b.com'), true);
  assert.equal(idDict.auth.signUp.confirmSentNotice('a@b.com').includes('a@b.com'), true);
  assert.equal(enDict.auth.portal.formulasSection.countLabel(3, 20), '3 / 20 saved');
  assert.equal(idDict.auth.portal.formulasSection.countLabel(3, 20), '3 / 20 tersimpan');
  assert.equal(enDict.auth.portal.bespokeSave.guestBtn, 'Save Formula to Account');
  assert.equal(idDict.auth.portal.bespokeSave.guestBtn, 'Simpan Formula ke Akun');
  assert.equal(enDict.auth.portal.adminMenu.buttonLabel, 'Account');
  assert.equal(idDict.auth.portal.adminMenu.buttonLabel, 'Akun');
  assert.equal(enDict.home.manifesto.metaLeftValue, 'FGR PARFUMS');
  assert.equal(idDict.home.manifesto.metaLeftValue, 'FGR PARFUMS');
  assert.equal(enDict.home.manifesto.eyebrow, 'FGR Parfums');
  assert.equal(idDict.home.manifesto.eyebrow, 'FGR Parfums');
  assert.equal(enDict.home.manifesto.quoteLine1, '\u201cAn extraordinary fragrance does not always arrive to seek the spotlight.');
  assert.equal(idDict.home.manifesto.quoteLine1, '\u201cWewangian yang istimewa tak selalu hadir untuk menjadi pusat perhatian.');
  assert.equal(enDict.home.manifesto.quoteLine2, 'It blends into stillness, warming with the skin,');
  assert.equal(idDict.home.manifesto.quoteLine2, 'Ia menyatu dalam keheningan, menghangat bersama kulit,');
  assert.equal(enDict.home.manifesto.quoteLine3, 'and leaves an impression not easily forgotten.\u201d');
  assert.equal(idDict.home.manifesto.quoteLine3, 'dan meninggalkan jejak yang tak mudah dilupakan.\u201d');
  assert.equal(enDict.common.packaging.title, 'Wooden Box Packaging');
  assert.equal(idDict.common.packaging.title, 'Wooden Box Packaging');
  assert.equal(enDict.common.packaging.includedBadge, 'Included');
  assert.equal(idDict.common.packaging.includedBadge, 'Termasuk');
});

test('i18n formatters: note usage summary formats in both en and id', () => {
  const sample = { noteCategory: 'TOP' as const, topCount: 2, middleCount: 1, baseCount: 0 };
  assert.equal(formatPyramidUsageSummary(sample, 'en'), '(T:2 · +1 other)');
  assert.equal(formatPyramidUsageSummary(sample, 'id'), '(T:2 · +1 lain)');
});
