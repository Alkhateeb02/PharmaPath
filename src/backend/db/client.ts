import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Pool } from 'pg';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const databaseUrl = process.env.DATABASE_URL || '';

/**
 * Checks whether PostgreSQL or Supabase environment variables are properly configured.
 * Returns true if either local PostgreSQL (DATABASE_URL) or Supabase is configured.
 */
export function isDatabaseConfigured(): boolean {
  // Check for local PostgreSQL
  if (databaseUrl && databaseUrl.startsWith('postgresql://')) {
    return true;
  }
  // Check for Supabase
  return Boolean(
    supabaseUrl &&
    supabaseUrl.startsWith('https://') &&
    (supabaseAnonKey || supabaseServiceKey)
  );
}

/**
 * Alias for backward compatibility
 */
export const isSupabaseConfigured = isDatabaseConfigured;

// PostgreSQL connection pool for local database
let pgPool: Pool | null = null;

export function getPgPool(): Pool {
  if (!pgPool) {
    if (!databaseUrl) {
      throw new Error('DATABASE_URL is not configured');
    }
    pgPool = new Pool({
      connectionString: databaseUrl,
    });
  }
  return pgPool;
}

/**
 * Client for server-side operations requiring full database privileges
 * (bypassing RLS when executing administrative backend logic).
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseServiceKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Standard client for user-scoped operations respecting RLS.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }
  return createClient(supabaseUrl, supabaseAnonKey);
}
