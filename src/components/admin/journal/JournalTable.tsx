'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { JournalArticle } from '../../../types/index.ts';
import { formatArticleDate } from '../../../lib/journal-utils.ts';
import { toggleArticlePublishedAction, deleteArticleAction } from '../../../actions/journal.ts';

interface JournalTableProps {
  articles: JournalArticle[];
}

export function JournalTable({ articles }: JournalTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isPending, startTransition] = useTransition();

  const filteredArticles = articles.filter(
    (a) =>
      a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (a.subtitle && a.subtitle.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  function handleTogglePublish(articleId: string, currentPublished: boolean) {
    startTransition(async () => {
      await toggleArticlePublishedAction(articleId, !currentPublished);
    });
  }

  function handleDelete(articleId: string, title: string) {
    if (!confirm(`Yakin ingin menghapus artikel "${title}"? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    startTransition(async () => {
      await deleteArticleAction(articleId);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <input
          type="text"
          placeholder="Cari judul artikel atau kategori..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-80 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-2 text-xs sm:text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-400 focus:outline-none"
        />
        <span className="text-xs text-neutral-500">
          Total: <strong className="text-neutral-300">{filteredArticles.length}</strong> artikel
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/60 shadow-xl backdrop-blur-sm">
        <table className="w-full text-left text-xs sm:text-sm text-neutral-300">
          <thead className="border-b border-neutral-800 bg-neutral-950/80 text-[11px] uppercase tracking-wider text-neutral-400">
            <tr>
              <th className="px-5 py-4">Artikel</th>
              <th className="px-5 py-4">Kategori</th>
              <th className="px-5 py-4">Publikasi</th>
              <th className="px-5 py-4 text-center">Status</th>
              <th className="px-5 py-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800/60">
            {filteredArticles.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-xs text-neutral-500">
                  Tidak ada artikel jurnal yang ditemukan.
                </td>
              </tr>
            ) : (
              filteredArticles.map((article) => {
                const isPub = article.isPublished !== false;
                return (
                  <tr key={article.id} className="hover:bg-neutral-800/30 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3.5">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950">
                          <Image
                            src={article.coverImage || '/images/products/sello-cendana-01.jpeg'}
                            alt=""
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-serif font-medium text-neutral-100 truncate max-w-xs sm:max-w-md">
                            {article.title}
                          </div>
                          {article.subtitle && (
                            <div className="text-[11px] text-neutral-400 truncate max-w-xs sm:max-w-md">
                              {article.subtitle}
                            </div>
                          )}
                          <div className="font-mono text-[10px] text-neutral-500 mt-0.5">
                            /{article.slug}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                        {article.category.replace(/_/g, ' ')}
                      </span>
                    </td>

                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="font-mono text-xs text-neutral-300">
                        {formatArticleDate(article.publishedAt)}
                      </div>
                      <div className="text-[11px] text-neutral-500">{article.readingTime}</div>
                    </td>

                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleTogglePublish(article.id, isPub)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-semibold tracking-wide transition-colors cursor-pointer ${
                          isPub
                            ? 'border border-emerald-500/30 bg-emerald-950/60 text-emerald-400 hover:border-emerald-400'
                            : 'border border-neutral-700 bg-neutral-900 text-neutral-400 hover:border-neutral-500'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isPub ? 'bg-emerald-400' : 'bg-neutral-500'
                          }`}
                        />
                        {isPub ? 'PUBLISHED' : 'DRAFT'}
                      </button>
                    </td>

                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/journal/${article.id}/edit`}
                          className="rounded-lg border border-neutral-700 bg-neutral-800/80 px-2.5 py-1 text-xs text-neutral-300 transition hover:border-amber-400 hover:text-amber-400"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDelete(article.id, article.title)}
                          className="rounded-lg border border-neutral-800 bg-neutral-900/80 px-2.5 py-1 text-xs text-neutral-400 transition hover:border-rose-500/50 hover:bg-rose-950/40 hover:text-rose-400 cursor-pointer"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
