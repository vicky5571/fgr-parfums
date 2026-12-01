import React from 'react';

export default function ProductDetailLoading() {
  return (
    <div className="page-container py-8 sm:py-12 mb-20 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="mb-8 h-4 w-48 rounded bg-[var(--line)]" />
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6">
          <div className="aspect-4/5 w-full rounded-3xl bg-[var(--surface)]" />
        </div>
        <div className="flex flex-col lg:col-span-6 gap-6">
          <div className="h-6 w-32 rounded bg-[var(--line)]" />
          <div className="h-16 w-3/4 rounded bg-[var(--line)]" />
          <div className="h-4 w-full rounded bg-[var(--line)]" />
          <div className="h-4 w-5/6 rounded bg-[var(--line)]" />
          <div className="mt-8 h-40 rounded-2xl bg-[var(--surface)]" />
        </div>
      </div>
    </div>
  );
}
