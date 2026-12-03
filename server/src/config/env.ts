import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

export type SupabaseKeyFormat =
  | 'missing'
  | 'sb_publishable'
  | 'sb_secret'
  | 'jwt'
  | 'postgres_uri_misplaced'
  | 'unknown';

export function classifySupabaseKey(value: string): SupabaseKeyFormat {
  const trimmed = value.trim();
  if (!trimmed) return 'missing';
  if (trimmed.startsWith('sb_publishable_')) return 'sb_publishable';
  if (trimmed.startsWith('sb_secret_')) return 'sb_secret';
  if (/^postgres(ql)?:\/\//i.test(trimmed)) return 'postgres_uri_misplaced';
  if (trimmed.startsWith('eyJ') && trimmed.split('.').length === 3) return 'jwt';
  return 'unknown';
}

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  CLIENT_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  SUPABASE_URL: z.string().trim().optional().default(''),
  SUPABASE_ANON_KEY: z.string().trim().optional().default(''),
  SUPABASE_SECRET_KEY: z.string().trim().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional().default(''),
  DATABASE_URL: z.string().trim().optional().default(''),
  GEMINI_API_KEY: z.string().trim().optional().default(''),
  GEMINI_MODEL: z
    .string()
    .trim()
    .min(1)
    .optional()
    .default('gemini-flash-lite-latest'),
  GEMINI_FALLBACK_MODEL: z
    .string()
    .trim()
    .min(1)
    .optional()
    .default('gemini-flash-latest'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(30000).default(12000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid environment configuration:',
    parsed.error.flatten().fieldErrors
  );
  process.exit(1);
}

const raw = parsed.data;

const resolvedSecretKey =
  raw.SUPABASE_SECRET_KEY || raw.SUPABASE_SERVICE_ROLE_KEY;
const secretKeyFormat = classifySupabaseKey(resolvedSecretKey);
const hasValidSecretKey =
  secretKeyFormat === 'sb_secret' || secretKeyFormat === 'jwt';

export const allowedOrigins = raw.CLIENT_ORIGIN.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port: raw.PORT,
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === 'production',
  clientOrigins: allowedOrigins,
  supabase: {
    url: raw.SUPABASE_URL,
    anonKey: raw.SUPABASE_ANON_KEY,
    anonKeyFormat: classifySupabaseKey(raw.SUPABASE_ANON_KEY),
    secretKey: hasValidSecretKey ? resolvedSecretKey : '',
    secretKeyFormat,
    hasValidSecretKey,
    databaseUrl: raw.DATABASE_URL,
  },
  gemini: {
    apiKey: raw.GEMINI_API_KEY,
    model: raw.GEMINI_MODEL,
    fallbackModel: raw.GEMINI_FALLBACK_MODEL,
    timeoutMs: raw.GEMINI_TIMEOUT_MS,
  },
} as const;
