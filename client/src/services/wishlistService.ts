import type { ApiSuccessResponse, Property } from '../types/stay';
import { apiDelete, apiGet, apiPost } from './apiClient';

export interface CloudWishlistItem {
  wishlistId: string;
  propertyId: string;
  slug: string;
  addedAt: string;
  property: Property;
}

export interface CloudWishlistSyncResult {
  items: CloudWishlistItem[];
  addedCount: number;
  skippedCount: number;
}

export async function fetchCloudWishlist(
  accessToken: string
): Promise<CloudWishlistItem[]> {
  const response = await apiGet<ApiSuccessResponse<CloudWishlistItem[]>>(
    '/wishlist',
    undefined,
    accessToken
  );
  return response.data;
}

export async function addCloudWishlistItem(
  accessToken: string,
  identifier: { propertyId?: string; slug?: string }
): Promise<CloudWishlistItem> {
  const response = await apiPost<ApiSuccessResponse<CloudWishlistItem>>(
    '/wishlist',
    identifier,
    accessToken
  );
  return response.data;
}

export async function removeCloudWishlistItem(
  accessToken: string,
  propertyIdOrSlug: string
): Promise<void> {
  await apiDelete<ApiSuccessResponse<{ removedPropertyId: string }>>(
    `/wishlist/${encodeURIComponent(propertyIdOrSlug)}`,
    accessToken
  );
}

export async function syncCloudWishlist(
  accessToken: string,
  identifiers: string[]
): Promise<CloudWishlistSyncResult> {
  const response = await apiPost<ApiSuccessResponse<CloudWishlistSyncResult>>(
    '/wishlist/sync',
    { identifiers },
    accessToken
  );
  return response.data;
}
