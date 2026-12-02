import { env } from './env';

export interface DatabaseStatus {
  provider: 'supabase-postgresql';
  configured: boolean;
  mode: 'demo-seeded' | 'configured-ready';
}

/**
 * Reports whether Supabase PostgreSQL credentials are present.
 * Phase 2 serves deterministic seeded demonstration data until Phase 3 connects
 * the live PostgreSQL schema and repositories.
 */
export function getDatabaseStatus(): DatabaseStatus {
  const hasSupabaseRest =
    Boolean(env.supabase.url) && Boolean(env.supabase.anonKey);
  const hasDirectDatabase = Boolean(env.supabase.databaseUrl);
  const configured = hasSupabaseRest || hasDirectDatabase;

  return {
    provider: 'supabase-postgresql',
    configured,
    mode: configured ? 'configured-ready' : 'demo-seeded',
  };
}

export function isGeminiConfigured(): boolean {
  return Boolean(env.gemini.apiKey);
}
