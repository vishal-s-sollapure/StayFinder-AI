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

export interface PropertyDetail extends Property {
  destination?: Destination;
}

export interface PropertyQueryFilters {
  destination?: string;
  guests?: number;
  category?: PropertyCategory;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  amenities?: string[];
  slugs?: string[];
  featured?: boolean;
  q?: string;
  sort?: PropertySortOption;
}

export type DataSource = 'supabase' | 'demo-fallback';

export interface ApiMeta {
  timestamp: string;
  isDemoData: boolean;
  dataSource?: DataSource;
  total?: number;
  filters?: Record<string, string | number | boolean | undefined>;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta: ApiMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
  meta: {
    timestamp: string;
  };
}

export interface HealthPayload {
  status: 'ok';
  service: string;
  version: string;
  environment: string;
  uptimeSeconds: number;
  integrations: {
    database: {
      provider: 'supabase-postgresql';
      configured: boolean;
      adminConfigured?: boolean;
      mode: 'demo-seeded' | 'configured-ready';
    };
    ai: {
      provider: 'google-gemini';
      configured: boolean;
      status: 'enabled' | 'unconfigured' | 'planned-future-phase';
    };
  };
}
