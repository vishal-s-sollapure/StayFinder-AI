import type { SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../middleware/errorHandler';
import type { Property } from '../types/api';
import {
  handleSupabaseQueryFailure,
  isSupabaseUnavailableError,
} from '../utils/supabaseErrors';
import { mapPropertyRow, type PropertyRow } from './propertyService';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface WishlistItemDto {
  wishlistId: string;
  propertyId: string;
  slug: string;
  addedAt: string;
  property: Property;
}

export interface WishlistSyncResult {
  items: WishlistItemDto[];
  addedCount: number;
  skippedCount: number;
}

interface WishlistJoinRow {
  id: string;
  property_id: string;
  created_at: string;
  properties: PropertyRow | PropertyRow[] | null;
}

function mapWishlistRow(row: WishlistJoinRow): WishlistItemDto | null {
  const rawProp = Array.isArray(row.properties)
    ? row.properties[0]
    : row.properties;
  if (!rawProp) return null;

  const { property } = mapPropertyRow(rawProp);
  return {
    wishlistId: row.id,
    propertyId: row.property_id,
    slug: property.slug,
    addedAt: row.created_at,
    property,
  };
}

async function resolvePublishedPropertyId(
  userClient: SupabaseClient,
  identifier: { propertyId?: string; slug?: string }
): Promise<{ id: string; slug: string }> {
  let query = userClient
    .from('properties')
    .select('id, slug')
    .eq('is_published', true);

  if (identifier.propertyId) {
    query = query.eq('id', identifier.propertyId);
  } else if (identifier.slug) {
    query = query.eq('slug', identifier.slug.trim().toLowerCase());
  } else {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'Provide either propertyId or slug.'
    );
  }

  const { data, error } = await query.maybeSingle();

  if (error) {
    if (isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Wishlist service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('wishlist property lookup', error);
  }

  if (!data) {
    throw new AppError(
      404,
      'PROPERTY_NOT_FOUND',
      'The requested published stay could not be found.'
    );
  }

  return {
    id: data.id as string,
    slug: data.slug as string,
  };
}

export async function listOwnWishlist(
  userClient: SupabaseClient,
  userId: string
): Promise<WishlistItemDto[]> {
  const { data, error } = await userClient
    .from('wishlists')
    .select(
      `
      id,
      property_id,
      created_at,
      properties (
        id, slug, title, subtitle, city, destination_slug, neighborhood, state,
        category, nightly_price_inr, max_guests, bedrooms, bathrooms, rating,
        review_count, featured, vibe_tags, short_description, artwork_variant,
        is_demo_data,
        property_amenities (
          amenities ( slug, name, filter_group )
        )
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    if (isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Wishlist service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('wishlist retrieval', error);
  }

  const items: WishlistItemDto[] = [];
  for (const row of (data ?? []) as unknown as WishlistJoinRow[]) {
    const mapped = mapWishlistRow(row);
    if (mapped) items.push(mapped);
  }

  return items;
}

export async function checkOwnWishlistItem(
  userClient: SupabaseClient,
  userId: string,
  propertyIdOrSlug: string
): Promise<{ saved: boolean; propertyId: string | null }> {
  const trimmed = propertyIdOrSlug.trim();
  const resolved = UUID_REGEX.test(trimmed)
    ? { id: trimmed }
    : await resolvePublishedPropertyId(userClient, { slug: trimmed });

  const { data, error } = await userClient
    .from('wishlists')
    .select('id')
    .eq('user_id', userId)
    .eq('property_id', resolved.id)
    .maybeSingle();

  if (error) {
    if (isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Wishlist service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('wishlist status check', error);
  }

  return {
    saved: Boolean(data),
    propertyId: resolved.id,
  };
}

export async function addToOwnWishlist(
  userClient: SupabaseClient,
  userId: string,
  identifier: { propertyId?: string; slug?: string }
): Promise<WishlistItemDto> {
  const target = await resolvePublishedPropertyId(userClient, identifier);

  const { data: inserted, error } = await userClient
    .from('wishlists')
    .insert({
      user_id: userId,
      property_id: target.id,
    })
    .select('id')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new AppError(
        409,
        'ALREADY_IN_WISHLIST',
        'This stay is already saved in your wishlist.'
      );
    }
    if (isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Wishlist service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('wishlist add', error);
  }

  if (!inserted) {
    throw new AppError(
      500,
      'WISHLIST_ADD_FAILED',
      'Unable to save stay to wishlist.'
    );
  }

  const allItems = await listOwnWishlist(userClient, userId);
  const created = allItems.find((item) => item.propertyId === target.id);
  if (!created) {
    throw new AppError(
      500,
      'WISHLIST_ADD_FAILED',
      'Stay was saved but could not be loaded.'
    );
  }

  return created;
}

export async function removeFromOwnWishlist(
  userClient: SupabaseClient,
  userId: string,
  propertyIdOrSlug: string
): Promise<{ removedPropertyId: string }> {
  const trimmed = propertyIdOrSlug.trim();
  let targetPropertyId = trimmed;

  if (!UUID_REGEX.test(trimmed)) {
    const resolved = await resolvePublishedPropertyId(userClient, {
      slug: trimmed,
    });
    targetPropertyId = resolved.id;
  }

  const { data, error } = await userClient
    .from('wishlists')
    .delete()
    .eq('user_id', userId)
    .eq('property_id', targetPropertyId)
    .select('id');

  if (error) {
    if (isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Wishlist service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('wishlist remove', error);
  }

  if (!data || data.length === 0) {
    throw new AppError(
      404,
      'WISHLIST_ITEM_NOT_FOUND',
      'That stay was not found in your wishlist.'
    );
  }

  return { removedPropertyId: targetPropertyId };
}

/**
 * Merges guest localStorage identifiers (UUIDs or slugs) into the authenticated
 * user's Supabase wishlist without deleting or overwriting existing cloud items.
 */
export async function syncGuestWishlist(
  userClient: SupabaseClient,
  userId: string,
  rawIdentifiers: string[]
): Promise<WishlistSyncResult> {
  const uniqueTokens = Array.from(
    new Set(
      rawIdentifiers
        .map((item) => item.trim().toLowerCase())
        .filter(Boolean)
    )
  );

  if (uniqueTokens.length === 0) {
    const items = await listOwnWishlist(userClient, userId);
    return { items, addedCount: 0, skippedCount: 0 };
  }

  const uuidCandidates = uniqueTokens.filter((token) => UUID_REGEX.test(token));
  const slugCandidates = uniqueTokens.filter((token) =>
    /^[a-z0-9-]+$/.test(token) && !UUID_REGEX.test(token)
  );

  const validPropertyIds = new Set<string>();

  if (uuidCandidates.length > 0) {
    const { data, error } = await userClient
      .from('properties')
      .select('id')
      .eq('is_published', true)
      .in('id', uuidCandidates);

    if (error) {
      if (isSupabaseUnavailableError(error)) {
        throw new AppError(
          503,
          'DATABASE_UNAVAILABLE',
          'Wishlist sync service is temporarily unavailable.'
        );
      }
      handleSupabaseQueryFailure('wishlist sync uuid lookup', error);
    }

    for (const row of data ?? []) {
      validPropertyIds.add(row.id as string);
    }
  }

  if (slugCandidates.length > 0) {
    const { data, error } = await userClient
      .from('properties')
      .select('id')
      .eq('is_published', true)
      .in('slug', slugCandidates);

    if (error) {
      if (isSupabaseUnavailableError(error)) {
        throw new AppError(
          503,
          'DATABASE_UNAVAILABLE',
          'Wishlist sync service is temporarily unavailable.'
        );
      }
      handleSupabaseQueryFailure('wishlist sync slug lookup', error);
    }

    for (const row of data ?? []) {
      validPropertyIds.add(row.id as string);
    }
  }

  const existing = await listOwnWishlist(userClient, userId);
  const existingPropertyIds = new Set(existing.map((item) => item.propertyId));

  const toInsert = Array.from(validPropertyIds)
    .filter((propertyId) => !existingPropertyIds.has(propertyId))
    .map((propertyId) => ({
      user_id: userId,
      property_id: propertyId,
    }));

  if (toInsert.length > 0) {
    const { error: upsertError } = await userClient
      .from('wishlists')
      .upsert(toInsert, {
        onConflict: 'user_id,property_id',
        ignoreDuplicates: true,
      });

    if (upsertError) {
      if (isSupabaseUnavailableError(upsertError)) {
        throw new AppError(
          503,
          'DATABASE_UNAVAILABLE',
          'Wishlist sync service is temporarily unavailable.'
        );
      }
      handleSupabaseQueryFailure('wishlist sync upsert', upsertError);
    }
  }

  const mergedItems = await listOwnWishlist(userClient, userId);
  return {
    items: mergedItems,
    addedCount: toInsert.length,
    skippedCount: Math.max(0, uniqueTokens.length - toInsert.length),
  };
}
