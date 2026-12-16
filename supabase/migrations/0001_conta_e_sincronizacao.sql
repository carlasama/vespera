-- Véspera · fase 2: conta e sincronização.
-- Como aplicar: Supabase → SQL Editor → New query → colar este arquivo inteiro → Run.
-- Pode rodar de novo sem problema (só cria o que ainda não existe).
--
-- Privacidade (LGPD): só o necessário para o método. Nenhum nome, idade, diagnóstico ou localização.
-- Toda tabela tem user_id e RLS "só o dono": cada pessoa só lê e escreve as próprias linhas.
-- Apagar a conta apaga tudo em cascata, na hora.

-- ---------- Preferências e consentimento ----------
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  evening_start text not null check (evening_start ~ '^\d{2}:\d{2}$'),
  bedtime text not null check (bedtime ~ '^\d{2}:\d{2}$'),
  bedtime_plan jsonb,
  bedtime_plan_declined boolean not null default false,
  consented_at timestamptz not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  changed_at timestamptz not null default clock_timestamp()
);

-- ---------- O hábito e o plano se-então ----------
create table if not exists public.habits (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  minimal_version text not null check (char_length(minimal_version) <= 160),
  trigger_cue text not null check (char_length(trigger_cue) between 1 and 80),
  habit_time text not null check (habit_time ~ '^\d{2}:\d{2}$'),
  first_action text not null check (char_length(first_action) between 1 and 80),
  status text not null check (status in ('ativo', 'firme', 'arquivado')),
  started_on date not null,
  updated_at timestamptz not null,
  changed_at timestamptz not null default clock_timestamp()
);
-- Um hábito por vez: no máximo um "ativo" por pessoa.
create unique index if not exists habits_um_ativo on public.habits (user_id) where status = 'ativo';

-- ---------- Itens do checklist da véspera ----------
create table if not exists public.prep_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 60),
  position int not null,
  active boolean not null default true,
  updated_at timestamptz not null,
  changed_at timestamptz not null default clock_timestamp()
);

-- ---------- Um registro por hábito por dia (a véspera de terça fica no registro de quarta) ----------
create table if not exists public.day_logs (
  id text primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habits (id) on delete cascade,
  day date not null,
  prepared_item_ids text[] not null default '{}',
  went_to_bed_at timestamptz,
  result text check (result in ('fiz', 'nao-deu')),
  reason text check (char_length(reason) <= 40),
  logged_at timestamptz,
  updated_at timestamptz not null,
  changed_at timestamptz not null default clock_timestamp(),
  unique (habit_id, day)
);

create index if not exists profiles_changed on public.profiles (user_id, changed_at);
create index if not exists habits_changed on public.habits (user_id, changed_at);
create index if not exists prep_items_changed on public.prep_items (user_id, changed_at);
create index if not exists day_logs_changed on public.day_logs (user_id, changed_at);

-- ---------- Sincronização: a mudança mais recente vence ----------
-- updated_at vem do aparelho (hora do toque); changed_at é do servidor (para buscar o que mudou).
-- Uma escrita mais antiga que a que já está no servidor é ignorada em silêncio.
create or replace function public.vespera_antes_de_gravar()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.updated_at < old.updated_at then
      return null;
    end if;
    new.user_id := old.user_id; -- uma linha nunca muda de dono
  end if;
  new.changed_at := clock_timestamp();
  return new;
end;
$$;

do $$
declare t text;
begin
  foreach t in array array['profiles', 'habits', 'prep_items', 'day_logs'] loop
    execute format('drop trigger if exists vespera_antes_de_gravar on public.%I', t);
    execute format(
      'create trigger vespera_antes_de_gravar before insert or update on public.%I
         for each row execute function public.vespera_antes_de_gravar()', t);
  end loop;
end;
$$;

-- ---------- RLS: só o dono ----------
do $$
declare t text;
begin
  foreach t in array array['profiles', 'habits', 'prep_items', 'day_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "so o dono" on public.%I', t);
    execute format(
      'create policy "so o dono" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;

-- ---------- Apagar a conta: login e todos os dados, na hora ----------
create or replace function public.delete_my_account()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
