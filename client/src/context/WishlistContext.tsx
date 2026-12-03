import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '../hooks/useAuth';
import { ApiHttpError } from '../services/apiClient';
import {
  addCloudWishlistItem,
  fetchCloudWishlist,
  removeCloudWishlistItem,
  syncCloudWishlist,
  type CloudWishlistItem,
} from '../services/wishlistService';

export const WISHLIST_STORAGE_KEY = 'stayfinder_ai_wishlist_v1';
const WISHLIST_SYNC_PING_KEY = 'stayfinder_ai_wishlist_sync_ping';

export interface WishlistContextValue {
  wishlistSlugs: string[];
  cloudItems: CloudWishlistItem[];
  wishlistCount: number;
  isLoading: boolean;
  isSyncing: boolean;
  error: string;
  syncNotice: string;
  hasPendingGuestSync: boolean;
  isWishlisted: (slug: string) => boolean;
  toggleWishlist: (slug: string) => Promise<boolean>;
  removeFromWishlist: (slug: string) => Promise<void>;
  clearWishlist: () => Promise<void>;
  retrySync: () => Promise<void>;
  dismissError: () => void;
}

export const WishlistContext = createContext<WishlistContextValue | null>(null);

export function readStoredGuestWishlist(): string[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (item): item is string =>
            typeof item === 'string' && item.trim().length > 0
        )
      )
    );
  } catch {
    return [];
  }
}

export function writeStoredGuestWishlist(slugs: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    if (slugs.length === 0) {
      window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
    } else {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(slugs));
    }
  } catch {
    // Ignore storage quota or private-mode restriction errors
  }
}

