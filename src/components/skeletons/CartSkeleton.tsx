import React from 'react';

export function CartSkeleton() {
  return (
    <div className="flex flex-col gap-8 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between border-b border-[var(--line)] pb-6 gap-2">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[var(--line)]" />
          <div className="h-9 w-56 max-w-full rounded bg-[var(--line)]" />
        </div>
        <div className="h-4 w-36 rounded bg-[var(--line)]" />
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="h-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
          <div className="h-28 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
        </div>
        <div className="lg:col-span-5">
          <div className="h-72 rounded-2xl border border-[var(--line)] bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
