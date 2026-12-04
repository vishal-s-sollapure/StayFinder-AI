import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Heart,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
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
  { label: 'Any minimum', value: '' },
  { label: '₹4,500+ / night', value: '4500' },
  { label: '₹6,000+ / night', value: '6000' },
  { label: '₹8,000+ / night', value: '8000' },
];

const MAX_PRICE_OPTIONS = [
  { label: 'Any maximum', value: '' },
  { label: 'Up to ₹5,000 / night', value: '5000' },
  { label: 'Up to ₹6,000 / night', value: '6000' },
  { label: 'Up to ₹8,500 / night', value: '8500' },
  { label: 'Up to ₹12,000 / night', value: '12000' },
];

const CAPACITY_OPTIONS = [
  { label: 'Any capacity', value: '' },
  { label: '2+ Guests', value: '2' },
  { label: '3+ Guests', value: '3' },
  { label: '4+ Guests', value: '4' },
  { label: '6+ Guests', value: '6' },
];

const RATING_OPTIONS = [
  { label: 'Any rating', value: '' },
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileFiltersOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileFiltersOpen]);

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

  const activeFilterCount =
    (destination ? 1 : 0) +
    (category ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (guests ? 1 : 0) +
    (minRating ? 1 : 0) +
    selectedAmenities.length +
    (savedOnly ? 1 : 0);

  const hasActiveFilters = Boolean(activeFilterCount > 0 || checkIn || checkOut);

  const renderFilterSections = (idPrefix: string) => (
    <div className="space-y-6">
      {/* City Chips */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
          Destination
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {CITY_CHIPS.map((city) => {
            const isSelected =
              (city === 'All' && !destination) ||
              destination.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => updateFilterParam('destination', city)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                  isSelected
                    ? 'bg-charcoal text-[var(--accent-primary-text)]'
                    : 'border border-sand bg-ivory-muted text-charcoal hover:border-sand-dark hover:bg-ivory'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category */}
      <div className="border-t border-sand/60 pt-5">
        <label
          htmlFor={`${idPrefix}-category`}
          className="block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
        >
          Property Category
        </label>
        <select
          id={`${idPrefix}-category`}
          value={category}
          onChange={(e) => updateFilterParam('category', e.target.value)}
          className="input-field mt-2 py-2 text-xs"
        >
          <option value="">All stay styles</option>
          {CATEGORIES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="space-y-3 border-t border-sand/60 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
          Nightly Price Range (INR)
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
          <div>
            <label
              htmlFor={`${idPrefix}-min-price`}
              className="mb-1 block text-[11px] font-medium text-charcoal-muted"
            >
              Minimum
            </label>
            <select
              id={`${idPrefix}-min-price`}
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
          </div>
          <div>
            <label
              htmlFor={`${idPrefix}-max-price`}
              className="mb-1 block text-[11px] font-medium text-charcoal-muted"
            >
              Maximum
            </label>
            <select
              id={`${idPrefix}-max-price`}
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
          </div>
        </div>
        {priceRangeInvalid && (
          <p role="alert" className="text-xs font-medium text-terracotta-dark">
            Minimum nightly price cannot exceed maximum nightly price.
          </p>
        )}
      </div>

      {/* Guests & Rating */}
      <div className="grid grid-cols-1 gap-3 border-t border-sand/60 pt-5 sm:grid-cols-2 lg:grid-cols-1">
        <div>
          <label
            htmlFor={`${idPrefix}-guests`}
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Guest Capacity
          </label>
          <select
            id={`${idPrefix}-guests`}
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
        </div>

        <div>
          <label
            htmlFor={`${idPrefix}-rating`}
            className="mb-1 block text-xs font-semibold uppercase tracking-wider text-charcoal-muted"
          >
            Minimum Rating
          </label>
          <select
            id={`${idPrefix}-rating`}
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
        </div>
      </div>

      {/* Amenities */}
      <div className="border-t border-sand/60 pt-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
          Amenities
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {AMENITY_CHIPS.map((chip) => {
            const active = selectedAmenities.includes(chip.id);
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAmenity(chip.id)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
                  active
                    ? 'bg-sage text-[var(--accent-primary-text)]'
                    : 'border border-sand bg-ivory-muted text-charcoal hover:border-sand-dark hover:bg-ivory'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Saved Only */}
      <div className="border-t border-sand/60 pt-5">
        <button
          type="button"
          aria-pressed={savedOnly}
          onClick={() => updateFilterParam('saved', savedOnly ? '' : 'true')}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta ${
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
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Top Search Summary & Rounded Search */}
      <div className="space-y-5 border-b border-sand/70 pb-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
              Indian Stay Marketplace
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold text-charcoal sm:text-4xl">
              {destination
                ? `Stays in ${destination}`
                : category
                  ? `${category} stays across India`
                  : 'Explore curated stays across India'}
            </h1>
          </div>

          <Link
            to="/assistant"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Ask AI Stay Assistant instead
          </Link>
        </div>

        <SearchBar
          key={`${destination}-${checkIn}-${checkOut}-${guests ?? 2}`}
          initialDestination={destination}
          initialCheckIn={checkIn}
          initialCheckOut={checkOut}
          initialGuests={guests ?? 2}
          compact
        />
      </div>

      {/* Main Split: Desktop Sidebar + Results Grid */}
      <div className="mt-7 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Desktop Filter Sidebar */}
        <aside
          aria-label="Stay filters"
          className="hidden rounded-[18px] border border-sand bg-ivory-soft p-5 shadow-card lg:sticky lg:top-24 lg:col-span-3 lg:block"
        >
          <div className="mb-5 flex items-center justify-between border-b border-sand/60 pb-3.5">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-charcoal">
              <SlidersHorizontal
                className="h-4 w-4 text-terracotta-dark"
                aria-hidden="true"
              />
              Filters
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-dark hover:text-charcoal"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>

          {renderFilterSections('desktop')}
        </aside>

        {/* Right Results Column */}
        <div className="space-y-5 lg:col-span-9">
          {/* Toolbar: Count, Mobile Filters Trigger, Sort */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand/80 bg-ivory-soft px-4 py-3">
            <p className="text-sm text-charcoal-soft">
              Showing{' '}
              <strong className="font-semibold text-charcoal">
                {displayedProperties.length}
              </strong>{' '}
              demonstration{' '}
              {displayedProperties.length === 1 ? 'stay' : 'stays'}
              {checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : ''}
              {nightsCount
                ? ` (${nightsCount} ${nightsCount === 1 ? 'night' : 'nights'})`
                : ''}
              {guests ? ` · ${guests}+ guests` : ''}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-sand bg-ivory px-3.5 py-1.5 text-xs font-semibold text-charcoal transition-colors hover:border-charcoal lg:hidden"
              >
                <SlidersHorizontal
                  className="h-3.5 w-3.5 text-terracotta-dark"
                  aria-hidden="true"
                />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-terracotta px-1.5 text-[10px] font-semibold text-ivory">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <select
                aria-label="Sort stays"
                value={sort}
                onChange={(e) => updateFilterParam('sort', e.target.value)}
                className="input-field w-auto py-1.5 text-xs font-medium"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating_desc">Highest Rated</option>
              </select>
            </div>
          </div>

          <DemoNoticeBanner source={source} compact />

          {wishlistError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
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
              className="flex items-center justify-between gap-3 rounded-2xl border border-terracotta/40 bg-terracotta-light px-4 py-3 text-xs font-medium text-terracotta-dark"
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

          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((item) => (
                <div
                  key={item}
                  className="aspect-[4/3] animate-pulse rounded-2xl border border-sand bg-ivory-soft"
                />
              ))}
            </div>
          ) : displayedProperties.length > 0 ? (
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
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
            <div className="rounded-3xl border border-sand bg-ivory-soft p-10 text-center">
              <p className="font-display text-2xl font-semibold text-charcoal">
                No demonstration stays match those filters
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
                Try broadening your INR price cap, clearing a couple of amenity
                chips, or asking the AI Stay Assistant for suggestions.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-primary text-xs"
                >
                  Reset all filters
                </button>
                <Link to="/assistant" className="btn-secondary text-xs">
                  Explore with AI
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-charcoal/50 backdrop-blur-xs sm:items-center sm:justify-center lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-filters-heading"
            className="max-h-[88vh] w-full overflow-y-auto rounded-t-3xl border border-sand bg-ivory p-5 shadow-card sm:max-w-lg sm:rounded-3xl sm:p-6"
          >
            <div className="mb-5 flex items-center justify-between border-b border-sand pb-3.5">
              <h2
                id="mobile-filters-heading"
                className="font-display text-2xl font-semibold text-charcoal"
              >
                Filter stays
              </h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sand bg-ivory-soft text-charcoal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {renderFilterSections('mobile')}

            <div className="mt-6 flex items-center gap-3 border-t border-sand pt-4">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-secondary flex-1 text-xs"
                >
                  Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="btn-terracotta flex-1 text-xs"
              >
                Show {displayedProperties.length}{' '}
                {displayedProperties.length === 1 ? 'stay' : 'stays'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
