'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { LanguageSwitcher } from './LanguageSwitcher.tsx';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';
import { AccountNavButton } from './AccountNavButton.tsx';
import { AdminNavButton } from './AdminNavButton.tsx';
import { MobileBottomDock } from './MobileBottomDock.tsx';
import { MOBILE_DRAWER_LINK_CLASS, NavLinkPending } from './NavLinkPending.tsx';
import { useCart } from '../../lib/cart-store.ts';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface HeaderProps {
  showBackLink?: boolean;
  isFixed?: boolean;
}

export function Header({ showBackLink, isFixed }: HeaderProps) {
  const pathname = usePathname();
  const resolvedIsFixed = isFixed ?? pathname === '/';
  const resolvedShowBackLink =
    showBackLink ?? (pathname.startsWith('/products/') || pathname === '/cart' || pathname === '/account');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    if (mobileMenuOpen) setMobileMenuOpen(false);
  }
  const handleDrawerNavigate = (targetHref: string) => {
    if (targetHref === pathname) setMobileMenuOpen(false);
  };
  const { totalCount, isHydrated } = useCart();
  const { t } = useLanguage();

  const navLinks = [
    { label: t.common.nav.home, href: '/', active: pathname === '/' },
    { label: t.common.nav.catalog, href: '/catalog', active: pathname.startsWith('/catalog') },
    { label: t.common.nav.journal, href: '/journal', active: pathname.startsWith('/journal') },
    { label: t.common.nav.bespoke, href: '/bespoke', active: pathname.startsWith('/bespoke') },
  ];

  return (
    <>
    <header
      className={`${
        resolvedIsFixed ? 'fixed left-0 right-0' : 'sticky'
      } top-0 z-30 safe-top border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)] transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]`}
    >
      <div className="page-container flex items-center justify-between gap-1 min-[360px]:gap-2 py-3 sm:py-4">
        <div className="flex shrink-0 items-center gap-4 lg:gap-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 sm:gap-3 whitespace-nowrap font-serif text-[13px] min-[360px]:text-sm sm:text-xl font-normal tracking-[0.14em] min-[360px]:tracking-[0.16em] sm:tracking-[0.2em] text-[var(--ink)] transition hover:opacity-80"
          >
            <span
              className="relative h-7 w-7 min-[360px]:h-8 min-[360px]:w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-md border border-[var(--line)] transition-colors"
              aria-hidden="true"
            >
              <Image
                src="/images/brand/fgr-logo.webp"
                alt=""
                fill
                sizes="36px"
                priority
                className="object-cover object-[50%_52%] scale-[1.5]"
              />
            </span>
            <span>FGR PARFUMS</span>
          </Link>
          <span className="hidden xl:inline-block font-mono text-[9px] uppercase tracking-[0.2em] border-l border-[var(--line)] pl-6 text-[var(--muted)]">
            {t.common.nav.brandTagline}
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center md:gap-5 lg:gap-8 text-xs font-mono uppercase tracking-wider">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`group relative py-1 transition-colors ${
                link.active
                  ? 'text-[var(--gold)] font-medium'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {link.label}
              <span
                className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[var(--gold)] origin-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  link.active
                    ? 'scale-x-100 opacity-100'
                    : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-50'
                }`}
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-3">
          {resolvedShowBackLink && (
            <Link
              href="/catalog"
              className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors font-medium text-xs hidden lg:inline-block"
            >
              &larr; {t.common.nav.backToCatalogShort}
            </Link>
          )}

          <div className="flex items-center gap-1 min-[360px]:gap-1.5 sm:gap-2.5">
            <div className="hidden md:flex items-center gap-2 sm:gap-2.5">
              <LanguageSwitcher />
              <span aria-hidden="true" className="h-4 w-px bg-[var(--line)] select-none" />
            </div>
            <ThemeSwitcher />
          </div>

          <AccountNavButton />
          <AdminNavButton />

          {/* Cart — primary commerce action */}
          <Link
            href="/cart"
            prefetch={true}
            className="touch-target relative flex h-8 w-8 min-[400px]:h-9 min-[400px]:w-9 sm:h-11 sm:w-11 flex-shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            aria-label={t.common.cartAria(isHydrated ? totalCount : 0)}
          >
            <NavLinkPending variant="ring" />
            <svg
              className="h-[16px] w-[16px] min-[400px]:h-[17px] min-[400px]:w-[17px] sm:h-[18px] sm:w-[18px] stroke-current"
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

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="touch-target md:hidden flex h-8 w-8 min-[400px]:h-9 min-[400px]:w-9 items-center justify-center rounded-lg border border-[var(--line)] text-[var(--muted)] transition-colors hover:text-[var(--ink)] cursor-pointer"
            aria-label={t.common.nav.openMenuAria}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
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

      {/* Mobile Drawer Menu */}
      <div
        id="mobile-nav-drawer"
        aria-hidden={!mobileMenuOpen}
        inert={!mobileMenuOpen}
        className={`md:hidden grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          mobileMenuOpen
            ? 'grid-rows-[1fr] opacity-100 visible'
            : 'grid-rows-[0fr] opacity-0 pointer-events-none invisible'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={`max-h-[calc(100dvh-4rem)] overflow-y-auto safe-bottom border-t border-[var(--line)] bg-[var(--surface)] px-6 py-4 flex flex-col gap-3 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none ${
              mobileMenuOpen ? 'translate-y-0' : '-translate-y-2'
            }`}
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => handleDrawerNavigate(link.href)}
                className={`${MOBILE_DRAWER_LINK_CLASS} ${
                  link.active
                    ? 'text-[var(--gold)] font-semibold'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] active:text-[var(--ink)]'
                }`}
              >
                <span>{link.label}</span>
                <NavLinkPending variant="drawer" />
              </Link>
            ))}
            <div className="flex items-center justify-between border-t border-[var(--line)] pt-3">
              <span className="font-mono text-xs uppercase tracking-wider text-[var(--muted)]">
                {t.common.languageLabel}
              </span>
              <LanguageSwitcher />
            </div>
            <AccountNavButton isMobileDrawer onNavigate={handleDrawerNavigate} />
            <AdminNavButton isMobileDrawer onNavigate={handleDrawerNavigate} />
            <div className="border-t border-[var(--line)] pt-1.5">
              <Link
                href="/cart"
                prefetch={true}
                onClick={() => handleDrawerNavigate('/cart')}
                className={`${MOBILE_DRAWER_LINK_CLASS} text-[var(--ink)] active:text-[var(--gold)]`}
              >
                <span className="inline-flex items-center">
                  <span>{t.common.cartLabel}</span>
                  <NavLinkPending variant="underline" />
                </span>
                <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                  {t.common.itemsCount(isHydrated ? totalCount : 0)}
                </span>
              </Link>
            </div>
            {resolvedShowBackLink && (
              <div className="border-t border-[var(--line)] pt-1.5">
                <Link
                  href="/catalog"
                  onClick={() => handleDrawerNavigate('/catalog')}
                  className={`${MOBILE_DRAWER_LINK_CLASS} text-[var(--muted)] hover:text-[var(--ink)] active:text-[var(--ink)]`}
                >
                  <span>&larr; {t.common.nav.backToCatalog}</span>
                  <NavLinkPending variant="drawer" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
    <MobileBottomDock links={navLinks} hidden={mobileMenuOpen} />
    </>
  );
}