function broadcastCloudWishlistChange(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WISHLIST_SYNC_PING_KEY, String(Date.now()));
  } catch {
    // Ignore storage restriction errors
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading: authLoading, session, user } = useAuth();
  const accessToken = session?.accessToken;
  const activeUserId = user?.id ?? null;

  const [guestSlugs, setGuestSlugs] = useState<string[]>(() =>
    readStoredGuestWishlist()
  );
  const [cloudItems, setCloudItems] = useState<CloudWishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [syncNotice, setSyncNotice] = useState<string>('');

  const syncedUserRef = useRef<string | null>(null);

  const loadOrSyncAuthenticatedWishlist = useCallback(
    async (token: string) => {
      const pendingGuest = readStoredGuestWishlist();
      setError('');
      setSyncNotice('');

      if (pendingGuest.length > 0) {
        setIsSyncing(true);
        setIsLoading(true);
        try {
          const result = await syncCloudWishlist(token, pendingGuest);
          // Clear guest localStorage ONLY after confirmed cloud sync success
          writeStoredGuestWishlist([]);
          setGuestSlugs([]);
          setCloudItems(result.items);
          broadcastCloudWishlistChange();

          if (result.addedCount > 0) {
            setSyncNotice(
              `Synced ${result.addedCount} saved ${
                result.addedCount === 1 ? 'stay' : 'stays'
              } from this browser into your account.`
            );
          }
        } catch (err) {
          // Preserve guest localStorage data when sync fails
          setGuestSlugs(pendingGuest);
          setError(
            err instanceof ApiHttpError
              ? `Could not sync guest wishlist (${err.message}). Your local saves are preserved.`
              : 'Could not reach the server to sync your saved stays. Your local saves are preserved.'
          );

          try {
            const existing = await fetchCloudWishlist(token);
            setCloudItems(existing);
          } catch {
            // Keep existing cloudItems state
          }
        } finally {
          setIsSyncing(false);
          setIsLoading(false);
        }
        return;
      }

      setIsLoading(true);
      try {
        const items = await fetchCloudWishlist(token);
        setCloudItems(items);
      } catch (err) {
        setError(
          err instanceof ApiHttpError
            ? err.message
            : 'Unable to load your saved stays right now.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // React to auth transitions (guest -> authenticated -> logout)
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated || !accessToken || !activeUserId) {
      syncedUserRef.current = null;
      setCloudItems([]);
      setIsLoading(false);
      setIsSyncing(false);
      setError('');
      setSyncNotice('');
      setGuestSlugs(readStoredGuestWishlist());
      return;
    }

    if (syncedUserRef.current !== activeUserId) {
      syncedUserRef.current = activeUserId;
      void loadOrSyncAuthenticatedWishlist(accessToken);
    }
  }, [
    authLoading,
    isAuthenticated,
    accessToken,
    activeUserId,
    loadOrSyncAuthenticatedWishlist,
  ]);

  // Cross-tab synchronization for both guest and authenticated sessions
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === WISHLIST_STORAGE_KEY && !isAuthenticated) {
        setGuestSlugs(readStoredGuestWishlist());
      } else if (
        event.key === WISHLIST_SYNC_PING_KEY &&
        isAuthenticated &&
        accessToken
      ) {
        void fetchCloudWishlist(accessToken)
          .then((items) => setCloudItems(items))
          .catch(() => {
            // Ignore transient background refresh failure
          });
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [isAuthenticated, accessToken]);

  const wishlistSlugs = useMemo(() => {
    if (!isAuthenticated) {
      return guestSlugs;
    }
    return Array.from(
      new Set([...cloudItems.map((item) => item.slug), ...guestSlugs])
    );
  }, [isAuthenticated, cloudItems, guestSlugs]);

  const isWishlisted = useCallback(
    (slug: string) => wishlistSlugs.includes(slug),
    [wishlistSlugs]
  );

  const removeFromWishlist = useCallback(
    async (slug: string): Promise<void> => {
      setError('');

      if (!isAuthenticated || !accessToken) {
        setGuestSlugs((prev) => {
          const next = prev.filter((item) => item !== slug);
          writeStoredGuestWishlist(next);
          return next;
        });
        return;
      }

      const existingCloud = cloudItems.find((item) => item.slug === slug);
      if (!existingCloud) {
        // Remove from preserved local guest list if sync hadn't completed
        setGuestSlugs((prev) => {
          const next = prev.filter((item) => item !== slug);
          writeStoredGuestWishlist(next);
          return next;
        });
        return;
      }

      try {
        await removeCloudWishlistItem(accessToken, existingCloud.propertyId);
        setCloudItems((prev) =>
          prev.filter((item) => item.propertyId !== existingCloud.propertyId)
        );
        broadcastCloudWishlistChange();
      } catch (err) {
        if (err instanceof ApiHttpError && err.status === 404) {
          setCloudItems((prev) =>
            prev.filter((item) => item.propertyId !== existingCloud.propertyId)
          );
          return;
        }
        setError(
          err instanceof ApiHttpError
            ? err.message
            : 'Unable to remove stay from your saved list.'
        );
      }
    },
    [isAuthenticated, accessToken, cloudItems]
  );

  const toggleWishlist = useCallback(
    async (slug: string): Promise<boolean> => {
      setError('');

      if (!isAuthenticated || !accessToken) {
        let added = false;
        setGuestSlugs((prev) => {
          const exists = prev.includes(slug);
          added = !exists;
          const next = exists
            ? prev.filter((item) => item !== slug)
            : [...prev, slug];
          writeStoredGuestWishlist(next);
          return next;
        });
        return added;
      }

      if (wishlistSlugs.includes(slug)) {
        await removeFromWishlist(slug);
        return false;
      }

      try {
        const created = await addCloudWishlistItem(accessToken, { slug });
        setCloudItems((prev) => {
          if (prev.some((item) => item.propertyId === created.propertyId)) {
            return prev;
          }
          return [created, ...prev];
        });
        broadcastCloudWishlistChange();
        return true;
      } catch (err) {
        if (err instanceof ApiHttpError && err.status === 409) {
          const refreshed = await fetchCloudWishlist(accessToken);
          setCloudItems(refreshed);
          return true;
        }
        setError(
          err instanceof ApiHttpError
            ? err.message
            : 'Unable to save stay to your wishlist.'
        );
        return false;
      }
    },
    [isAuthenticated, accessToken, wishlistSlugs, removeFromWishlist]
  );

  const clearWishlist = useCallback(async (): Promise<void> => {
    setError('');

    if (!isAuthenticated || !accessToken) {
      setGuestSlugs([]);
      writeStoredGuestWishlist([]);
      return;
    }

    try {
      await Promise.all(
        cloudItems.map((item) =>
          removeCloudWishlistItem(accessToken, item.propertyId)
        )
      );
      setCloudItems([]);
      setGuestSlugs([]);
      writeStoredGuestWishlist([]);
      broadcastCloudWishlistChange();
    } catch (err) {
      setError(
        err instanceof ApiHttpError
          ? err.message
          : 'Unable to clear your saved stays right now.'
      );
    }
  }, [isAuthenticated, accessToken, cloudItems]);

  const retrySync = useCallback(async () => {
    if (!isAuthenticated || !accessToken) return;
    await loadOrSyncAuthenticatedWishlist(accessToken);
  }, [isAuthenticated, accessToken, loadOrSyncAuthenticatedWishlist]);

  const dismissError = useCallback(() => setError(''), []);

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishlistSlugs,
      cloudItems,
      wishlistCount: wishlistSlugs.length,
      isLoading,
      isSyncing,
      error,
      syncNotice,
      hasPendingGuestSync: isAuthenticated && guestSlugs.length > 0,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      retrySync,
      dismissError,
    }),
    [
      wishlistSlugs,
      cloudItems,
      isLoading,
      isSyncing,
      error,
      syncNotice,
      isAuthenticated,
      guestSlugs.length,
      isWishlisted,
      toggleWishlist,
      removeFromWishlist,
      clearWishlist,
      retrySync,
      dismissError,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}
