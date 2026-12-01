import React from 'react';

export default function StorefrontLoading() {
  return (
    <div className="page-container flex-1 py-12 space-y-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-3 w-28 rounded bg-[var(--line)]" />
      <div className="h-10 w-2/3 max-w-md rounded bg-[var(--line)]" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 pt-4">
        <div className="h-64 rounded-2xl bg-[var(--surface)]" />
        <div className="h-64 rounded-2xl bg-[var(--surface)]" />
        <div className="hidden lg:block h-64 rounded-2xl bg-[var(--surface)]" />
      </div>
    </div>
  );
}
