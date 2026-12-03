import React from 'react';

export function AccountPortalSkeleton() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[var(--line)]" />
          <div className="h-8 w-44 rounded bg-[var(--line)]" />
          <div className="h-3 w-72 max-w-full rounded bg-[var(--line)]" />
        </div>
        <div className="h-9 w-24 rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-5">
        <div className="h-10 rounded bg-[var(--line)]" />
        <div className="h-10 rounded bg-[var(--line)]" />
        <div className="h-10 rounded bg-[var(--line)]" />
      </div>
      <div className="h-56 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
      <div className="h-44 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
      <div className="h-44 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/75" />
    </div>
  );
}
