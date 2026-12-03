import type {
  AuthPayload,
  AuthUser,
  LoginInput,
  ProfileUpdateInput,
  RegisterInput,
  UserProfile,
} from '../types/auth';
import type { ApiSuccessResponse } from '../types/stay';
import { apiGet, apiPatch, apiPost } from './apiClient';

export async function registerAccount(
  input: RegisterInput
): Promise<AuthPayload> {
  const response = await apiPost<ApiSuccessResponse<AuthPayload>>(
    '/auth/register',
    input
  );
  return response.data;
}

export async function loginAccount(input: LoginInput): Promise<AuthPayload> {
  const response = await apiPost<ApiSuccessResponse<AuthPayload>>(
    '/auth/login',
    input
  );
  return response.data;
}

export async function refreshAuthSession(
  refreshToken: string
): Promise<AuthPayload> {
  const response = await apiPost<ApiSuccessResponse<AuthPayload>>(
    '/auth/refresh',
    { refreshToken }
  );
  return response.data;
}

export async function logoutAccount(accessToken?: string): Promise<void> {
  await apiPost<ApiSuccessResponse<{ loggedOut: boolean }>>(
    '/auth/logout',
    {},
    accessToken
  );
}

export async function fetchCurrentSession(accessToken: string): Promise<{
  user: AuthUser;
  profile: UserProfile;
}> {
  const response = await apiGet<
    ApiSuccessResponse<{ user: AuthUser; profile: UserProfile }>
  >('/auth/me', undefined, accessToken);
  return response.data;
}

export async function updateMyProfile(
  accessToken: string,
  updates: ProfileUpdateInput
): Promise<UserProfile> {
  const response = await apiPatch<ApiSuccessResponse<UserProfile>>(
    '/profile',
    updates,
    accessToken
  );
  return response.data;
}
