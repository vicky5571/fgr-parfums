'use client';

import { useSyncExternalStore } from 'react';
import type { CartItem } from '../types/index.ts';

export const CART_STORAGE_KEY = 'fgr_perfums_cart_v1';
const EMPTY_ITEMS: CartItem[] = [];

let memoryItems: CartItem[] = [];
let listeners: Array<() => void> = [];

function notify() {
  listeners.forEach((listener) => listener());
}

function loadFromStorage(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY_ITEMS;
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return EMPTY_ITEMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : EMPTY_ITEMS;
  } catch {
    return EMPTY_ITEMS;
  }
}

function saveToStorage(items: CartItem[]) {
  memoryItems = items;
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors in private browsing
    }
    window.dispatchEvent(new Event('cart-updated'));
  }
  notify();
}

// Browser listeners initialization
if (typeof window !== 'undefined') {
  memoryItems = loadFromStorage();
  window.addEventListener('storage', (e) => {
    if (e.key === CART_STORAGE_KEY) {
      memoryItems = loadFromStorage();
      notify();
    }
  });
  window.addEventListener('cart-updated', () => {
    notify();
  });
}

/**
 * Pure function: add item or increment existing quantity
 */
export function addItemToCart(
  items: CartItem[],
  newItem: Omit<CartItem, 'quantity'> & { quantity?: number }
): CartItem[] {
  const qtyToAdd = newItem.quantity && newItem.quantity > 0 ? newItem.quantity : 1;
  const existingIndex = items.findIndex((item) => item.variantId === newItem.variantId);

  if (existingIndex > -1) {
    const updated = [...items];
    const existing = updated[existingIndex];
    updated[existingIndex] = {
      ...existing,
      quantity: existing.quantity + qtyToAdd,
    };
    return updated;
  }

  return [
    ...items,
    {
      ...newItem,
      quantity: qtyToAdd,
    },
  ];
}

/**
 * Pure function: remove item by variantId
 */
export function removeItemFromCart(items: CartItem[], variantId: string): CartItem[] {
  return items.filter((item) => item.variantId !== variantId);
}

/**
 * Pure function: update item quantity, removing if quantity <= 0
 */
export function updateCartItemQuantity(items: CartItem[], variantId: string, quantity: number): CartItem[] {
  if (quantity <= 0) {
    return removeItemFromCart(items, variantId);
  }
  return items.map((item) => (item.variantId === variantId ? { ...item, quantity } : item));
}

/**
 * Pure function: calculate subtotal in IDR
 */
export function calculateCartSubtotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}

/**
 * Pure function: calculate total bottle count
 */
export function calculateCartTotalCount(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

function subscribe(listener: () => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}

function getSnapshot(): CartItem[] {
  return memoryItems;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_ITEMS;
}

const subscribeNoop = () => () => {};
const getHydratedClient = () => true;
const getHydratedServer = () => false;

/**
 * React hook: Access and mutate shopping cart state without per-mount client hydration flash
 */
export function useCart() {
  const isHydrated = useSyncExternalStore(subscribeNoop, getHydratedClient, getHydratedServer);
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const totalCount = calculateCartTotalCount(items);
  const subtotal = calculateCartSubtotal(items);

  const addItem = (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    const updated = addItemToCart(memoryItems, item);
    saveToStorage(updated);
  };

  const removeItem = (variantId: string) => {
    const updated = removeItemFromCart(memoryItems, variantId);
    saveToStorage(updated);
  };

  const updateQuantity = (variantId: string, quantity: number) => {
    const updated = updateCartItemQuantity(memoryItems, variantId, quantity);
    saveToStorage(updated);
  };

  const clearCart = () => {
    saveToStorage([]);
  };

  return {
    items: isHydrated ? items : EMPTY_ITEMS,
    totalCount: isHydrated ? totalCount : 0,
    subtotal: isHydrated ? subtotal : 0,
    isHydrated,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
  };
}
