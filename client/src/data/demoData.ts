import type { Destination, Property, PropertySearchParams } from '../types/stay';

/**
 * Fallback demonstration dataset used only if the local/remote Express API
 * is unreachable. Matches the seeded backend demonstration catalogue.
 */
export const FALLBACK_DESTINATIONS: Destination[] = [
  {
    id: 'dest-bengaluru',
    slug: 'bengaluru',
    name: 'Bengaluru',
    state: 'Karnataka',
    regionTag: 'Tech & Canopy',
    tagline: 'Tree-lined avenues, craft coffee and quiet work-ready lofts.',
    description:
      'Discover calm, design-forward residences tucked beneath rain trees in Indiranagar and Sadashivanagar.',
    averageNightlyInr: 5800,
    bestSeason: 'Oct – Feb',
    highlights: ['Cubbon Park Mornings', 'Third-Wave Cafés', 'Work-Friendly Lofts'],
    propertyCount: 2,
    isDemoData: true,
  },
  {
    id: 'dest-coorg',
    slug: 'coorg',
    name: 'Coorg',
    state: 'Karnataka',
    regionTag: 'Misty Highlands',
    tagline: 'Arabica estates, pepper vines and cedar verandas in Kodagu.',
    description:
      'Wake to valley fog and birdcall in timber-framed estate cottages surrounded by working coffee plantations.',
    averageNightlyInr: 7900,
    bestSeason: 'Oct – Mar',
    highlights: ['Coffee Estate Walks', 'Kodava Cuisine', 'Misty Verandas'],
    propertyCount: 2,
    isDemoData: true,
  },
  {
    id: 'dest-goa',
    slug: 'goa',
    name: 'Goa',
    state: 'Goa',
    regionTag: 'Coastal Sanctuary',
    tagline: 'Sun-washed laterite villas and unhurried village lanes.',
    description:
      'Step beyond crowded beach strips into restored Indo-Portuguese homes in Assagao and serene Fontainhas.',
    averageNightlyInr: 9400,
    bestSeason: 'Nov – Feb',
    highlights: ['Laterite Courtyards', 'Quiet North Beaches', 'Susegad Pace'],
    propertyCount: 2,
    isDemoData: true,
  },
  {
    id: 'dest-mysuru',
    slug: 'mysuru',
    name: 'Mysuru',
    state: 'Karnataka',
    regionTag: 'Heritage Calm',
    tagline: 'Sandstone arches, yoga shalas and slow palace-town mornings.',
    description:
      'Stay in breezy courtyard homes across Gokulam and heritage neighbourhoods shaped by craft and classical music.',
    averageNightlyInr: 4600,
    bestSeason: 'Oct – Mar',
    highlights: ['Gokulam Yoga', 'Heritage Architecture', 'Devaraja Market'],
    propertyCount: 2,
    isDemoData: true,
  },
  {
    id: 'dest-mumbai',
    slug: 'mumbai',
    name: 'Mumbai',
    state: 'Maharashtra',
    regionTag: 'Arabian Sea',
    tagline: 'Art Deco balconies, sea breeze studios and leafy Pali lanes.',
    description:
      'Refined urban sanctuaries in Bandra West and Colaba tailored for creative stays and coastal walks.',
    averageNightlyInr: 8600,
    bestSeason: 'Nov – Feb',
    highlights: ['Bandra Sea Promenade', 'Art Deco Heritage', 'Walkable Galleries'],
    propertyCount: 2,
    isDemoData: true,
  },
  {
    id: 'dest-jaipur',
    slug: 'jaipur',
    name: 'Jaipur',
    state: 'Rajasthan',
    regionTag: 'Sandstone Heritage',
    tagline: 'Lime-plaster havelis, jharokha light and desert-pink rooftops.',
    description:
      'Restored courtyard residences in Civil Lines and C-Scheme blending Rajasthani craft with quiet modern comfort.',
    averageNightlyInr: 7200,
    bestSeason: 'Oct – Mar',
    highlights: ['Courtyard Dining', 'Block-Print Studios', 'Aravalli Views'],
    propertyCount: 2,
    isDemoData: true,
  },
];

