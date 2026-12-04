import type { ArtworkVariant, DestinationSlug, Property } from '../types/stay';

/**
 * Curated local editorial architectural & hospitality photography assets
 * stored in `client/public/images/stays/` for reliable offline & CDN delivery.
 * Note: Images are illustrative regional hospitality photography representing
 * architectural atmosphere and room character for demonstration listings.
 */
export const PROPERTY_PHOTO_MAP: Record<string, string> = {
  'indiranagar-canopy-loft': '/images/stays/indiranagar-canopy-loft.jpg',
  'sadashivanagar-garden-annex': '/images/stays/sadashivanagar-garden-annex.jpg',
  'pollibetta-arabica-veranda': '/images/stays/pollibetta-arabica-veranda.jpg',
  'madikeri-cedar-ridge': '/images/stays/madikeri-cedar-ridge.jpg',
  'assagao-laterite-house': '/images/stays/assagao-laterite-house.jpg',
  'fontainhas-ochre-suite': '/images/stays/fontainhas-ochre-suite.jpg',
  'gokulam-sandstone-courtyard': '/images/stays/gokulam-sandstone-courtyard.jpg',
  'nazarbad-chamundi-terrace': '/images/stays/nazarbad-chamundi-terrace.jpg',
  'bandra-pali-seabreeze-studio': '/images/stays/bandra-pali-seabreeze-studio.jpg',
  'colaba-art-deco-residence': '/images/stays/colaba-art-deco-residence.jpg',
  'civil-lines-sandstone-haveli': '/images/stays/civil-lines-sandstone-haveli.jpg',
  'c-scheme-terracotta-terrace': '/images/stays/c-scheme-terracotta-terrace.jpg',
};

export const DESTINATION_PHOTO_MAP: Record<DestinationSlug, string> = {
  bengaluru: '/images/stays/indiranagar-canopy-loft.jpg',
  coorg: '/images/stays/pollibetta-arabica-veranda.jpg',
  goa: '/images/stays/assagao-laterite-house.jpg',
  mysuru: '/images/stays/gokulam-sandstone-courtyard.jpg',
  mumbai: '/images/stays/colaba-art-deco-residence.jpg',
  jaipur: '/images/stays/civil-lines-sandstone-haveli.jpg',
};

const DESTINATION_COMPANION_MAP: Record<DestinationSlug, [string, string]> = {
  bengaluru: [
    '/images/stays/indiranagar-canopy-loft.jpg',
    '/images/stays/sadashivanagar-garden-annex.jpg',
  ],
  coorg: [
    '/images/stays/pollibetta-arabica-veranda.jpg',
    '/images/stays/madikeri-cedar-ridge.jpg',
  ],
  goa: [
    '/images/stays/assagao-laterite-house.jpg',
    '/images/stays/fontainhas-ochre-suite.jpg',
  ],
  mysuru: [
    '/images/stays/gokulam-sandstone-courtyard.jpg',
    '/images/stays/nazarbad-chamundi-terrace.jpg',
  ],
  mumbai: [
    '/images/stays/bandra-pali-seabreeze-studio.jpg',
    '/images/stays/colaba-art-deco-residence.jpg',
  ],
  jaipur: [
    '/images/stays/civil-lines-sandstone-haveli.jpg',
    '/images/stays/c-scheme-terracotta-terrace.jpg',
  ],
};

const ARTWORK_FALLBACK_PHOTO: Record<ArtworkVariant, string> = {
  'bengaluru-loft': '/images/stays/indiranagar-canopy-loft.jpg',
  'bengaluru-garden': '/images/stays/sadashivanagar-garden-annex.jpg',
  'coorg-estate': '/images/stays/pollibetta-arabica-veranda.jpg',
  'coorg-cabin': '/images/stays/madikeri-cedar-ridge.jpg',
  'goa-villa': '/images/stays/assagao-laterite-house.jpg',
  'goa-heritage': '/images/stays/fontainhas-ochre-suite.jpg',
  'mysuru-courtyard': '/images/stays/gokulam-sandstone-courtyard.jpg',
  'mysuru-terrace': '/images/stays/nazarbad-chamundi-terrace.jpg',
  'mumbai-bandra': '/images/stays/bandra-pali-seabreeze-studio.jpg',
  'mumbai-deco': '/images/stays/colaba-art-deco-residence.jpg',
  'jaipur-haveli': '/images/stays/civil-lines-sandstone-haveli.jpg',
  'jaipur-terrace': '/images/stays/c-scheme-terracotta-terrace.jpg',
};

export function getPropertyPhotoUrl(
  propertyOrSlug: Pick<Property, 'slug' | 'artworkVariant'> | string
): string | undefined {
  if (typeof propertyOrSlug === 'string') {
    return PROPERTY_PHOTO_MAP[propertyOrSlug];
  }
  return (
    PROPERTY_PHOTO_MAP[propertyOrSlug.slug] ??
    ARTWORK_FALLBACK_PHOTO[propertyOrSlug.artworkVariant]
  );
}

export function getDestinationPhotoUrl(
  slug: DestinationSlug | string,
  fallbackVariant?: ArtworkVariant
): string | undefined {
  if (slug in DESTINATION_PHOTO_MAP) {
    return DESTINATION_PHOTO_MAP[slug as DestinationSlug];
  }
  return fallbackVariant ? ARTWORK_FALLBACK_PHOTO[fallbackVariant] : undefined;
}

export function getRegionalCompanionPhotoUrl(
  property: Pick<Property, 'destinationSlug' | 'slug'>
): string | undefined {
  const pair = DESTINATION_COMPANION_MAP[property.destinationSlug];
  if (!pair) return undefined;
  const primary = PROPERTY_PHOTO_MAP[property.slug];
  return pair.find((url) => url !== primary) ?? pair[0];
}
