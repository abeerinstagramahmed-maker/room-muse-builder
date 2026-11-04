import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CartItem, Product } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';

const CART_STORAGE_KEY = 'roomly-cart';

function loadCartFromStorage(): CartItem[] {
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

interface CartContextType {
  items: CartItem[];
  addItem: (product: Product, quantity?: number, selectedColor?: string, selectedFinish?: string) => void;
  addRoomItems: (entries: Array<{ product: Product; finish?: string }>) => void;
  removeItem: (productId: string, selectedColor?: string, selectedFinish?: string) => void;
  updateQuantity: (productId: string, quantity: number, selectedColor?: string, selectedFinish?: string) => void;
  clearCart: () => void;
  addMultipleItems: (products: Product[]) => void;
  totalItems: number;
  totalPrice: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

/** A cart line is identified by the product plus its chosen options. */
function sameLine(
  item: CartItem,
  productId: string,
  selectedColor?: string,
  selectedFinish?: string,
): boolean {
  return (
    item.product.id === productId &&
    item.selectedColor === selectedColor &&
    item.selectedFinish === selectedFinish
  );
}

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(loadCartFromStorage);
  const { toast } = useToast();

  // Persist cart to localStorage on every change
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product: Product, quantity = 1, selectedColor?: string, selectedFinish?: string) => {
    setItems(prev => {
      const existingIndex = prev.findIndex(item =>
        sameLine(item, product.id, selectedColor, selectedFinish)
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }

      return [...prev, { product, quantity, selectedColor, selectedFinish }];
    });

    window.__lovableEvents?.track?.("project.add_to_cart", { product_id: product.id, quantity });

    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  }, [toast]);

  const addMultipleItems = useCallback((products: Product[]) => {
    setItems(prev => {
      const newItems = [...prev];

      products.forEach(product => {
        const existingIndex = newItems.findIndex(item => sameLine(item, product.id));
        if (existingIndex > -1) {
          newItems[existingIndex].quantity += 1;
        } else {
          newItems.push({ product, quantity: 1 });
        }
      });

      return newItems;
    });

    window.__lovableEvents?.track?.("project.room_add_to_cart", { item_count: products.length });

    toast({
      title: "Room added to cart",
      description: `${products.length} items have been added to your cart.`,
    });
  }, [toast]);

  /** Add every piece of a designed room, keeping the finish chosen on each piece. */
  const addRoomItems = useCallback((entries: Array<{ product: Product; finish?: string }>) => {
    setItems(prev => {
      const newItems = [...prev];

      entries.forEach(({ product, finish }) => {
        const existingIndex = newItems.findIndex(item =>
          sameLine(item, product.id, undefined, finish)
        );
        if (existingIndex > -1) {
          newItems[existingIndex].quantity += 1;
        } else {
          newItems.push({ product, quantity: 1, selectedFinish: finish });
        }
      });

      return newItems;
    });

    window.__lovableEvents?.track?.("project.room_add_to_cart", { item_count: entries.length });

    toast({
      title: "Room added to cart",
      description: `${entries.length} items have been added to your cart.`,
    });
  }, [toast]);

  const removeItem = useCallback((productId: string, selectedColor?: string, selectedFinish?: string) => {
    setItems(prev => prev.filter(item => !sameLine(item, productId, selectedColor, selectedFinish)));

    toast({
      title: "Removed from cart",
      description: "Item has been removed from your cart.",
    });
  }, [toast]);

  const updateQuantity = useCallback((productId: string, quantity: number, selectedColor?: string, selectedFinish?: string) => {
    if (quantity < 1) return;

    setItems(prev => prev.map(item =>
      sameLine(item, productId, selectedColor, selectedFinish) ? { ...item, quantity } : item
    ));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      addRoomItems,
      removeItem,
      updateQuantity,
      clearCart,
      addMultipleItems,
      totalItems,
      totalPrice,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
