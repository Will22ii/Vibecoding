import { useState, useCallback } from 'react';
import * as wishlistService from '../services/wishlistService';

/**
 * Wishlist state synced with localStorage (UUID string ids).
 * - On mount: load once into Set<string>.
 * - toggle(id): update localStorage and state.
 */
export function useWishlist() {
  const [ids, setIds] = useState(() => new Set(wishlistService.getAll()));

  const has = useCallback((productId) => {
    if (productId === undefined || productId === null) return false;
    return ids.has(String(productId).trim());
  }, [ids]);

  const toggle = useCallback((productId) => {
    const added = wishlistService.toggle(productId);
    setIds(new Set(wishlistService.getAll()));
    return added;
  }, []);

  const remove = useCallback((productId) => {
    wishlistService.remove(productId);
    setIds(new Set(wishlistService.getAll()));
  }, []);

  return { wishlistIds: ids, has, toggle, remove, getAll: wishlistService.getAll };
}
