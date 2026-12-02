'use client';

import React, { useState } from 'react';
import type { Product, ProductVariant, WhatsAppConfig, WhatsAppOrderPayload } from '../../types/index.ts';
import { generateWhatsAppOrderUrl } from '../../lib/whatsapp.ts';
import { useStoreConfig } from '../common/StoreConfigProvider.tsx';
import { useRecipientDetails } from '../../lib/recipient-store.ts';
import { DirectOrderModal } from './DirectOrderModal.tsx';
import { useLanguage } from '../../lib/i18n/language-context.ts';

interface WhatsAppOrderButtonProps {
  product: Product;
  variant: ProductVariant;
  quantity?: number;
  config?: WhatsAppConfig;
}

export function WhatsAppOrderButton({
  product,
  variant,
  quantity = 1,
  config,
}: WhatsAppOrderButtonProps) {
  const { t } = useLanguage();
  const storeConfig = useStoreConfig();
  const activeConfig = config ?? storeConfig;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { recipient, setField } = useRecipientDetails();

  const isOutOfStock = variant.status === 'OUT_OF_STOCK';
  const isPreOrder = variant.status === 'PRE_ORDER';
  const effectiveQty = Math.max(1, quantity);

  const orderPayload: WhatsAppOrderPayload = {
    productName: product.name,
    variantName: variant.name,
    qty: effectiveQty,
    unitPrice: variant.price,
    totalPrice: variant.price * effectiveQty,
    customerName: recipient.customerName,
    shippingAddress: recipient.shippingAddress,
    notes: recipient.notes,
    isPreOrder,
  };

  const whatsappUrl = generateWhatsAppOrderUrl(orderPayload, activeConfig);

  if (isOutOfStock) {
    return (
      <button
        type="button"
        disabled
        className="flex w-full items-center justify-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] py-4 px-6 text-sm font-semibold text-[var(--muted)] cursor-not-allowed opacity-60"
      >
        {t.product.orderButton.outOfStock}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className={`flex w-full items-center justify-center gap-3 rounded-full py-4 px-6 text-sm sm:text-base font-semibold transition shadow-xl cursor-pointer ${
          isPreOrder
            ? 'bg-amber-600 hover:bg-amber-500 text-neutral-950 shadow-amber-600/20'
            : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
        }`}
      >
        {/* WhatsApp SVG Icon */}
        <svg
          className="h-5 w-5 fill-current"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.888 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.711 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.487-8.414z" />
        </svg>
        <span>
          {isPreOrder
            ? t.product.orderButton.preOrder(activeConfig.preOrderLeadTime)
            : t.product.orderButton.orderNow}
        </span>
      </button>

      <DirectOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        productName={product.name}
        variantName={variant.name}
        quantity={effectiveQty}
        totalPrice={variant.price * effectiveQty}
        isPreOrder={isPreOrder}
        preOrderLeadTime={activeConfig.preOrderLeadTime}
        whatsappUrl={whatsappUrl}
        recipient={recipient}
        onChangeRecipient={setField}
      />
    </>
  );
}
