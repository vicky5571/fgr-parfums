import React from 'react';

export function AdminTableSkeleton() {
  return (
    <div className="space-y-4 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="h-10 w-72 max-w-full rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50 p-4 space-y-3">
        <div className="h-8 rounded-lg bg-[var(--line)]/70" />
        <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
        <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
        <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
        <div className="h-11 rounded-lg bg-[var(--bg)]/70" />
      </div>
    </div>
  );
}

export function AdminEditorSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <div className="lg:col-span-7 h-80 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50" />
      <div className="lg:col-span-5 h-64 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/50" />
    </div>
  );
}

export function AdminWorkspaceSkeleton({
  showTabs = true,
  variant = 'table',
}: {
  showTabs?: boolean;
  variant?: 'table' | 'editor';
}) {
  return (
    <div className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none" aria-hidden="true">
      {showTabs && (
        <div className="flex gap-2 overflow-hidden border-b border-[var(--line)] pb-3">
          <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
          <div className="h-8 w-24 rounded-full bg-[var(--surface)]" />
          <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
          <div className="h-8 w-20 rounded-full bg-[var(--surface)]" />
          <div className="h-8 w-24 rounded-full bg-[var(--surface)]" />
        </div>
      )}
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-52 max-w-full rounded bg-[var(--line)]" />
          <div className="h-3 w-72 max-w-full rounded bg-[var(--line)]" />
        </div>
        <div className="h-9 w-32 rounded-xl bg-[var(--surface)] border border-[var(--line)]" />
      </div>
      {variant === 'editor' ? <AdminEditorSkeleton /> : <AdminTableSkeleton />}
    </div>
  );
}
