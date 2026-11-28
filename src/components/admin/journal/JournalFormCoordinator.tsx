'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { JournalArticle, JournalCategory, Product } from '../../../types/index.ts';
import { formatArticleContentToRaw } from '../../../lib/journal-utils.ts';
import { saveArticleAction } from '../../../actions/journal.ts';
import { JournalCoverImageField } from './JournalCoverImageField.tsx';
import { JournalBasicInfoFields } from './JournalBasicInfoFields.tsx';
import { JournalContentEditorFields } from './JournalContentEditorFields.tsx';
import { Checkbox } from '../../ui/Checkbox.tsx';
import { useLanguage } from '../../../lib/i18n/language-context.ts';

interface JournalFormCoordinatorProps {
  initialArticle?: JournalArticle;
  products: Product[];
  isEditMode?: boolean;
}

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function JournalFormCoordinator({
  initialArticle,
  products,
  isEditMode = false,
}: JournalFormCoordinatorProps) {
  const router = useRouter();
  const { t } = useLanguage();
  const j = t.admin.ops.journal;

  const [title, setTitle] = useState(initialArticle?.title || '');
  const [slug, setSlug] = useState(initialArticle?.slug || '');
  const [isAutoSlug, setIsAutoSlug] = useState(!isEditMode);
  const [subtitle, setSubtitle] = useState(initialArticle?.subtitle || '');
  const [category, setCategory] = useState<JournalCategory>(initialArticle?.category || 'PROVENANCE');
  const [author, setAuthor] = useState(initialArticle?.author || j.defaultAuthor);
  const [readingTime, setReadingTime] = useState(initialArticle?.readingTime || j.defaultReadingTime);
  const [publishedAt, setPublishedAt] = useState(initialArticle?.publishedAt || '');
  const [isPublished, setIsPublished] = useState(initialArticle?.isPublished ?? true);
  const [coverImage, setCoverImage] = useState(initialArticle?.coverImage || '/images/products/sello-cendana-01.jpeg');
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt || '');
  const [contentRaw, setContentRaw] = useState(initialArticle?.content ? formatArticleContentToRaw(initialArticle.content) : '');
  const [relatedProductSlugs, setRelatedProductSlugs] = useState<string[]>(initialArticle?.relatedProductSlugs || []);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => { if (e.persisted) setIsSaving(false); };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  useEffect(() => {
    if (!publishedAt) {
      setPublishedAt(new Date().toISOString().split('T')[0]);
    }
  }, [publishedAt]);

  function handleBasicFieldChange(field: string, value: string) {
    if (field === 'title') {
      setTitle(value);
      if (isAutoSlug) setSlug(slugify(value));
    } else if (field === 'slug') {
      setSlug(value);
    } else if (field === 'subtitle') {
      setSubtitle(value);
    } else if (field === 'category') {
      setCategory(value as JournalCategory);
    } else if (field === 'author') {
      setAuthor(value);
    } else if (field === 'readingTime') {
      setReadingTime(value);
    } else if (field === 'publishedAt') {
      setPublishedAt(value);
    }
  }

  function handleContentFieldChange(field: string, value: unknown) {
    if (field === 'excerpt') setExcerpt(value as string);
    else if (field === 'contentRaw') setContentRaw(value as string);
    else if (field === 'relatedProductSlugs') setRelatedProductSlugs(value as string[]);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(j.fileTooLargeError);
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const isConfigured = Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      );

      if (isConfigured) {
        const { createClient } = await import('../../../lib/supabase/client.ts');
        const supabase = createClient();
        const ext = file.name.split('.').pop() || 'jpeg';
        const fileName = `journal-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
        const filePath = `journal/${fileName}`;

        const { error: uploadErr } = await supabase.storage
          .from('product-images')
          .upload(filePath, file, { cacheControl: '3600', upsert: false });

        if (uploadErr) throw new Error(uploadErr.message);

        const { data: pubData } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        setCoverImage(pubData.publicUrl);
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) setCoverImage(reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setErrorMessage(j.uploadFailed(msg));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    setIsSaving(true);

    try {
      const articlePayload: Partial<JournalArticle> = {
        id: initialArticle?.id,
        title,
        slug: slug.trim() || slugify(title),
        subtitle: subtitle.trim() || undefined,
        excerpt: excerpt.trim(),
        content: contentRaw ? contentRaw.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) : [],
        coverImage,
        category,
        author,
        readingTime,
        publishedAt: publishedAt || new Date().toISOString().split('T')[0],
        isPublished,
        relatedProductSlugs,
      };

      const res = await saveArticleAction(articlePayload);
      if (!res.success) {
        setErrorMessage(res.error || j.saveFailedFallback);
        setIsSaving(false);
        return;
      }

      setIsSaving(false);
      router.push('/admin/journal');
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      setErrorMessage(msg);
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-4xl mx-auto flex flex-col gap-8 pb-16">
      {errorMessage && (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs text-[var(--danger-text)]">
          {errorMessage}
        </div>
      )}

      <JournalCoverImageField
        coverImage={coverImage}
        isUploading={isUploading}
        onCoverImageChange={setCoverImage}
        onImageUpload={handleImageUpload}
      />

      <JournalBasicInfoFields
        title={title}
        slug={slug}
        subtitle={subtitle}
        category={category}
        author={author}
        readingTime={readingTime}
        publishedAt={publishedAt}
        isAutoSlug={isAutoSlug}
        onFieldChange={handleBasicFieldChange}
        onAutoSlugToggle={setIsAutoSlug}
      />

      <JournalContentEditorFields
        excerpt={excerpt}
        contentRaw={contentRaw}
        relatedProductSlugs={relatedProductSlugs}
        products={products}
        onFieldChange={handleContentFieldChange}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[var(--line)] pt-6">
        <Checkbox
          label={j.publishCheckbox}
          checked={isPublished}
          onChange={(e) => setIsPublished(e.target.checked)}
          accentColor="emerald"
        />

        <div className="flex items-center gap-3">
          <Link
            href="/admin/journal"
            className="rounded-xl border border-[var(--control-line)] bg-[var(--surface)] px-5 py-2.5 text-xs sm:text-sm text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition"
          >
            {j.cancelBtn}
          </Link>
          <button
            type="submit"
            disabled={isSaving || isUploading}
            className="rounded-xl bg-[var(--gold)] px-6 py-2.5 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:opacity-90 disabled:opacity-50 shadow-sm cursor-pointer"
          >
            {isSaving ? j.savingBtn : isEditMode ? j.saveChangesBtn : j.publishBtn}
          </button>
        </div>
      </div>
    </form>
  );
}
