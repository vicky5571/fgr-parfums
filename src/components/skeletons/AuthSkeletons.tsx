import React from 'react';

export function AuthFormBodySkeleton() {
  return (
    <div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
      <div className="space-y-1.5">
        <div className="h-3 w-24 rounded bg-[var(--line)]" />
        <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
      </div>
      <div className="space-y-1.5">
        <div className="h-3 w-20 rounded bg-[var(--line)]" />
        <div className="h-10 rounded-xl bg-[var(--bg)] border border-[var(--line)]" />
      </div>
      <div className="mt-2 h-11 rounded-xl bg-[var(--line)]" />
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <main className="flex-1 flex items-center justify-center px-6 py-12">
      <div
        className="w-full max-w-md rounded-3xl border border-[var(--line)] bg-[var(--surface)]/90 p-8 backdrop-blur-md [box-shadow:var(--panel-shadow)] animate-pulse motion-reduce:animate-none"
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-3 mb-6">
          <div className="h-5 w-28 rounded-full bg-[var(--line)]" />
          <div className="h-7 w-56 rounded bg-[var(--line)]" />
          <div className="h-3 w-64 rounded bg-[var(--line)]" />
        </div>
        <AuthFormBodySkeleton />
      </div>
    </main>
  );
}
