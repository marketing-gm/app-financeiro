-- Registro de erros do próprio sistema, exibido no sininho do cabeçalho.
--
-- Substitui a ideia de um serviço externo de monitoramento: os erros ficam
-- no nosso banco e só quem é administrador da plataforma os enxerga. Nenhum
-- dado financeiro entra aqui: o servidor grava apenas o erro técnico (texto
-- já sem e-mails, números longos e chaves), a rota e um código de correlação.
--
-- Erros iguais são agrupados (mesma impressão digital): em vez de uma linha
-- por ocorrência, a linha existente ganha a contagem e a hora da última vez.
-- Nada aqui mexe em sessões nem em conexões de IA.

-- Quem pode ver o painel. Sem policies: ninguém lê nem altera pela API; a
-- tabela é consultada apenas por is_platform_admin() e mantida por SQL.
create table platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table platform_admins enable row level security;
revoke all on platform_admins from anon, authenticated;

-- Quem criou o sistema é a conta mais antiga. Outros administradores:
--   insert into platform_admins select id from auth.users where email = '...';
insert into platform_admins (user_id)
select id from auth.users order by created_at asc limit 1
on conflict do nothing;

create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from platform_admins where user_id = auth.uid()
  );
$$;

revoke execute on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

create table error_events (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique check (char_length(fingerprint) <= 100),
  source text not null check (source in ('server', 'browser')),
  location text not null check (char_length(location) <= 200),
  message text not null check (char_length(message) <= 1000),
  stack text check (char_length(stack) <= 4000),
  path text check (char_length(path) <= 300),
  digest text check (char_length(digest) <= 100),
  occurrences integer not null default 1 check (occurrences > 0),
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index error_events_open_idx
  on error_events (last_seen_at desc) where resolved_at is null;
create index error_events_last_seen_idx on error_events (last_seen_at);

alter table error_events enable row level security;

create policy error_events_select_admin on error_events
  for select to authenticated using (public.is_platform_admin());

create policy error_events_update_admin on error_events
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Administrador só marca como resolvido; o conteúdo do erro não se edita.
revoke insert, update, delete on error_events from anon, authenticated;
grant select on error_events to authenticated;
grant update (resolved_at) on error_events to authenticated;

-- Grava (ou soma) um erro. Chamada somente pelo servidor, com a chave
-- administrativa; ninguém logado consegue executá-la.
create function public.log_error(
  p_fingerprint text,
  p_source text,
  p_location text,
  p_message text,
  p_stack text,
  p_path text,
  p_digest text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into error_events (
    fingerprint, source, location, message, stack, path, digest
  )
  values (
    left(p_fingerprint, 100), p_source, left(p_location, 200),
    left(p_message, 1000), left(p_stack, 4000), left(p_path, 300),
    left(p_digest, 100)
  )
  on conflict (fingerprint) do update
    set occurrences = error_events.occurrences + 1,
        last_seen_at = now(),
        -- Voltou a acontecer: reabre se já estava resolvido.
        resolved_at = null,
        path = coalesce(excluded.path, error_events.path),
        digest = coalesce(excluded.digest, error_events.digest);

  -- Manutenção: guarda 90 dias e no máximo 500 tipos de erro.
  delete from error_events where last_seen_at < now() - interval '90 days';
  delete from error_events
   where id in (
     select id from error_events
      order by last_seen_at desc offset 500
   );
end;
$$;

revoke execute on function public.log_error(
  text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.log_error(
  text, text, text, text, text, text, text
) to service_role;
