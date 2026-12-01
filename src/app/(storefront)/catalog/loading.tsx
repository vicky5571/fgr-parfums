import React from 'react';

export default function CatalogLoading() {
  return (
    <div className="w-full pb-24 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-7 border-b border-[var(--line)] bg-[var(--surface)]/40" />
      <div className="page-container py-10 space-y-8">
        <div className="space-y-3">
          <div className="h-3 w-32 rounded bg-[var(--line)]" />
          <div className="h-12 w-72 max-w-full rounded bg-[var(--line)]" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-24 rounded-full bg-[var(--surface)]" />
          <div className="h-9 w-24 rounded-full bg-[var(--surface)]" />
          <div className="h-9 w-24 rounded-full bg-[var(--surface)]" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-96 rounded-2xl bg-[var(--surface)]" />
          <div className="h-96 rounded-2xl bg-[var(--surface)]" />
          <div className="h-96 rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
