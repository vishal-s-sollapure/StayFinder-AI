import { DEMO_PROPERTIES } from '../data/demoData';
import type { Property, PropertyQueryFilters } from '../types/api';

export function listProperties(filters: PropertyQueryFilters = {}): Property[] {
  const normalizedDestination = filters.destination?.trim().toLowerCase();
  const normalizedSearch = filters.q?.trim().toLowerCase();

  let results = DEMO_PROPERTIES.filter((property) => {
    if (normalizedDestination && normalizedDestination !== 'all') {
      const matchesCity =
        property.destinationSlug.toLowerCase() === normalizedDestination ||
        property.city.toLowerCase().includes(normalizedDestination) ||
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
      typeof filters.maxPrice === 'number' &&
      property.nightlyPriceInr > filters.maxPrice
    ) {
      return false;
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
