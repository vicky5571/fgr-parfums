# Execution Handover: Storefront Navbar Admin Quick-Access Navigation Button

- **Date:** 2026-11-22
- **Status:** Execution-Ready
- **Spec:** docs/superpowers/specs/2026-11-22-storefront-navbar-admin-button-design.md
- **Plan:** docs/superpowers/plans/2026-11-22-storefront-navbar-admin-button.md
- **Refs:** ADR-0019

---

## 1. File Manifest & Execution Order

| Step | File Path | Action | LOC Target | Purpose |
| :---: | :--- | :---: | :---: | :--- |
| **1** | `src/components/common/AdminNavButton.tsx` | Create | ~60 LOC | Isolated client sub-component checking session and rendering dual-state button. |
| **2** | `src/components/common/Header.tsx` | Edit | ~226 LOC | Mounts `AdminNavButton` in desktop utility bar and mobile drawer. |
| **3** | `docs/SESSION_STATE.md` | Edit | ~50 LOC | Updates session state with completed implementation. |

---

## 2. Step 1: Create `src/components/common/AdminNavButton.tsx`

Create a new file at `src/components/common/AdminNavButton.tsx` with the exact contents below:

```tsx
'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export interface AdminNavButtonProps {
  isHeroActive?: boolean;
  isMobileDrawer?: boolean;
}

export function AdminNavButton({
  isHeroActive = false,
  isMobileDrawer = false,
}: AdminNavButtonProps) {
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function checkAuth() {
      const isSupabaseConfigured = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );

      if (isSupabaseConfigured) {
        try {
          const { createClient } = await import('../../lib/supabase/client.ts');
          const supabase = createClient();
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (isMounted) {
            setIsAdmin(Boolean(session?.user));
          }

          const {
            data: { subscription },
          } = supabase.auth.onAuthStateChange((_event, session) => {
            if (isMounted) {
              setIsAdmin(Boolean(session?.user));
            }
          });

          return () => subscription.unsubscribe();
        } catch {
          if (isMounted) setIsAdmin(false);
        }
      } else {
        const hasDevCookie = document.cookie.includes('frg_admin_session=authenticated');
        if (isMounted) setIsAdmin(hasDevCookie);
      }
    }

    const unsubPromise = checkAuth();

    return () => {
      isMounted = false;
      unsubPromise.then((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, []);

  if (!isAdmin) {
    return null;
  }

  if (isMobileDrawer) {
    return (
      <Link
        href="/admin"
        className="font-mono text-xs uppercase tracking-wider py-2 flex items-center justify-between text-amber-500 hover:text-amber-400 border-t border-[var(--line)] pt-3 transition-colors"
      >
        <span>FRG Backoffice</span>
        <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-400">
          Admin ↗
        </span>
      </Link>
    );
  }

  return (
    <Link
      href="/admin"
      className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider transition-all active:scale-95 ${
        isHeroActive
          ? 'border border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20'
          : 'border border-amber-500/30 bg-amber-500/10 text-amber-400 hover:border-amber-400 hover:bg-amber-500/20'
      }`}
      title="Akses FRG Backoffice"
    >
      <span>Admin</span>
      <span aria-hidden="true">↗</span>
    </Link>
  );
}
```

---

## 3. Step 2: Edit `src/components/common/Header.tsx`

### 3.1 Add Import (Line 7)
```tsx
// BEFORE:
import { ThemeSwitcher } from './ThemeSwitcher.tsx';
import { useCart } from '../../lib/cart-store.ts';

// AFTER:
import { ThemeSwitcher } from './ThemeSwitcher.tsx';
import { AdminNavButton } from './AdminNavButton.tsx';
import { useCart } from '../../lib/cart-store.ts';
```

### 3.2 Mount in Desktop Utility Cluster (around Line 128)
```tsx
// BEFORE:
          <ThemeSwitcher />

          {/* Cart — primary commerce action */}
          <Link
            href="/cart"

// AFTER:
          <ThemeSwitcher />

          <AdminNavButton isHeroActive={isHeroActive} />

          {/* Cart — primary commerce action */}
          <Link
            href="/cart"
```

### 3.3 Mount in Mobile Drawer Menu (around Line 196)
```tsx
// BEFORE:
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`font-mono text-xs uppercase tracking-wider py-2 transition-colors ${
                link.active ? 'text-amber-500 font-semibold' : 'text-[var(--muted)]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/cart"

// AFTER:
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`font-mono text-xs uppercase tracking-wider py-2 transition-colors ${
                link.active ? 'text-amber-500 font-semibold' : 'text-[var(--muted)]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <AdminNavButton isMobileDrawer />
          <Link
            href="/cart"
```

---

## 4. Explicit "Do Not Touch" List

| File / Component | Reason to Protect |
| :--- | :--- |
| `src/middleware.ts` | Guards `/admin/*` routes with hard redirection; do not alter route matching rules. |
| `src/lib/cart-store.ts` | Client-side cart Zustand/localStorage store; unrelated to admin navigation. |
| `src/types/index.ts` | Central Single Source of Truth (SSOT); no domain types need mutation. |
| `src/app/page.tsx` & other public pages | Do not introduce `cookies()` or dynamic server flags; preserve static SSG/PPR. |

---

## 5. Verification Checklist & Acceptance Gates

Execute the full verification gate in one chained command:
```bash
npm run drift:check && npm test && npm run build:check
```

- [ ] `npm run drift:check`: Passes with zero drift and all files strictly `< 250 LOC`.
- [ ] `npm test`: Full test suite passes (44/44 tests).
- [ ] `npm run build:check`: TypeScript compilation succeeds (0 errors), and Next.js static page generator verifies all storefront routes remain Static (`○`) or PPR (`◐`).


