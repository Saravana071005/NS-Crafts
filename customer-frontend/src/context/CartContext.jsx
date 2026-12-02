import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { extractErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'nscb_guest_cart_v1';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [pricingConfig, setPricingConfig] = useState({
    deliveryCharge: 60,
    freeDeliveryThreshold: 999,
  });
  const [loading, setLoading] = useState(false);

  // Fetch delivery charge config cleanly from backend
  useEffect(() => {
    api
      .get('/payments/config')
      .then(({ data }) => {
        setPricingConfig({
          deliveryCharge: Number(data.deliveryCharge ?? 60),
          freeDeliveryThreshold: Number(data.freeDeliveryThreshold ?? 999),
        });
      })
      .catch(() => {});
  }, []);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setItems(readGuestCart());
      return;
    }

    setLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const mergePayload = guestItems.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        }));
        const { data } = await api.post('/cart/merge', { items: mergePayload });
        localStorage.removeItem(GUEST_CART_KEY);
        setItems(data.items || []);
      } else {
        const { data } = await api.get('/cart');
        setItems(data.items || []);
      }
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addItem = async (product, quantity = 1) => {
    if (!product || !product.isAvailable || product.stock <= 0) {
      toast.error('This handmade bloom is currently out of stock.');
      return false;
    }

    const qty = Math.max(1, Math.floor(Number(quantity) || 1));

    if (!isAuthenticated) {
      const current = readGuestCart();
      const idx = current.findIndex((i) => i.product._id === product._id);
      const nextQty = (idx >= 0 ? current[idx].quantity : 0) + qty;
      if (nextQty > product.stock) {
        toast.error(`Only ${product.stock} unit(s) available in stock.`);
        return false;
      }

      const snapshot = {
        _id: product._id,
        productId: product.productId,
        name: product.name,
        price: product.price,
        images: product.images,
        stock: product.stock,
        isAvailable: product.isAvailable,
        category: product.category,
      };

      if (idx >= 0) {
        current[idx] = { product: snapshot, quantity: nextQty, lineTotal: snapshot.price * nextQty };
      } else {
        current.push({ product: snapshot, quantity: nextQty, lineTotal: snapshot.price * nextQty });
      }
      writeGuestCart(current);
      setItems([...current]);
      toast.success(`Added "${product.name}" to your basket!`);
      return true;
    }

    try {
      const { data } = await api.post('/cart/items', { productId: product._id, quantity: qty });
      setItems(data.items || []);
      toast.success(`Added "${product.name}" to your basket!`);
      return true;
    } catch (error) {
      toast.error(extractErrorMessage(error));
      return false;
    }
  };

  const updateQuantity = async (productMongoId, quantity) => {
    const qty = Math.floor(Number(quantity));
    if (!isAuthenticated) {
      const current = readGuestCart();
      const idx = current.findIndex((i) => i.product._id === productMongoId);
      if (idx === -1) return;

      if (qty <= 0) {
        const next = current.filter((i) => i.product._id !== productMongoId);
        writeGuestCart(next);
        setItems(next);
        return;
      }

      const maxStock = current[idx].product.stock;
      if (qty > maxStock) {
        toast.error(`Only ${maxStock} available in stock.`);
        return;
      }
      current[idx].quantity = qty;
      current[idx].lineTotal = current[idx].product.price * qty;
      writeGuestCart(current);
      setItems([...current]);
      return;
    }

    try {
      const { data } = await api.put(`/cart/items/${productMongoId}`, { quantity: qty });
      setItems(data.items || []);
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const removeItem = async (productMongoId) => {
    if (!isAuthenticated) {
      const next = readGuestCart().filter((i) => i.product._id !== productMongoId);
      writeGuestCart(next);
      setItems(next);
      toast.success('Removed from basket.');
      return;
    }

    try {
      const { data } = await api.delete(`/cart/items/${productMongoId}`);
      setItems(data.items || []);
      toast.success('Removed from basket.');
    } catch (error) {
      toast.error(extractErrorMessage(error));
    }
  };

  const clearCart = async () => {
    if (!isAuthenticated) {
      localStorage.removeItem(GUEST_CART_KEY);
      setItems([]);
      return;
    }
    try {
      await api.delete('/cart');
      setItems([]);
    } catch {
      // ignore
    }
  };

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const deliveryCharges =
    subtotal === 0 ||
    (pricingConfig.freeDeliveryThreshold > 0 && subtotal >= pricingConfig.freeDeliveryThreshold)
      ? 0
      : pricingConfig.deliveryCharge;
  const totalAmount = subtotal + deliveryCharges;

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        deliveryCharges,
        totalAmount,
        freeDeliveryThreshold: pricingConfig.freeDeliveryThreshold,
        loading,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
