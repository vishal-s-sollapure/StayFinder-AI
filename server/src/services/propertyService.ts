import { DEMO_PROPERTIES } from '../data/demoData';
import type { Property, PropertyQueryFilters } from '../types/api';

const AMENITY_FILTER_KEYWORDS: Record<string, string[]> = {
  wifi: ['wi-fi', 'wifi'],
  workspace: ['workspace', 'desk', 'work table'],
  kitchen: ['kitchen', 'kitchenette'],
  ac: ['air conditioning'],
  outdoor: [
    'outdoor',
    'balcony',
    'balconies',
    'terrace',
    'deck',
    'lawn',
    'courtyard',
    'veranda',
    'sit-out',
    'trails',
  ],
  breakfast: ['breakfast', 'coffee', 'espresso', 'pour-over', 'tea'],
  parking: ['parking', 'ev charging'],
};

function matchesAmenityFilter(
  propertyAmenities: string[],
  requestedAmenity: string
): boolean {
  const token = requestedAmenity.trim().toLowerCase();
  if (!token) return true;

  const keywords = AMENITY_FILTER_KEYWORDS[token] ?? [token];
  const normalizedAmenities = propertyAmenities.map((item) => item.toLowerCase());

  return normalizedAmenities.some((amenity) =>
    keywords.some((keyword) => amenity.includes(keyword))
  );
}

export function listProperties(filters: PropertyQueryFilters = {}): Property[] {
  const normalizedDestination = filters.destination?.trim().toLowerCase();
  const normalizedSearch = filters.q?.trim().toLowerCase();

  let results = DEMO_PROPERTIES.filter((property) => {
    if (normalizedDestination && normalizedDestination !== 'all') {
      const matchesCity =
        property.destinationSlug.toLowerCase() === normalizedDestination ||
        property.city.toLowerCase().includes(normalizedDestination) ||
        property.neighborhood.toLowerCase().includes(normalizedDestination) ||
        property.state.toLowerCase().includes(normalizedDestination);
      if (!matchesCity) {
        return false;
      }
    }

    if (typeof filters.guests === 'number' && property.maxGuests < filters.guests) {
      return false;
    }

    if (filters.category && property.category !== filters.category) {
      return false;
    }

    if (
      typeof filters.minPrice === 'number' &&
      property.nightlyPriceInr < filters.minPrice
    ) {
      return false;
    }

    if (
      typeof filters.maxPrice === 'number' &&
      property.nightlyPriceInr > filters.maxPrice
    ) {
      return false;
    }

    if (
      typeof filters.minRating === 'number' &&
      property.rating < filters.minRating
    ) {
      return false;
    }

    if (filters.amenities && filters.amenities.length > 0) {
      const hasAllRequested = filters.amenities.every((requested) =>
        matchesAmenityFilter(property.amenities, requested)
      );
      if (!hasAllRequested) {
        return false;
      }
    }

    if (typeof filters.featured === 'boolean' && property.featured !== filters.featured) {
      return false;
    }

    if (normalizedSearch) {
      const searchableText = [
        property.title,
        property.subtitle,
        property.city,
        property.neighborhood,
        property.state,
        property.category,
        ...property.vibeTags,
        ...property.amenities,
      ]
        .join(' ')
        .toLowerCase();

      if (!searchableText.includes(normalizedSearch)) {
        return false;
      }
    }

    return true;
  });

  switch (filters.sort) {
    case 'price_asc':
      results = [...results].sort((a, b) => a.nightlyPriceInr - b.nightlyPriceInr);
      break;
    case 'price_desc':
      results = [...results].sort((a, b) => b.nightlyPriceInr - a.nightlyPriceInr);
      break;
    case 'rating_desc':
      results = [...results].sort((a, b) => b.rating - a.rating);
      break;
    case 'featured':
    default:
      results = [...results].sort((a, b) => {
        if (a.featured !== b.featured) {
          return a.featured ? -1 : 1;
        }
        return b.rating - a.rating;
      });
      break;
  }

  return results;
}

export function getPropertyBySlug(slug: string): Property | undefined {
  const normalized = slug.trim().toLowerCase();
  return DEMO_PROPERTIES.find(
    (property) => property.slug.toLowerCase() === normalized
  );
}
