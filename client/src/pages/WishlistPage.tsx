import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cloud,
  Heart,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
import { useAuth } from '../hooks/useAuth';
import { useProperties } from '../hooks/useProperties';
import { useWishlist } from '../hooks/useWishlist';

export function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const {
    wishlistSlugs,
    cloudItems,
    wishlistCount,
    isLoading: wishlistLoading,
    isSyncing,
    error: wishlistError,
    syncNotice,
    hasPendingGuestSync,
    clearWishlist,
    retrySync,
    dismissError,
  } = useWishlist();

  const { properties, loading: propertiesLoading, source } = useProperties({
    sort: 'featured',
  });

  // Prefer cloud-fetched Property payloads when authenticated, falling back to
  // catalog matches for guest items or unsynced local preserves.
  const cloudBySlug = new Map(
    cloudItems.map((item) => [item.slug, item.property])
  );
  const catalogBySlug = new Map(properties.map((p) => [p.slug, p]));

  const savedProperties = wishlistSlugs
    .map((slug) => cloudBySlug.get(slug) ?? catalogBySlug.get(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const loading = wishlistLoading || (propertiesLoading && cloudItems.length === 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
            {isAuthenticated ? 'Synced Account Wishlist' : 'Saved Demo Collection'}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Your saved stays ({wishlistCount})
          </h1>
          <p className="mt-2 max-w-xl text-sm text-charcoal-soft">
            {isAuthenticated
              ? 'Persisted to your StayFinder AI account via Supabase Row Level Security.'
              : 'Saved in this browser. Sign in or create an account to sync these stays across devices.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isAuthenticated && (
            <Link to="/login" className="btn-secondary text-xs">
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              Sign in to sync
            </Link>
          )}
          {wishlistCount > 0 && (
            <button
              type="button"
              onClick={() => {
                void clearWishlist();
              }}
              className="btn-secondary text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear wishlist
            </button>
          )}
          <Link to="/search" className="btn-primary text-xs">
            Explore more stays
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {syncNotice && (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 rounded-2xl border border-sage/40 bg-sage-light px-4 py-3 text-xs font-medium text-sage-dark"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{syncNotice}</span>
        </div>
      )}

      {wishlistError && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {wishlistError}
          </span>
          <div className="flex items-center gap-3">
            {hasPendingGuestSync && (
              <button
                type="button"
                onClick={() => {
                  void retrySync();
                }}
                className="inline-flex items-center gap-1 font-semibold underline hover:text-charcoal"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry sync
              </button>
            )}
            <button
              type="button"
              onClick={dismissError}
              className="underline hover:text-charcoal"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className="mt-6">
        <DemoNoticeBanner source={source} compact />
      </div>

      {loading || isSyncing ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-96 animate-pulse rounded-3xl border border-sand bg-ivory-soft"
            />
          ))}
        </div>
      ) : savedProperties.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-sand bg-ivory-soft p-10 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sand bg-ivory text-terracotta-dark">
            <Heart className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-semibold text-charcoal">
            No saved stays yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
            Tap the heart icon on any demonstration stay card or detail page to
            shortlist it here for side-by-side comparison.
          </p>
          <Link to="/search" className="btn-primary mt-6">
            Browse demonstration stays
          </Link>
        </div>
      )}
    </div>
  );
}
