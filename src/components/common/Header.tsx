'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ThemeSwitcher } from './ThemeSwitcher.tsx';
import { AdminNavButton } from './AdminNavButton.tsx';
import { useCart } from '../../lib/cart-store.ts';

interface HeaderProps {
  showBackLink?: boolean;
  isFixed?: boolean;
  dynamicHero?: boolean;
}

export function Header({ showBackLink = false, isFixed = false, dynamicHero = false }: HeaderProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOverHero, setIsOverHero] = useState(dynamicHero);
  const { totalCount, isHydrated } = useCart();
  const isHeroActive = dynamicHero && isOverHero;

  React.useEffect(() => {
    if (!dynamicHero) return;
    let rafId: number | null = null;
    const updateScrollState = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        setIsOverHero(window.scrollY < window.innerHeight * 2.0);
        rafId = null;
      });
    };

    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
    updateScrollState();
    return () => {
      window.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', updateScrollState);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [dynamicHero]);

  const navLinks = [
    { label: 'Home', href: '/', active: pathname === '/' },
    { label: 'Katalog', href: '/catalog', active: pathname.startsWith('/catalog') },
    { label: 'Jurnal', href: '/journal', active: pathname.startsWith('/journal') },
    { label: 'Bespoke', href: '/bespoke', active: pathname.startsWith('/bespoke') },
  ];

  return (
    <header
      className={`${
        isFixed ? 'fixed left-0 right-0' : 'sticky'
      } top-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isHeroActive
          ? 'border-b border-white/10 bg-black/60 backdrop-blur-md text-white'
          : 'border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur-md text-[var(--ink)]'
      }`}
    >
      <div className="page-container flex items-center justify-between py-4">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className={`inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap font-serif text-base sm:text-xl font-normal tracking-[0.2em] transition ${
              isHeroActive ? 'text-white hover:text-white/80' : 'text-[var(--ink)] hover:opacity-80'
            }`}
          >
            <span
              className={`relative h-8 w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-md border transition-colors ${
                isHeroActive ? 'border-white/20' : 'border-[var(--line)]'
              }`}
              aria-hidden="true"
            >
              <Image
                src="/images/brand/frg-logo.jpeg"
                alt=""
                fill
                sizes="36px"
                priority
                className="object-cover object-[50%_52%] scale-[1.5]"
              />
            </span>
            <span>FRG PARFUME</span>
          </Link>
          <span
            className={`hidden lg:inline-block font-mono text-[9px] uppercase tracking-[0.2em] border-l pl-6 ${
              isHeroActive ? 'border-white/20 text-white/60' : 'border-[var(--line)] text-[var(--muted)]'
            }`}
          >
            Haute Parfumerie
          </span>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-wider">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`group relative py-1 transition-colors ${
                link.active
                  ? isHeroActive
                    ? 'text-amber-400 font-medium'
                    : 'text-[var(--gold)] font-medium'
                  : isHeroActive
                  ? 'text-white/70 hover:text-white'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {link.label}
              <span
                className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full origin-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  isHeroActive ? 'bg-amber-400' : 'bg-[var(--gold)]'
                } ${
                  link.active
                    ? 'scale-x-100 opacity-100'
                    : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-50'
                }`}
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-4">
          {showBackLink && (
            <Link
              href="/catalog"
              className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors font-medium text-xs hidden sm:inline-block"
            >
              ← Katalog
            </Link>
          )}

          <ThemeSwitcher />

          <AdminNavButton isHeroActive={isHeroActive} />

          {/* Cart — primary commerce action */}
          <Link
            href="/cart"
            className={`relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full border transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              isHeroActive
                ? 'border-white/20 bg-white/10 text-white hover:border-amber-400 hover:text-amber-400 focus-visible:outline-white'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-[var(--accent)]'
            }`}
            aria-label={`Keranjang Belanja (${isHydrated ? totalCount : 0} item)`}
          >
            <svg
              className="h-[18px] w-[18px] stroke-current"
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
            className={`md:hidden p-1.5 rounded-lg border cursor-pointer ${
              isHeroActive
                ? 'border-white/20 text-white hover:bg-white/10'
                : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
            aria-label="Buka navigasi menu"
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
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[var(--line)] bg-[var(--surface)] px-6 py-4 flex flex-col gap-3">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`font-mono text-xs uppercase tracking-wider py-2 transition-colors ${
                link.active ? 'text-[var(--gold)] font-semibold' : 'text-[var(--muted)]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <AdminNavButton isMobileDrawer />
          <Link
            href="/cart"
            onClick={() => setMobileMenuOpen(false)}
            className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-[var(--ink)] border-t border-[var(--line)] pt-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <span>Keranjang Belanja</span>
            <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
              {isHydrated ? totalCount : 0} item
            </span>
          </Link>
          {showBackLink && (
            <Link
              href="/catalog"
              onClick={() => setMobileMenuOpen(false)}
              className="font-mono text-xs uppercase tracking-wider py-2 text-[var(--muted)] border-t border-[var(--line)] pt-3"
            >
              ← Kembali ke Katalog
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
