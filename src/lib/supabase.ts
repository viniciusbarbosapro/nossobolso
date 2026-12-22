import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Chaves públicas do cliente (URL + anon/publishable key): seguras para o navegador,
// protegidas por RLS no Supabase. Permitem que o app funcione sem .env.local
// (por exemplo, em celular ou deploy estático), mantendo a possibilidade de override via env.
const DEFAULT_SUPABASE_URL = 'https://yoxmjvjxcmasfzbjlgwv.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'sb_publishable_TzI0EnD4uMaNso-erXCbVA_Qp6G1YkS';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env.local.'
    );
  }
  return supabase;
}
