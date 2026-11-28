'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Product, Gender, GenderCategory, NoteLayer, NoteStory, Category, FragranceNote } from '../../../types/index.ts';
import type { FragranceNoteWithStats } from '../../../lib/notes-data.ts';
import { isNoteAllowedInTier } from '../../../lib/note-defaults.ts';
import { hasNoteInLayer, normalizeNoteKey } from '../../../lib/note-pyramid-helpers.ts';
import { saveProductAction } from '../../../actions/catalog.ts';
import { BasicInfoFields } from './BasicInfoFields.tsx';
import { FragrancePyramidFields } from './FragrancePyramidFields.tsx';
import { VariantManagerTable, type FormVariantItem } from './VariantManagerTable.tsx';
import { ImageUploader, type FormImageItem } from './ImageUploader.tsx';
import { FragranceNoteModal } from '../notes/FragranceNoteModal.tsx';

interface ProductFormCoordinatorProps {
  initialData?: Product;
  availableCategories?: Category[];
  availableNotes?: FragranceNoteWithStats[];
}

export function ProductFormCoordinator({
  initialData,
  availableCategories,
  availableNotes = [],
}: ProductFormCoordinatorProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setIsSaving(false);
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const [basicInfo, setBasicInfo] = useState({
    name: initialData?.name || '',
    slug: initialData?.slug || '',
    tagline: initialData?.tagline || '',
    description: initialData?.description || '',
    gender: (initialData?.gender || initialData?.category || 'UNISEX') as Gender,
    category: (initialData?.gender || initialData?.category || 'UNISEX') as Gender,
    categorySlugs: (
      initialData?.categories && initialData.categories.length > 0
        ? initialData.categories.map((c) => c.slug)
        : [((initialData?.gender || initialData?.category || 'UNISEX') as string).toLowerCase()]
    ),
    longevity: initialData?.longevity || '8-12 Jam',
    sillage: initialData?.sillage || 'Moderate to Strong',
    isFeatured: initialData?.isFeatured ?? false,
    isActive: initialData?.isActive ?? true,
  });

  const [notes, setNotes] = useState({
    top: initialData?.notes?.top || [],
    middle: initialData?.notes?.middle || [],
    base: initialData?.notes?.base || [],
  });

  const [noteStories, setNoteStories] = useState<NoteStory[]>(
    initialData?.noteStories || []
  );

  const [variants, setVariants] = useState<FormVariantItem[]>(
    initialData?.variants && initialData.variants.length > 0
      ? initialData.variants.map((v) => ({
          id: v.id,
          name: v.name,
          sizeMl: v.sizeMl,
          price: v.price,
          status: v.status,
          sku: v.sku,
          displayOrder: v.displayOrder,
        }))
      : [
          {
            name: '30ml',
            sizeMl: 30,
            price: 189000,
            status: 'IN_STOCK',
            displayOrder: 1,
          },
          {
            name: '50ml',
            sizeMl: 50,
            price: 289000,
            status: 'IN_STOCK',
            displayOrder: 2,
          },
        ]
  );

  const [images, setImages] = useState<FormImageItem[]>(
    initialData?.images && initialData.images.length > 0
      ? initialData.images.map((img) => ({
          id: img.id,
          imageUrl: img.imageUrl,
          altText: img.altText,
          displayOrder: img.displayOrder,
          isPrimary: img.isPrimary,
        }))
      : [
          {
            imageUrl: '/images/products/sello-cendana-01.jpeg',
            altText: 'FRG Parfume Botol Utama',
            displayOrder: 1,
            isPrimary: true,
          },
        ]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!basicInfo.name || !basicInfo.description) {
      setErrorMessage('Nama dan deskripsi wewangian wajib diisi.');
      return;
    }

    if (variants.length === 0) {
      setErrorMessage('Wewangian harus memiliki setidaknya satu varian ukuran.');
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        id: initialData?.id,
        ...basicInfo,
        notes,
        noteStories,
        variants,
        images,
      };

      const res = await saveProductAction(payload);
      if (!res.success) {
        setErrorMessage(res.error || 'Gagal menyimpan wewangian.');
        setIsSaving(false);
      } else {
        setIsSaving(false);
        router.push('/admin');
        router.refresh();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Database error';
      setErrorMessage(msg);
      setIsSaving(false);
    }
  }

  const [createdNotes, setCreatedNotes] = useState<FragranceNoteWithStats[]>([]);
  const [noteModalState, setNoteModalState] = useState<{ initialName: string; layer: NoteLayer } | null>(null);

  const mergedNotes = useMemo(() => {
    const ids = new Set(availableNotes.map((n) => n.id));
    return [...availableNotes, ...createdNotes.filter((n) => !ids.has(n.id))];
  }, [availableNotes, createdNotes]);

  function handleMasterNoteCreated(saved?: FragranceNote) {
    if (!saved || !noteModalState) return;
    setCreatedNotes((prev) => [...prev, { ...saved, totalUsage: 0, topCount: 0, middleCount: 0, baseCount: 0 }]);
    const { layer } = noteModalState;
    if (!isNoteAllowedInTier(saved, layer)) return;
    setNotes((prev) =>
      hasNoteInLayer(prev[layer], saved.name) ? prev : { ...prev, [layer]: [...prev[layer], saved.name] }
    );
    setNoteStories((prev) =>
      prev.some((s) => s.layer === layer && normalizeNoteKey(s.note) === normalizeNoteKey(saved.name))
        ? prev
        : [...prev, { note: saved.name, layer, tagline: '', paragraph: '' }]
    );
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-8 pb-16">
        {errorMessage && (
          <div className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-xs sm:text-sm text-[var(--danger-text)]">
            {errorMessage}
          </div>
        )}

        <BasicInfoFields
          {...basicInfo}
          availableCategories={availableCategories}
          onChange={(patch) => setBasicInfo((prev) => ({ ...prev, ...patch }))}
        />

        <FragrancePyramidFields
          topNotes={notes.top}
          middleNotes={notes.middle}
          baseNotes={notes.base}
          noteStories={noteStories}
          availableNotes={mergedNotes}
          onChange={setNotes}
          onStoriesChange={setNoteStories}
          onRequestCreateNote={(initialName, layer) => setNoteModalState({ initialName, layer })}
        />

        <VariantManagerTable
          variants={variants}
          onChange={setVariants}
        />

        <ImageUploader
          images={images}
          onChange={setImages}
        />

        <div className="sticky bottom-6 z-20 flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--surface)]/95 p-4 backdrop-blur-md [box-shadow:var(--panel-shadow)]">
          <Link
            href="/admin"
            className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition"
          >
            ← Batal & Kembali
          </Link>

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-xl bg-[var(--gold)] px-6 py-3 text-xs sm:text-sm font-semibold text-[var(--gold-ink)] transition hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-sm"
          >
            {isSaving ? 'Menyimpan...' : initialData ? 'Perbarui Wewangian' : 'Simpan Wewangian Baru'}
          </button>
        </div>
      </form>

      <FragranceNoteModal
        isOpen={noteModalState !== null}
        initialName={noteModalState?.initialName ?? ''}
        onClose={() => setNoteModalState(null)}
        onSuccess={handleMasterNoteCreated}
      />
    </>
  );
}
