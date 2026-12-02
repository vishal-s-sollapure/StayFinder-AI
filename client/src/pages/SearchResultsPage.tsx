import { useMemo } from 'react';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DemoNoticeBanner } from '../components/DemoNoticeBanner';
import { PropertyCard } from '../components/PropertyCard';
import { SearchBar } from '../components/SearchBar';
import { useProperties } from '../hooks/useProperties';
import type { PropertyCategory, PropertySortOption } from '../types/stay';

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

const BUDGET_OPTIONS = [
  { label: 'Any budget', value: '' },
  { label: 'Up to ₹6,000 / night', value: '6000' },
  { label: 'Up to ₹8,500 / night', value: '8500' },
  { label: 'Up to ₹12,000 / night', value: '12000' },
];

export function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const destination = searchParams.get('destination') ?? '';
  const checkIn = searchParams.get('checkIn') ?? '';
  const checkOut = searchParams.get('checkOut') ?? '';
  const guestsParam = Number(searchParams.get('guests') ?? '0');
  const guests = Number.isFinite(guestsParam) && guestsParam > 0 ? guestsParam : undefined;
  const category = (searchParams.get('category') ?? '') as PropertyCategory | '';
  const maxPriceParam = Number(searchParams.get('maxPrice') ?? '0');
  const maxPrice =
    Number.isFinite(maxPriceParam) && maxPriceParam > 0 ? maxPriceParam : undefined;
  const sort = (searchParams.get('sort') as PropertySortOption | null) ?? 'featured';

  const queryParams = useMemo(
    () => ({
      destination: destination || undefined,
      guests,
      category: category || undefined,
      maxPrice,
      sort,
    }),
    [destination, guests, category, maxPrice, sort]
  );

  const { properties, loading, source } = useProperties(queryParams);

  const updateFilterParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'All') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchParams(new URLSearchParams());
  };

  const hasActiveFilters = Boolean(
    destination || guests || category || maxPrice || checkIn || checkOut
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
          Demo Stay Explorer
        </p>
        <h1 className="font-display text-3xl font-semibold text-charcoal sm:text-4xl">
          {destination ? `Stays in ${destination}` : 'Explore stays across India'}
        </h1>
        <p className="max-w-2xl text-sm text-charcoal-soft">
          Filter seeded demonstration stays by destination, guest capacity,
          architectural style, and nightly INR tariff.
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

      {/* Filter Bar */}
      <div className="mt-6 rounded-3xl border border-sand bg-ivory-soft p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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

          <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:items-center">
            <select
              aria-label="Filter by stay category"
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
              aria-label="Filter by maximum nightly price"
              value={maxPrice ? String(maxPrice) : ''}
              onChange={(e) => updateFilterParam('maxPrice', e.target.value)}
              className="input-field py-2 text-xs"
            >
              {BUDGET_OPTIONS.map((opt) => (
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
        </div>
      </div>

      <div className="mt-5">
        <DemoNoticeBanner source={source} compact />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-charcoal-soft">
          Showing{' '}
          <strong className="font-semibold text-charcoal">
            {properties.length}
          </strong>{' '}
          demonstration {properties.length === 1 ? 'stay' : 'stays'}
          {checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : ''}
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
      ) : properties.length > 0 ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-3xl border border-sand bg-ivory-soft p-10 text-center">
          <h2 className="font-display text-2xl font-semibold text-charcoal">
            No demonstration stays match those filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-charcoal-soft">
            Try clearing your budget cap, switching stay styles, or exploring
            all six Indian demonstration destinations.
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
