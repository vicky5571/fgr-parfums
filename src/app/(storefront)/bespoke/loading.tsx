import React from 'react';

export default function BespokeLoading() {
  return (
    <div className="w-full pb-20 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-7 border-b border-[var(--line)] bg-[var(--surface)]/40" />
      <div className="page-container py-12 space-y-6">
        <div className="h-10 w-64 max-w-full rounded bg-[var(--line)]" />
        <div className="grid grid-cols-4 gap-3">
          <div className="h-10 rounded-full bg-[var(--surface)]" />
          <div className="h-10 rounded-full bg-[var(--surface)]" />
          <div className="h-10 rounded-full bg-[var(--surface)]" />
          <div className="h-10 rounded-full bg-[var(--surface)]" />
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 pt-2">
          <div className="lg:col-span-5 h-80 rounded-3xl bg-[var(--surface)]" />
          <div className="lg:col-span-7 h-80 rounded-3xl bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
