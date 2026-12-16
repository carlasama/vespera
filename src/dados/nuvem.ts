import type { SupabaseClient } from '@supabase/supabase-js';

const endereco = import.meta.env.VITE_SUPABASE_URL;
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** A conta só aparece quando o app foi publicado com o endereço do Supabase. */
export const nuvemDisponivel = !!(endereco && chave);

let cliente: Promise<SupabaseClient> | null = null;

/**
 * O cliente do Supabase é carregado só quando alguém usa a conta: quem usa só no aparelho
 * não baixa nem executa esse código.
 */
export function nuvem(): Promise<SupabaseClient> {
  if (!endereco || !chave) return Promise.reject(new Error('Conta indisponível nesta versão.'));
  cliente ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(endereco, chave, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'vespera-sessao' },
    }),
  );
  return cliente;
}
