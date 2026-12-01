import React from 'react';

export default function JournalLoading() {
  return (
    <div className="w-full pb-20 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-7 border-b border-[var(--line)] bg-[var(--surface)]/40" />
      <div className="page-container py-14 space-y-8">
        <div className="space-y-3">
          <div className="h-3 w-36 rounded bg-[var(--line)]" />
          <div className="h-12 w-80 max-w-full rounded bg-[var(--line)]" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="h-80 rounded-2xl bg-[var(--surface)]" />
          <div className="h-80 rounded-2xl bg-[var(--surface)]" />
          <div className="hidden lg:block h-80 rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
