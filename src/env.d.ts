interface ImportMetaEnv {
  /** Endereço do projeto Supabase (https://<ref>.supabase.co). Sem ele, a conta fica escondida. */
  readonly VITE_SUPABASE_URL?: string;
  /** Chave pública (anon) do Supabase. Pode ir no código: quem protege os dados é o RLS. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
