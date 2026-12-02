import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem, Product } from '../types';
import { useToast } from './ToastContext';

export interface CartShippingSelection {
  cep: string;
  methodId: string;
  selectedAssemblyIds: string[];
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  shippingSelection: CartShippingSelection;
  appliedCouponCode: string;
  applyCouponCode: (code: string) => void;
  clearCouponCode: () => void;
  updateShippingSelection: (patch: Partial<CartShippingSelection>) => void;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'meular_moveis_cart_v1';
const SHIPPING_STORAGE_KEY = 'meular_moveis_cart_shipping_v1';
const COUPON_STORAGE_KEY = 'meular_moveis_cart_coupon_v1';
const DEFAULT_SHIPPING: CartShippingSelection = {
  cep: '01310-100',
  methodId: 'meth-own',
  selectedAssemblyIds: [],
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [shippingSelection, setShippingSelection] =
    useState<CartShippingSelection>(() => {
      try {
        const saved = localStorage.getItem(SHIPPING_STORAGE_KEY);
        return saved
          ? { ...DEFAULT_SHIPPING, ...(JSON.parse(saved) as Partial<CartShippingSelection>) }
          : DEFAULT_SHIPPING;
      } catch {
        return DEFAULT_SHIPPING;
      }
    });

  const [appliedCouponCode, setAppliedCouponCode] = useState<string>(() => {
    try {
      return localStorage.getItem(COUPON_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(COUPON_STORAGE_KEY, appliedCouponCode);
    } catch {
      // Ignore storage quota errors
    }
  }, [appliedCouponCode]);

  const applyCouponCode = useCallback((code: string) => {
    setAppliedCouponCode(code.trim().toUpperCase());
  }, []);

  const clearCouponCode = useCallback(() => {
    setAppliedCouponCode('');
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(
        SHIPPING_STORAGE_KEY,
        JSON.stringify(shippingSelection)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [shippingSelection]);

  const updateShippingSelection = useCallback(
    (patch: Partial<CartShippingSelection>) => {
      setShippingSelection((prev) => ({ ...prev, ...patch }));
    },
    []
  );

  const addItem = useCallback(
    (product: Product, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((item) => item.product.id === product.id);
        if (existing) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + quantity }
              : item
          );
        }
        return [...prev, { product, quantity }];
      });
      showToast(`"${product.name}" adicionado ao carrinho!`, 'success');
    },
    [showToast]
  );

  const removeItem = useCallback(
    (productId: string) => {
      setItems((prev) => prev.filter((item) => item.product.id !== productId));
      showToast('Produto removido do carrinho.', 'info');
    },
    [showToast]
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setShippingSelection(DEFAULT_SHIPPING);
    setAppliedCouponCode('');
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        shippingSelection,
        appliedCouponCode,
        applyCouponCode,
        clearCouponCode,
        updateShippingSelection,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart deve ser usado dentro de CartProvider');
  }
  return context;
}
