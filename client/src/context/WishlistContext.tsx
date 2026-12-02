import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export const WISHLIST_STORAGE_KEY = 'stayfinder_ai_wishlist_v1';

export interface WishlistContextValue {
  wishlistSlugs: string[];
  wishlistCount: number;
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string) => boolean;
  removeFromWishlist: (slug: string) => void;
  clearWishlist: () => void;
}

export const WishlistContext = createContext<WishlistContextValue | null>(null);

function readStoredWishlist(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      )
    );
  } catch {
    return [];
  }
}

function writeStoredWishlist(slugs: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Ignore storage quota or private-mode restriction errors
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistSlugs, setWishlistSlugs] = useState<string[]>(() =>
    readStoredWishlist()
  );

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WISHLIST_STORAGE_KEY) {
        setWishlistSlugs(readStoredWishlist());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const isWishlisted = useCallback(
    (slug: string) => wishlistSlugs.includes(slug),
    [wishlistSlugs]
  );

  const toggleWishlist = useCallback((slug: string) => {
    let added = false;
    setWishlistSlugs((prev) => {
      const exists = prev.includes(slug);
      added = !exists;
      const next = exists ? prev.filter((item) => item !== slug) : [...prev, slug];
      writeStoredWishlist(next);
      return next;
    });
    return added;
  }, []);

  const removeFromWishlist = useCallback((slug: string) => {
    setWishlistSlugs((prev) => {
      const next = prev.filter((item) => item !== slug);
      writeStoredWishlist(next);
      return next;
    });
  }, []);

  const clearWishlist = useCallback(() => {
    setWishlistSlugs([]);
    writeStoredWishlist([]);
  }, []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistSlugs,
      wishlistCount: wishlistSlugs.length,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
    }),
    [wishlistSlugs, isWishlisted, toggleWishlist, removeFromWishlist, clearWishlist]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}
