import { DEMO_DESTINATIONS, DEMO_PROPERTIES } from '../data/demoData';
import type { Destination } from '../types/api';

export interface DestinationWithCount extends Destination {
  propertyCount: number;
}

export function listDestinations(): DestinationWithCount[] {
  return DEMO_DESTINATIONS.map((destination) => {
    const propertyCount = DEMO_PROPERTIES.filter(
      (property) => property.destinationSlug === destination.slug
    ).length;

    return {
      ...destination,
      propertyCount,
    };
  });
}
