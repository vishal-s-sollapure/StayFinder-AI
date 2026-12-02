import { Heart, Trash2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
import { useProperties } from '../hooks/useProperties';
import { useWishlist } from '../hooks/useWishlist';

export function WishlistPage() {
  const { wishlistSlugs, wishlistCount, clearWishlist } = useWishlist();
  const { properties, loading, source } = useProperties({ sort: 'featured' });

  const savedProperties = properties.filter((property) =>
    wishlistSlugs.includes(property.slug)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
            Saved Demo Collection
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
            Your saved stays ({wishlistCount})
          </h1>
          <p className="mt-2 max-w-xl text-sm text-charcoal-soft">
            Stays bookmarked in your browser&apos;s local storage so you can
            compare tariffs and details across visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {wishlistCount > 0 && (
            <button
              type="button"
              onClick={clearWishlist}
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

      <div className="mt-6">
        <DemoNoticeBanner source={source} compact />
      </div>

      {loading ? (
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
