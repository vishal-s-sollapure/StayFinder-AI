export type DestinationSlug =
  | 'bengaluru'
  | 'coorg'
  | 'goa'
  | 'mysuru'
  | 'mumbai'
  | 'jaipur';

export type PropertyCategory =
  | 'Heritage Haveli'
  | 'Estate Cottage'
  | 'Coastal Villa'
  | 'Boutique Loft'
  | 'Garden Retreat'
  | 'Sea-View Studio';

export type PropertySortOption =
  | 'featured'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc';

export interface Destination {
  id: string;
  slug: DestinationSlug;
  name: string;
  state: string;
  regionTag: string;
  tagline: string;
  description: string;
  averageNightlyInr: number;
  bestSeason: string;
  highlights: string[];
  propertyCount?: number;
  isDemoData: true;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  city: string;
  destinationSlug: DestinationSlug;
  neighborhood: string;
  state: string;
  category: PropertyCategory;
  nightlyPriceInr: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  amenities: string[];
  vibeTags: string[];
  shortDescription: string;
  artworkVariant: DestinationSlug;
  isDemoData: true;
}

export interface PropertySearchParams {
  destination?: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  category?: PropertyCategory | '';
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  amenities?: string[];
  featured?: boolean;
  q?: string;
  sort?: PropertySortOption;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: {
    timestamp: string;
    isDemoData: boolean;
    total?: number;
  };
}

export type DataSourceMode = 'api' | 'fallback';
