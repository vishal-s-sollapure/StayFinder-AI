import {
  getDatabaseStatus,
  getSupabaseAdminClient,
} from '../config/database';
import { DEMO_DESTINATIONS, DEMO_PROPERTIES } from '../data/demoData';

const AMENITY_FILTER_GROUPS: Record<string, string[]> = {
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

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function inferFilterGroup(amenityName: string): string | null {
  const lower = amenityName.toLowerCase();
  for (const [group, keywords] of Object.entries(AMENITY_FILTER_GROUPS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return group;
    }
  }
  return null;
}

async function seedSupabase(): Promise<void> {
  const status = getDatabaseStatus();
  const admin = getSupabaseAdminClient();

  if (!admin) {
    console.error(
      `[Seed] Cannot seed Supabase: admin client unavailable (secretKeyFormat=${status.secretKeyFormat}).`
    );
    console.error(
      '[Seed] Set a valid SUPABASE_SECRET_KEY (sb_secret_...) or legacy service_role JWT in server/.env.'
    );
    process.exit(1);
  }

  console.log('[Seed] Starting idempotent StayFinder AI demo seed...');

  // 1. Upsert 6 Indian destinations
  const destinationRows = DEMO_DESTINATIONS.map((dest) => ({
    slug: dest.slug,
    name: dest.name,
    state: dest.state,
    region_tag: dest.regionTag,
    tagline: dest.tagline,
    description: dest.description,
    average_nightly_inr: dest.averageNightlyInr,
    best_season: dest.bestSeason,
    highlights: dest.highlights,
    is_demo_data: true,
  }));

  const { data: upsertedDestinations, error: destError } = await admin
    .from('destinations')
    .upsert(destinationRows, { onConflict: 'slug' })
    .select('id, slug');

  if (destError || !upsertedDestinations) {
    throw new Error(
      `Failed to seed destinations: ${destError?.message ?? 'Unknown error'}`
    );
  }

  const destinationIdBySlug = new Map<string, string>(
    upsertedDestinations.map((row) => [row.slug as string, row.id as string])
  );

  // 2. Upsert normalized amenities catalogue
  const uniqueAmenityNames = Array.from(
    new Set(DEMO_PROPERTIES.flatMap((property) => property.amenities))
  );

  const amenityRows = uniqueAmenityNames.map((name) => ({
    slug: toSlug(name),
    name,
    filter_group: inferFilterGroup(name),
  }));

  const { data: upsertedAmenities, error: amenityError } = await admin
    .from('amenities')
    .upsert(amenityRows, { onConflict: 'slug' })
    .select('id, name');

  if (amenityError || !upsertedAmenities) {
    throw new Error(
      `Failed to seed amenities: ${amenityError?.message ?? 'Unknown error'}`
    );
  }

  const amenityIdByName = new Map<string, string>(
    upsertedAmenities.map((row) => [row.name as string, row.id as string])
  );

  // 3. Upsert 12 demonstration properties
  const propertyRows = DEMO_PROPERTIES.map((property) => {
    const destinationId = destinationIdBySlug.get(property.destinationSlug);
    if (!destinationId) {
      throw new Error(
        `Missing destination row for slug "${property.destinationSlug}"`
      );
    }

    return {
      slug: property.slug,
      destination_id: destinationId,
      title: property.title,
      subtitle: property.subtitle,
      city: property.city,
      destination_slug: property.destinationSlug,
      neighborhood: property.neighborhood,
      state: property.state,
      category: property.category,
      nightly_price_inr: property.nightlyPriceInr,
      max_guests: property.maxGuests,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      rating: property.rating,
      review_count: property.reviewCount,
      featured: property.featured,
      vibe_tags: property.vibeTags,
      short_description: property.shortDescription,
      artwork_variant: property.artworkVariant,
      is_published: true,
      is_demo_data: true,
    };
  });

  const { data: upsertedProperties, error: propError } = await admin
    .from('properties')
    .upsert(propertyRows, { onConflict: 'slug' })
    .select('id, slug');

  if (propError || !upsertedProperties) {
    throw new Error(
      `Failed to seed properties: ${propError?.message ?? 'Unknown error'}`
    );
  }

  const propertyIdBySlug = new Map<string, string>(
    upsertedProperties.map((row) => [row.slug as string, row.id as string])
  );

  // 4. Upsert property <-> amenity links idempotently
  const joinRows: Array<{ property_id: string; amenity_id: string }> = [];

  for (const property of DEMO_PROPERTIES) {
    const propertyId = propertyIdBySlug.get(property.slug);
    if (!propertyId) continue;

    for (const amenityName of property.amenities) {
      const amenityId = amenityIdByName.get(amenityName);
      if (!amenityId) continue;
      joinRows.push({ property_id: propertyId, amenity_id: amenityId });
    }
  }

  const { error: joinError } = await admin
    .from('property_amenities')
    .upsert(joinRows, {
      onConflict: 'property_id,amenity_id',
      ignoreDuplicates: true,
    });

  if (joinError) {
    throw new Error(`Failed to seed property_amenities: ${joinError.message}`);
  }

  // 5. Verify final counts in PostgreSQL
  const [destCount, propCount, amenityCount, linkCount] = await Promise.all([
    admin.from('destinations').select('id', { count: 'exact', head: true }),
    admin.from('properties').select('id', { count: 'exact', head: true }),
    admin.from('amenities').select('id', { count: 'exact', head: true }),
    admin
      .from('property_amenities')
      .select('property_id', { count: 'exact', head: true }),
  ]);

  console.log('[Seed] Verification counts:');
  console.log(`  destinations:       ${destCount.count ?? 0}`);
  console.log(`  properties:         ${propCount.count ?? 0}`);
  console.log(`  amenities:          ${amenityCount.count ?? 0}`);
  console.log(`  property_amenities: ${linkCount.count ?? 0}`);
  console.log('[Seed] Completed successfully.');
}

seedSupabase().catch((err: unknown) => {
  console.error(
    '[Seed] Error:',
    err instanceof Error ? err.message : 'Unknown error'
  );
  process.exit(1);
});
