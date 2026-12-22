-- CHAT DA EQUIPE do PORTAL X — ativar uma vez só no Supabase → SQL Editor.
-- Só membro ativo aprovado por Raphael (ou o dono) lê e posta.
create table if not exists public.portal_chat_messages(
  id uuid primary key default gen_random_uuid(),
  group_id text not null check (group_id in ('geral','dreams-house','romantic','capital','san-sossi','lideres')),
  user_id uuid not null,
  author_name text not null,
  sala text,
  funcao text,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists portal_chat_messages_group_time
  on public.portal_chat_messages(group_id, created_at desc);
create table if not exists public.portal_chat_settings(
  group_id text primary key,
  aviso text,
  silenciado boolean not null default false,
  quem_posta text not null default 'todos' check (quem_posta in ('todos','lideres','raphael')),
  updated_at timestamptz not null default now()
);
alter table public.portal_chat_messages enable row level security;
alter table public.portal_chat_settings enable row level security;
grant select, insert, delete on public.portal_chat_messages to authenticated;
grant select, insert, update on public.portal_chat_settings to authenticated;

create or replace function public.portal_chat_is_member()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.portal_owners o where o.user_id=auth.uid())
      or exists(select 1 from public.portal_members m where m.user_id=auth.uid() and m.active);
$$;
create or replace function public.portal_chat_is_owner()
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.portal_owners o where o.user_id=auth.uid());
$$;
create or replace function public.portal_chat_is_leader()
returns boolean language sql stable security definer set search_path=public as $$
  select public.portal_chat_is_owner()
      or exists(select 1 from public.portal_access_requests r
                where r.user_id=auth.uid() and r.status='aprovado'
                  and (r.funcao ilike '%lider%' or r.funcao ilike '%líder%'
                    or r.funcao ilike '%gerente%' or r.funcao ilike '%coordenador%'));
$$;

drop policy if exists "chat ler equipe aprovada" on public.portal_chat_messages;
create policy "chat ler equipe aprovada" on public.portal_chat_messages
  for select to authenticated
  using (public.portal_chat_is_member()
         and (group_id <> 'lideres' or public.portal_chat_is_leader()));
drop policy if exists "chat postar equipe aprovada" on public.portal_chat_messages;
create policy "chat postar equipe aprovada" on public.portal_chat_messages
  for insert to authenticated
  with check (auth.uid()=user_id and public.portal_chat_is_member()
         and (group_id <> 'lideres' or public.portal_chat_is_leader()));
drop policy if exists "chat apagar dono ou autor" on public.portal_chat_messages;
create policy "chat apagar dono ou autor" on public.portal_chat_messages
  for delete to authenticated
  using (public.portal_chat_is_owner() or auth.uid()=user_id);
drop policy if exists "chat config ler equipe" on public.portal_chat_settings;
create policy "chat config ler equipe" on public.portal_chat_settings
  for select to authenticated using (public.portal_chat_is_member());
drop policy if exists "chat config dono edita" on public.portal_chat_settings;
create policy "chat config dono edita" on public.portal_chat_settings
  for all to authenticated
  using (public.portal_chat_is_owner()) with check (public.portal_chat_is_owner());

-- Tempo real entre aparelhos:
do $$ begin
  alter publication supabase_realtime add table public.portal_chat_messages;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.portal_chat_settings;
exception when duplicate_object then null; end $$;