export const FALLBACK_PROPERTIES: Property[] = [
  {
    id: 'prop-blr-01',
    slug: 'indiranagar-canopy-loft',
    title: 'Canopy Courtyard Loft',
    subtitle: 'Sunlit timber & terracotta apartment overlooking a quiet cul-de-sac',
    city: 'Bengaluru',
    destinationSlug: 'bengaluru',
    neighborhood: 'Indiranagar 12th Main',
    state: 'Karnataka',
    category: 'Boutique Loft',
    nightlyPriceInr: 5600,
    maxGuests: 3,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.88,
    reviewCount: 42,
    featured: true,
    amenities: ['Fiber Wi-Fi', 'Ergonomic Desk', 'Filter Coffee Bar', 'Private Balcony'],
    vibeTags: ['Remote Work', 'Walkable', 'Calm'],
    shortDescription:
      'Designed for solo founders and couples seeking calm morning light, dual-band fiber, and walkable cafés.',
    artworkVariant: 'bengaluru',
    isDemoData: true,
  },
  {
    id: 'prop-blr-02',
    slug: 'sadashivanagar-garden-annex',
    title: 'Banyan Garden Residence',
    subtitle: 'Minimal ground-level garden home near Sankey Tank',
    city: 'Bengaluru',
    destinationSlug: 'bengaluru',
    neighborhood: 'Sadashivanagar',
    state: 'Karnataka',
    category: 'Garden Retreat',
    nightlyPriceInr: 6400,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    rating: 4.91,
    reviewCount: 29,
    featured: false,
    amenities: ['Private Lawn', 'Dedicated Workspace', 'Full Kitchen', 'EV Charging'],
    vibeTags: ['Leafy', 'Family Friendly', 'Quiet'],
    shortDescription:
      'A serene two-bedroom garden wing framed by mature bougainvillea and morning birdsong.',
    artworkVariant: 'bengaluru',
    isDemoData: true,
  },
  {
    id: 'prop-crg-01',
    slug: 'pollibetta-arabica-veranda',
    title: 'Arabica Mist Veranda',
    subtitle: 'Restored planters cottage inside a working 40-acre coffee estate',
    city: 'Coorg',
    destinationSlug: 'coorg',
    neighborhood: 'Pollibetta Ridge',
    state: 'Karnataka',
    category: 'Estate Cottage',
    nightlyPriceInr: 8200,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    rating: 4.95,
    reviewCount: 64,
    featured: true,
    amenities: ['Estate Trails', 'Fireplace', 'Home-Style Breakfast', 'Wi-Fi'],
    vibeTags: ['Nature Immersion', 'Slow Travel', 'Highlands'],
    shortDescription:
      'Wrap-around teak veranda opening directly onto shade-grown arabica slopes and cardamom groves.',
    artworkVariant: 'coorg',
    isDemoData: true,
  },
  {
    id: 'prop-crg-02',
    slug: 'madikeri-cedar-ridge',
    title: 'Kodagu Cedar Pavilion',
    subtitle: 'Elevated glass-and-stone cabin facing the Western Ghats valley',
    city: 'Coorg',
    destinationSlug: 'coorg',
    neighborhood: 'Madikeri Hills',
    state: 'Karnataka',
    category: 'Estate Cottage',
    nightlyPriceInr: 7600,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.86,
    reviewCount: 37,
    featured: false,
    amenities: ['Valley Deck', 'Pour-Over Kit', 'Rain Shower', 'Star-Gazing Terrace'],
    vibeTags: ['Couples Retreat', 'Scenic', 'Quiet'],
    shortDescription:
      'Intimate hillside cabin crafted from local stone and reclaimed cedar with uninterrupted mist views.',
    artworkVariant: 'coorg',
    isDemoData: true,
  },
  {
    id: 'prop-goa-01',
    slug: 'assagao-laterite-house',
    title: 'Casa Laterite Assagao',
    subtitle: 'Three-bedroom courtyard villa shaded by frangipani trees',
    city: 'Goa',
    destinationSlug: 'goa',
    neighborhood: 'Assagao Village',
    state: 'Goa',
    category: 'Coastal Villa',
    nightlyPriceInr: 11200,
    maxGuests: 6,
    bedrooms: 3,
    bathrooms: 3,
    rating: 4.93,
    reviewCount: 58,
    featured: true,
    amenities: ['Plunge Pool', 'Outdoor Dining', 'Caretaker', 'High-Speed Wi-Fi'],
    vibeTags: ['Design Villa', 'Group Getaway', 'Susegad'],
    shortDescription:
      'Sun-dappled red laterite walls, hand-laid cement tiles, and a private courtyard plunge pool ten minutes from Vagator.',
    artworkVariant: 'goa',
    isDemoData: true,
  },
  {
    id: 'prop-goa-02',
    slug: 'fontainhas-ochre-suite',
    title: 'Ochre Balcony Townhouse',
    subtitle: 'Restored Latin Quarter heritage suite with wrought-iron balconies',
    city: 'Goa',
    destinationSlug: 'goa',
    neighborhood: 'Fontainhas, Panaji',
    state: 'Goa',
    category: 'Heritage Haveli',
    nightlyPriceInr: 7400,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.84,
    reviewCount: 31,
    featured: false,
    amenities: ['Heritage Balconies', 'Curated Library', 'Air Conditioning', 'Bicycles'],
    vibeTags: ['Heritage', 'Walkable', 'Cultural'],
    shortDescription:
      'High-ceilinged corner suite above cobbled lanes, bakeries, and quiet riverfront walks in Panaji.',
    artworkVariant: 'goa',
    isDemoData: true,
  },
  {
    id: 'prop-mys-01',
    slug: 'gokulam-sandstone-courtyard',
    title: 'Gokulam Courtyard Home',
    subtitle: 'Breezy Athangudi-tiled residence tailored for wellness stays',
    city: 'Mysuru',
    destinationSlug: 'mysuru',
    neighborhood: 'Gokulam 3rd Stage',
    state: 'Karnataka',
    category: 'Garden Retreat',
    nightlyPriceInr: 4500,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    rating: 4.89,
    reviewCount: 47,
    featured: true,
    amenities: ['Yoga Veranda', 'Ayurvedic Tea Corner', 'Fast Wi-Fi', 'Kitchenette'],
    vibeTags: ['Wellness', 'Calm', 'Long Stay'],
    shortDescription:
      'An airy courtyard residence steps from Mysuru’s famed yoga shalas and organic neighborhood markets.',
    artworkVariant: 'mysuru',
    isDemoData: true,
  },
  {
    id: 'prop-mys-02',
    slug: 'nazarbad-chamundi-terrace',
    title: 'Chamundi Terrace Suite',
    subtitle: 'Minimal rooftop stay with quiet views toward Chamundi Hill',
    city: 'Mysuru',
    destinationSlug: 'mysuru',
    neighborhood: 'Nazarbad',
    state: 'Karnataka',
    category: 'Boutique Loft',
    nightlyPriceInr: 4900,
    maxGuests: 3,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.81,
    reviewCount: 22,
    featured: false,
    amenities: ['Rooftop Sit-Out', 'Desk Nook', 'Air Conditioning', 'Covered Parking'],
    vibeTags: ['Heritage Town', 'Value', 'Peaceful'],
    shortDescription:
      'Thoughtfully proportioned top-floor apartment with terracotta planters and palace-district access.',
    artworkVariant: 'mysuru',
    isDemoData: true,
  },
  {
    id: 'prop-bom-01',
    slug: 'bandra-pali-seabreeze-studio',
    title: 'Pali Hill Sea-Breeze Studio',
    subtitle: 'Warm teak and linen studio along Bandra’s leafy bye-lanes',
    city: 'Mumbai',
    destinationSlug: 'mumbai',
    neighborhood: 'Pali Hill, Bandra West',
    state: 'Maharashtra',
    category: 'Sea-View Studio',
    nightlyPriceInr: 8400,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.87,
    reviewCount: 53,
    featured: true,
    amenities: ['Balcony Lounge', 'Espresso Setup', 'Fiber Wi-Fi', 'Elevator'],
    vibeTags: ['Urban Sanctuary', 'Walkable', 'Design'],
    shortDescription:
      'Quiet boutique studio tucked behind heritage bungalows, minutes from Carter Road and independent galleries.',
    artworkVariant: 'mumbai',
    isDemoData: true,
  },
  {
    id: 'prop-bom-02',
    slug: 'colaba-art-deco-residence',
    title: 'Apollo Art Deco Residence',
    subtitle: 'Restored 1930s heritage apartment near the harbour promenade',
    city: 'Mumbai',
    destinationSlug: 'mumbai',
    neighborhood: 'Colaba',
    state: 'Maharashtra',
    category: 'Boutique Loft',
    nightlyPriceInr: 9800,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    rating: 4.9,
    reviewCount: 39,
    featured: false,
    amenities: ['Terrazzo Floors', 'Reading Alcove', 'Washer', 'Concierge Check-in'],
    vibeTags: ['Art Deco', 'Cultural', 'Sea Breeze'],
    shortDescription:
      'High ceilings, curved Deco balconies, and custom cane joinery in South Mumbai’s museum quarter.',
    artworkVariant: 'mumbai',
    isDemoData: true,
  },
  {
    id: 'prop-jai-01',
    slug: 'civil-lines-sandstone-haveli',
    title: 'Surya Courtyard Haveli',
    subtitle: 'Intimate sandstone suite framed by carved arches and neem shade',
    city: 'Jaipur',
    destinationSlug: 'jaipur',
    neighborhood: 'Civil Lines',
    state: 'Rajasthan',
    category: 'Heritage Haveli',
    nightlyPriceInr: 7500,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 2,
    rating: 4.94,
    reviewCount: 61,
    featured: true,
    amenities: ['Central Courtyard', 'Rooftop Chai Deck', 'Handloom Linens', 'Wi-Fi'],
    vibeTags: ['Architectural', 'Heritage', 'Artisanal'],
    shortDescription:
      'Hand-trowelled lime plaster, quiet inner courtyard fountains, and warm Rajasthani hospitality.',
    artworkVariant: 'jaipur',
    isDemoData: true,
  },
  {
    id: 'prop-jai-02',
    slug: 'c-scheme-terracotta-terrace',
    title: 'Jharokha Terrace Flat',
    subtitle: 'Minimalist pink-city apartment steps from craft ateliers',
    city: 'Jaipur',
    destinationSlug: 'jaipur',
    neighborhood: 'C-Scheme',
    state: 'Rajasthan',
    category: 'Boutique Loft',
    nightlyPriceInr: 6200,
    maxGuests: 3,
    bedrooms: 1,
    bathrooms: 1,
    rating: 4.83,
    reviewCount: 28,
    featured: false,
    amenities: ['Private Terrace', 'Work Table', 'Kitchenette', 'Air Conditioning'],
    vibeTags: ['Design-Led', 'Cafés', 'Couples'],
    shortDescription:
      'A serene modern base in central Jaipur featuring terracotta tones, block-printed textiles, and sunset seating.',
    artworkVariant: 'jaipur',
    isDemoData: true,
  },
];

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

