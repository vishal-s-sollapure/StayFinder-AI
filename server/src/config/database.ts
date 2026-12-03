import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env, type SupabaseKeyFormat } from './env';

export interface DatabaseStatus {
  provider: 'supabase-postgresql';
  configured: boolean;
  adminConfigured: boolean;
  secretKeyFormat: SupabaseKeyFormat;
  mode: 'demo-seeded' | 'configured-ready';
}

const SERVER_AUTH_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
} as const;

let cachedPublicClient: SupabaseClient | null = null;
let cachedAdminClient: SupabaseClient | null = null;

export function isSupabasePublicConfigured(): boolean {
  return Boolean(env.supabase.url) && Boolean(env.supabase.anonKey);
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(env.supabase.url) && env.supabase.hasValidSecretKey;
}

/**
 * Reports whether Supabase PostgreSQL credentials are present and valid.
 */
export function getDatabaseStatus(): DatabaseStatus {
  const publicConfigured = isSupabasePublicConfigured();
  const adminConfigured = isSupabaseAdminConfigured();

  return {
    provider: 'supabase-postgresql',
    configured: publicConfigured,
    adminConfigured,
    secretKeyFormat: env.supabase.secretKeyFormat,
    mode: publicConfigured ? 'configured-ready' : 'demo-seeded',
  };
}

/**
 * Public Supabase client using SUPABASE_ANON_KEY (sb_publishable_... or anon JWT).
 * Enforces Row Level Security for unauthenticated/public reads and Supabase Auth calls.
 */
export function getSupabasePublicClient(): SupabaseClient | null {
  if (!isSupabasePublicConfigured()) return null;

  if (!cachedPublicClient) {
    cachedPublicClient = createClient(
      env.supabase.url,
      env.supabase.anonKey,
      SERVER_AUTH_OPTIONS
    );
  }

  return cachedPublicClient;
}

/**
 * Creates a fresh, non-persisting Supabase client for auth operations
 * (signUp / signInWithPassword / refreshSession) so concurrent requests never
 * share mutable auth session state.
 */
export function createSupabaseAuthClient(): SupabaseClient | null {
  if (!isSupabasePublicConfigured()) return null;

  return createClient(
    env.supabase.url,
    env.supabase.anonKey,
    SERVER_AUTH_OPTIONS
  );
}

/**
 * Server-only Supabase admin client using SUPABASE_SECRET_KEY (sb_secret_... or
 * legacy service_role JWT). Never expose this client or key to frontend code.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!isSupabaseAdminConfigured()) return null;

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(
      env.supabase.url,
      env.supabase.secretKey,
      SERVER_AUTH_OPTIONS
    );
  }

  return cachedAdminClient;
}

/**
 * Per-request Supabase client scoped to an authenticated user's Bearer JWT
 * so PostgreSQL RLS policies (auth.uid()) are enforced on every query.
 */
export function createSupabaseUserClient(
  accessToken: string
): SupabaseClient | null {
  if (!isSupabasePublicConfigured() || !accessToken.trim()) return null;

  return createClient(env.supabase.url, env.supabase.anonKey, {
    ...SERVER_AUTH_OPTIONS,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken.trim()}`,
      },
    },
  });
}

export function isGeminiConfigured(): boolean {
  return Boolean(env.gemini.apiKey);
}
