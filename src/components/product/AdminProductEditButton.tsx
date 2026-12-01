'use client';

import React from 'react';
import { useLanguage } from '../../lib/i18n/language-context.ts';
import { AdminQuickEditButton } from '../common/AdminQuickEditButton.tsx';

interface AdminProductEditButtonProps {
  productId: string;
  productName: string;
  variant?: 'detail' | 'card';
}

/** Product-scoped quick-edit adapter delegating to shared AdminQuickEditButton. */
export function AdminProductEditButton({
  productId,
  productName,
  variant = 'detail',
}: AdminProductEditButtonProps) {
  const { t } = useLanguage();

  return (
    <AdminQuickEditButton
      href={`/admin/products/${productId}/edit`}
      ariaLabel={t.catalog.card.editProductAria(productName)}
      variant={variant}
    />
  );
}
