import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  CLIENT_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  SUPABASE_URL: z.string().trim().optional().default(''),
  SUPABASE_ANON_KEY: z.string().trim().optional().default(''),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().optional().default(''),
  DATABASE_URL: z.string().trim().optional().default(''),
  GEMINI_API_KEY: z.string().trim().optional().default(''),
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
    serviceRoleKey: raw.SUPABASE_SERVICE_ROLE_KEY,
    databaseUrl: raw.DATABASE_URL,
  },
  gemini: {
    apiKey: raw.GEMINI_API_KEY,
  },
} as const;
