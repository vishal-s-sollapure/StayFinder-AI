import type { SupabaseClient, User } from '@supabase/supabase-js';
import { AppError } from '../middleware/errorHandler';
import {
  handleSupabaseQueryFailure,
  isSupabaseUnavailableError,
} from '../utils/supabaseErrors';

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  phone: string;
  preferredCity: string;
  createdAt: string;
  updatedAt: string;
}

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  preferred_city: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProfileUpdateInput {
  fullName?: string;
  phone?: string;
  preferredCity?: string;
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name ?? '',
    phone: row.phone ?? '',
    preferredCity: row.preferred_city ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Retrieves the authenticated user's profile under their own RLS-scoped client.
 * If the signup trigger has not created a row yet, creates one safely without
 * duplicating records (PK conflict safe).
 */
export async function getOrEnsureOwnProfile(
  userClient: SupabaseClient,
  authUser: User,
  defaults?: ProfileUpdateInput
): Promise<UserProfile> {
  const { data: existing, error: fetchError } = await userClient
    .from('profiles')
    .select('id, email, full_name, phone, preferred_city, created_at, updated_at')
    .eq('id', authUser.id)
    .maybeSingle();

  if (fetchError) {
    if (isSupabaseUnavailableError(fetchError)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Profile service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('user profile', fetchError);
  }

  if (existing) {
    return mapProfileRow(existing as ProfileRow);
  }

  const metadataName =
    typeof authUser.user_metadata?.full_name === 'string'
      ? authUser.user_metadata.full_name
      : '';

  const { data: inserted, error: insertError } = await userClient
    .from('profiles')
    .upsert(
      {
        id: authUser.id,
        email: authUser.email ?? null,
        full_name: defaults?.fullName ?? metadataName,
        phone: defaults?.phone ?? '',
        preferred_city: defaults?.preferredCity ?? '',
      },
      { onConflict: 'id' }
    )
    .select('id, email, full_name, phone, preferred_city, created_at, updated_at')
    .single();

  if (insertError || !inserted) {
    handleSupabaseQueryFailure('profile creation', insertError ?? {});
  }

  return mapProfileRow(inserted as ProfileRow);
}

export async function updateOwnProfile(
  userClient: SupabaseClient,
  authUser: User,
  updates: ProfileUpdateInput
): Promise<UserProfile> {
  await getOrEnsureOwnProfile(userClient, authUser);

  const patch: Record<string, string> = {};
  if (updates.fullName !== undefined) patch.full_name = updates.fullName;
  if (updates.phone !== undefined) patch.phone = updates.phone;
  if (updates.preferredCity !== undefined) {
    patch.preferred_city = updates.preferredCity;
  }

  if (Object.keys(patch).length === 0) {
    return getOrEnsureOwnProfile(userClient, authUser);
  }

  const { data, error } = await userClient
    .from('profiles')
    .update(patch)
    .eq('id', authUser.id)
    .select('id, email, full_name, phone, preferred_city, created_at, updated_at')
    .single();

  if (error || !data) {
    if (error && isSupabaseUnavailableError(error)) {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'Profile service is temporarily unavailable.'
      );
    }
    handleSupabaseQueryFailure('profile update', error ?? {});
  }

  return mapProfileRow(data as ProfileRow);
}
