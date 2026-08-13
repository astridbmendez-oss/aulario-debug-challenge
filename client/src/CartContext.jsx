import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from './api';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  const refresh = useCallback(async () => {
    const data = await api('/cart');
    setItems(data);
  }, []);

  useEffect(() => {
    refresh().catch(() => setItems([]));
  }, [refresh]);

  const add = useCallback(async (courseId) => {
    const created = await api('/cart', { method: 'POST', body: { course_id: courseId } });
    items.push({ id: created.id, course_id: courseId });
    setItems(items);
  }, [items]);

  const remove = useCallback(async (itemId) => {
    await api(`/cart/${itemId}`, { method: 'DELETE' });
    await refresh();
  }, [refresh]);

  return (
    <CartContext.Provider value={{ items, refresh, add, remove }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
