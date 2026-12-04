import { useEffect } from 'react';
import { ArrowRight, BedDouble, GitCompareArrows, MapPin, Users, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatInr } from '../services/stayService';
import type { Property } from '../types/stay';
import { getPropertyPhotoUrl } from '../utils/propertyMedia';
import { StayPhoto } from './StayPhoto';

interface StayComparePanelProps {
  selectedProperties: Property[];
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
}

export function StayComparePanel({
  selectedProperties,
  isOpen,
  onOpen,
  onClose,
  onRemove,
  onClear,
}: StayComparePanelProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (selectedProperties.length === 0) {
    return null;
  }

  const canCompare = selectedProperties.length >= 2;

  return (
    <>
      {/* Sticky Compare Selection Bar */}
      <div
        role="region"
        aria-label="Stay comparison tray"
        className="rounded-[18px] border border-sand bg-ivory-soft p-3.5 shadow-card sm:p-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal">
              <GitCompareArrows
                className="h-4 w-4 text-terracotta"
                aria-hidden="true"
              />
              Compare ({selectedProperties.length}/3):
            </span>
            {selectedProperties.map((item) => (
              <span
                key={item.slug}
                className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-ivory px-2.5 py-1 text-xs font-medium text-charcoal"
              >
                <span className="max-w-[140px] truncate">{item.title}</span>
                <button
                  type="button"
                  onClick={() => onRemove(item.slug)}
                  aria-label={`Remove ${item.title} from comparison`}
                  className="rounded-full p-0.5 text-charcoal-muted transition-colors hover:bg-ivory-muted hover:text-charcoal"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClear}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={!canCompare}
              onClick={onOpen}
              className="btn-terracotta px-4 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {canCompare
                ? `Compare ${selectedProperties.length} stays`
                : 'Select 1 more stay'}
            </button>
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare selected demonstration stays"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/75 p-3 backdrop-blur-sm sm:p-6"
          onClick={onClose}
        >
          <div
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-[18px] border border-sand bg-ivory p-4 shadow-2xl sm:p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-sand pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                  Grounded Catalogue Comparison
                </p>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-charcoal sm:text-3xl">
                  Compare Selected Stays
                </h2>
                <p className="mt-1 text-xs text-charcoal-muted">
                  Comparing verified catalogue attributes and demo INR tariffs side by side.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close comparison view"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sand bg-ivory-soft text-charcoal transition-colors hover:border-charcoal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Desktop & Tablet Side-by-Side Comparison Table */}
            <div className="mt-5 hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-sand align-top">
                    <th className="w-36 pb-4 pr-3 text-xs font-semibold uppercase tracking-wider text-charcoal-muted">
                      Attribute
                    </th>
                    {selectedProperties.map((property) => (
                      <th key={property.slug} className="pb-4 px-2 font-normal">
                        <div className="space-y-2.5 rounded-[14px] border border-sand bg-ivory-soft p-3">
                          <div className="aspect-[16/10] w-full overflow-hidden rounded-[10px]">
                            <StayPhoto
                              src={getPropertyPhotoUrl(property)}
                              artworkVariant={property.artworkVariant}
                              alt={property.title}
                              className="h-full w-full"
                            />
                          </div>
                          <div>
                            <Link
                              to={`/stays/${property.slug}`}
                              onClick={onClose}
                              className="font-display text-lg font-semibold leading-snug text-charcoal hover:text-terracotta-dark"
                            >
                              {property.title}
                            </Link>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand/80 text-xs">
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Location
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 py-3 text-charcoal">
                        {property.neighborhood}, {property.city}, {property.state}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Property type
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 py-3 text-charcoal">
                        {property.category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Nightly demo price
                    </td>
                    {selectedProperties.map((property) => (
                      <td
                        key={property.slug}
                        className="px-2 py-3 text-sm font-semibold tabular-nums text-charcoal"
                      >
                        {formatInr(property.nightlyPriceInr)}{' '}
                        <span className="text-xs font-normal text-charcoal-muted">
                          / night
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Guest capacity
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 py-3 text-charcoal">
                        Up to {property.maxGuests}{' '}
                        {property.maxGuests === 1 ? 'guest' : 'guests'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Bedrooms
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 py-3 text-charcoal">
                        {property.bedrooms}{' '}
                        {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'}
                      </td>
                    ))}
                  </tr>
                  <tr className="align-top">
                    <td className="py-3 pr-3 font-semibold text-charcoal-muted">
                      Amenities
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 py-3">
                        {property.amenities.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {property.amenities.map((amenity) => (
                              <span
                                key={amenity}
                                className="rounded-full border border-sand bg-ivory-soft px-2.5 py-0.5 text-[11px] text-charcoal-soft"
                              >
                                {amenity}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-charcoal-muted">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="pt-4 pr-3 font-semibold text-charcoal-muted">
                      Explore
                    </td>
                    {selectedProperties.map((property) => (
                      <td key={property.slug} className="px-2 pt-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/stays/${property.slug}`}
                            onClick={onClose}
                            className="btn-terracotta px-3.5 py-1.5 text-xs"
                          >
                            View Stay
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => onRemove(property.slug)}
                            className="text-xs font-medium text-charcoal-muted underline hover:text-charcoal"
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Comparison Cards */}
            <div className="mt-5 space-y-4 md:hidden">
              {selectedProperties.map((property) => (
                <div
                  key={property.slug}
                  className="space-y-3 rounded-[16px] border border-sand bg-ivory-soft p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-[12px]">
                      <StayPhoto
                        src={getPropertyPhotoUrl(property)}
                        artworkVariant={property.artworkVariant}
                        alt={property.title}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-terracotta-dark">
                        {property.category}
                      </span>
                      <h3 className="font-display text-lg font-semibold leading-snug text-charcoal">
                        {property.title}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-charcoal-muted">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {property.neighborhood}, {property.city}, {property.state}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-[12px] border border-sand/80 bg-ivory p-2.5 text-xs">
                    <div>
                      <p className="text-[10px] uppercase text-charcoal-muted">
                        Demo Rate
                      </p>
                      <p className="font-semibold tabular-nums text-charcoal">
                        {formatInr(property.nightlyPriceInr)}
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1 text-[10px] uppercase text-charcoal-muted">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        Guests
                      </p>
                      <p className="font-semibold text-charcoal">
                        Up to {property.maxGuests}
                      </p>
                    </div>
                    <div>
                      <p className="flex items-center gap-1 text-[10px] uppercase text-charcoal-muted">
                        <BedDouble className="h-3 w-3" aria-hidden="true" />
                        Rooms
                      </p>
                      <p className="font-semibold text-charcoal">
                        {property.bedrooms}{' '}
                        {property.bedrooms === 1 ? 'bed' : 'beds'}
                      </p>
                    </div>
                  </div>

                  {property.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {property.amenities.map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded-full border border-sand bg-ivory px-2.5 py-0.5 text-[11px] text-charcoal-soft"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => onRemove(property.slug)}
                      className="text-xs font-medium text-charcoal-muted underline"
                    >
                      Remove
                    </button>
                    <Link
                      to={`/stays/${property.slug}`}
                      onClick={onClose}
                      className="btn-terracotta px-4 py-1.5 text-xs"
                    >
                      View Stay
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
