import { useMemo } from 'react';
import {
  AlertCircle,
  Heart,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
import { SearchBar } from '../components/SearchBar';
import { useProperties } from '../hooks/useProperties';
import { useWishlist } from '../hooks/useWishlist';
import type { PropertyCategory, PropertySortOption } from '../types/stay';
import { calculateNightsBetween } from '../utils/pricing';

const CITY_CHIPS = [
  'All',
  'Bengaluru',
  'Coorg',
  'Goa',
  'Mysuru',
  'Mumbai',
  'Jaipur',
];

const CATEGORIES: PropertyCategory[] = [
  'Heritage Haveli',
  'Estate Cottage',
  'Coastal Villa',
  'Boutique Loft',
  'Garden Retreat',
  'Sea-View Studio',
];

const MIN_PRICE_OPTIONS = [
  { label: 'Min price: Any', value: '' },
  { label: '₹4,500+ / night', value: '4500' },
  { label: '₹6,000+ / night', value: '6000' },
  { label: '₹8,000+ / night', value: '8000' },
];

const MAX_PRICE_OPTIONS = [
  { label: 'Max price: Any', value: '' },
  { label: 'Up to ₹6,000 / night', value: '6000' },
  { label: 'Up to ₹8,500 / night', value: '8500' },
  { label: 'Up to ₹12,000 / night', value: '12000' },
];

const CAPACITY_OPTIONS = [
  { label: 'Capacity: Any', value: '' },
  { label: '2+ Guests', value: '2' },
  { label: '3+ Guests', value: '3' },
  { label: '4+ Guests', value: '4' },
  { label: '6+ Guests', value: '6' },
];

const RATING_OPTIONS = [
  { label: 'Rating: Any', value: '' },
  { label: '4.85+ ★', value: '4.85' },
  { label: '4.90+ ★', value: '4.9' },
];

const AMENITY_CHIPS = [
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'ac', label: 'Air Conditioning' },
  { id: 'outdoor', label: 'Balcony / Outdoor' },
  { id: 'breakfast', label: 'Coffee / Breakfast' },
  { id: 'parking', label: 'Parking / EV' },
];

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    wishlistSlugs,
    wishlistCount,
    isWishlisted,
    error: wishlistError,
    dismissError: dismissWishlistError,
  } = useWishlist();

  const destination = searchParams.get('destination') ?? '';
  const checkIn = searchParams.get('checkIn') ?? '';
  const checkOut = searchParams.get('checkOut') ?? '';
  const guestsParam = Number(searchParams.get('guests') ?? '0');
  const guests =
    Number.isFinite(guestsParam) && guestsParam > 0 ? guestsParam : undefined;
  const category = (searchParams.get('category') ?? '') as
    | PropertyCategory
    | '';
  const minPriceParam = Number(searchParams.get('minPrice') ?? '0');
  const minPrice =
    Number.isFinite(minPriceParam) && minPriceParam > 0
      ? minPriceParam
      : undefined;
  const maxPriceParam = Number(searchParams.get('maxPrice') ?? '0');
  const maxPrice =
    Number.isFinite(maxPriceParam) && maxPriceParam > 0
      ? maxPriceParam
      : undefined;
  const minRatingParam = Number(searchParams.get('minRating') ?? '0');
  const minRating =
    Number.isFinite(minRatingParam) && minRatingParam > 0
      ? minRatingParam
      : undefined;
  const amenitiesParam = searchParams.get('amenities') ?? '';
  const selectedAmenities = useMemo(
    () =>
      amenitiesParam
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    [amenitiesParam]
  );
  const savedOnly = searchParams.get('saved') === 'true';
  const sort =
    (searchParams.get('sort') as PropertySortOption | null) ?? 'featured';

  const priceRangeInvalid =
    minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice;

  const queryParams = useMemo(
    () => ({
      destination: destination || undefined,
      guests,
      category: category || undefined,
      minPrice: priceRangeInvalid ? undefined : minPrice,
      maxPrice: priceRangeInvalid ? undefined : maxPrice,
      minRating,
      amenities: selectedAmenities,
      sort,
    }),
    [
      destination,
      guests,
      category,
      minPrice,
      maxPrice,
      minRating,
      selectedAmenities,
      sort,
      priceRangeInvalid,
    ]
  );

  const { properties, loading, source, error } = useProperties(queryParams);

  const displayedProperties = useMemo(() => {
    if (!savedOnly) return properties;
    return properties.filter((property) => isWishlisted(property.slug));
  }, [properties, savedOnly, isWishlisted, wishlistSlugs]);

  const nightsCount = useMemo(
    () => calculateNightsBetween(checkIn, checkOut),
    [checkIn, checkOut]
  );

  const updateFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const toggleAmenity = (amenityId: string) => {
    const next = new URLSearchParams(searchParams);
    const updated = selectedAmenities.includes(amenityId)
      ? selectedAmenities.filter((item) => item !== amenityId)
      : [...selectedAmenities, amenityId];

    if (updated.length === 0) {
      next.delete('amenities');
    } else {
      next.set('amenities', updated.join(','));
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters = Boolean(
    destination ||
      guests ||
      category ||
      minPrice ||
      maxPrice ||
      minRating ||
      selectedAmenities.length > 0 ||
      savedOnly ||
      checkIn ||
      checkOut
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
          Demo Stay Explorer
        </p>
        <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          {destination
            ? `Stays in ${destination}`
            : 'Explore stays across India'}
        </h1>
        <p className="max-w-2xl text-sm text-charcoal-soft">
          Search and filter seeded demonstration stays by destination, dates,
          capacity, price range, stay style, rating, and amenities.
        </p>
      </div>

      <div className="mt-6">
        <SearchBar
          key={`${destination}-${checkIn}-${checkOut}-${guests ?? 2}`}
          initialDestination={destination}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
          initialGuests={guests ?? 2}
          compact
        />
      </div>

      {/* Filter Panel */}
      <div className="mt-6 space-y-4 rounded-3xl border border-sand bg-ivory-soft p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              City
            </span>
            {CITY_CHIPS.map((city) => {
              const isSelected =
                (city === 'All' && !destination) ||
                destination.toLowerCase() === city.toLowerCase();

              return (
                <button
                  key={city}
                  type="button"
                  onClick={() => updateFilterParam('destination', city)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                    isSelected
                      ? 'bg-charcoal text-ivory'
                      : 'border border-sand bg-ivory text-charcoal-soft hover:border-charcoal hover:text-charcoal'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-pressed={savedOnly}
            onClick={() =>
              updateFilterParam('saved', savedOnly ? '' : 'true')
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
              savedOnly
                ? 'border-terracotta bg-terracotta-light text-terracotta-dark'
                : 'border-sand bg-ivory text-charcoal-soft hover:border-charcoal hover:text-charcoal'
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                savedOnly ? 'fill-terracotta text-terracotta' : ''
              }`}
              aria-hidden="true"
            />
            Saved only ({wishlistCount})
          </button>
        </div>

        {/* Select Filters */}
        <div className="grid gap-3 border-t border-sand/60 pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <select
            aria-label="Filter by stay style"
            value={category}
            onChange={(e) => updateFilterParam('category', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="">All stay styles</option>
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by minimum nightly price"
            value={minPrice ? String(minPrice) : ''}
            onChange={(e) => updateFilterParam('minPrice', e.target.value)}
            className="input-field py-2 text-xs"
          >
            {MIN_PRICE_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by maximum nightly price"
            value={maxPrice ? String(maxPrice) : ''}
            onChange={(e) => updateFilterParam('maxPrice', e.target.value)}
            className="input-field py-2 text-xs"
          >
            {MAX_PRICE_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by guest capacity"
            value={guests ? String(guests) : ''}
            onChange={(e) => updateFilterParam('guests', e.target.value)}
            className="input-field py-2 text-xs"
          >
            {CAPACITY_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by minimum rating"
            value={minRating ? String(minRating) : ''}
            onChange={(e) => updateFilterParam('minRating', e.target.value)}
            className="input-field py-2 text-xs"
          >
            {RATING_OPTIONS.map((opt) => (
              <option key={opt.label} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort stays"
            value={sort}
            onChange={(e) => updateFilterParam('sort', e.target.value)}
            className="input-field py-2 text-xs"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating_desc">Highest Rated</option>
          </select>
        </div>

        {/* Amenity Multi-Select Chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-sand/60 pt-3.5">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
            Amenities
          </span>
          {AMENITY_CHIPS.map((chip) => {
            const active = selectedAmenities.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAmenity(chip.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                  active
                    ? 'bg-sage-dark text-ivory'
                    : 'border border-sand bg-ivory text-charcoal-soft hover:border-charcoal hover:text-charcoal'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {priceRangeInvalid && (
          <p
            role="alert"
            className="text-xs font-medium text-terracotta-dark"
          >
            Minimum nightly price cannot exceed maximum nightly price. Adjust
            your price range to apply both bounds.
          </p>
        )}
      </div>

      <div className="mt-5">
        <DemoNoticeBanner source={source} compact />
      </div>

      {wishlistError && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
        >
          <span>{wishlistError}</span>
          <button
            type="button"
            onClick={dismissWishlistError}
            className="underline hover:text-charcoal"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={resetAllFilters}
            className="underline hover:text-charcoal"
          >
            Reset
          </button>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-charcoal-soft">
          Showing{' '}
          <strong className="font-semibold text-charcoal">
            {displayedProperties.length}
          </strong>{' '}
          demonstration {displayedProperties.length === 1 ? 'stay' : 'stays'}
          {checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : ''}
          {nightsCount ? ` (${nightsCount} ${nightsCount === 1 ? 'night' : 'nights'})` : ''}
          {guests ? ` · ${guests}+ guests` : ''}
        </p>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset all filters
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-96 animate-pulse rounded-3xl border border-sand bg-ivory-soft"
            />
          ))}
        </div>
      ) : displayedProperties.length > 0 ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              searchContext={{ checkIn, checkOut, guests }}
              nightsCount={nightsCount}
            />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-sand bg-ivory-soft p-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-charcoal">
            {savedOnly
              ? 'No saved stays match those filters'
              : 'No demonstration stays match those filters'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
            {savedOnly
              ? 'Try turning off the Saved only filter or bookmarking more demonstration stays.'
              : 'Try clearing your price range, amenity filters, or rating threshold to view all six Indian regions.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="btn-primary mt-6"
          >
            Reset all filters
          </button>
        </div>
      )}
    </div>
  );
}