export function filterFallbackProperties(params: PropertySearchParams): Property[] {
  const destination = params.destination?.trim().toLowerCase();
  const query = params.q?.trim().toLowerCase();

  let list = FALLBACK_PROPERTIES.filter((item) => {
    if (destination && destination !== 'all') {
      const match =
        item.destinationSlug.toLowerCase() === destination ||
        item.city.toLowerCase().includes(destination) ||
        item.neighborhood.toLowerCase().includes(destination) ||
        item.state.toLowerCase().includes(destination);
      if (!match) return false;
    }

    if (params.guests && item.maxGuests < params.guests) {
      return false;
    }

    if (params.category && item.category !== params.category) {
      return false;
    }

    if (typeof params.minPrice === 'number' && item.nightlyPriceInr < params.minPrice) {
      return false;
    }

    if (params.maxPrice && item.nightlyPriceInr > params.maxPrice) {
      return false;
    }

    if (typeof params.minRating === 'number' && item.rating < params.minRating) {
      return false;
    }

    if (params.amenities && params.amenities.length > 0) {
      const hasAllRequested = params.amenities.every((requested) =>
        matchesAmenityFilter(item.amenities, requested)
      );
      if (!hasAllRequested) return false;
    }

    if (typeof params.featured === 'boolean' && item.featured !== params.featured) {
      return false;
    }

    if (query) {
      const blob = [
        item.title,
        item.subtitle,
        item.city,
        item.neighborhood,
        item.category,
        ...item.vibeTags,
        ...item.amenities,
      ]
        .join(' ')
        .toLowerCase();
      if (!blob.includes(query)) return false;
    }

    return true;
  });

  switch (params.sort) {
    case 'price_asc':
      list = [...list].sort((a, b) => a.nightlyPriceInr - b.nightlyPriceInr);
      break;
    case 'price_desc':
      list = [...list].sort((a, b) => b.nightlyPriceInr - a.nightlyPriceInr);
      break;
    case 'rating_desc':
      list = [...list].sort((a, b) => b.rating - a.rating);
      break;
    case 'featured':
    default:
      list = [...list].sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return b.rating - a.rating;
      });
      break;
  }

  return list;
}
