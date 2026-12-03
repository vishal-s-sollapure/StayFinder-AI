import { AppError } from '../middleware/errorHandler';

const UNAVAILABLE_CODES = new Set([
  'PGRST000',
  'PGRST001',
  'PGRST002',
  'PGRST003',
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'ECONNRESET',
  'UND_ERR_CONNECT_TIMEOUT',
]);

export interface SupabaseLikeError {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
}

export function isSupabaseUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;

  const candidate = err as SupabaseLikeError;
  if (candidate.code && UNAVAILABLE_CODES.has(candidate.code)) {
    return true;
  }

  if (
    typeof candidate.status === 'number' &&
    (candidate.status === 502 || candidate.status === 503 || candidate.status === 504)
  ) {
    return true;
  }

  const msg = (candidate.message ?? '').toLowerCase();
  return (
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound') ||
    msg.includes('socket hang up') ||
    msg.includes('aborted')
  );
}

export function handleSupabaseQueryFailure(
  context: string,
  err: SupabaseLikeError
): never {
  console.error(
    `[StayFinder DB Error] ${context}:`,
    err.code ?? 'UNKNOWN_CODE',
    err.message ?? 'Database query failed'
  );
  throw new AppError(
    502,
    'DATABASE_QUERY_ERROR',
    `Database query failed while loading ${context}.`
  );
}
