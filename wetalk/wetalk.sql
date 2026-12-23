-- ZAPOU — grupos criados pelo Raphael, equipe entra se quiser.
-- Rodar 1x no Supabase do PORTAL X (projeto captaPro) → SQL Editor → colar → Run.
-- Não apaga mensagens nem grupos atuais (GERAL, salas e LÍDERES continuam).
create table if not exists public.portal_chat_groups(
  id text primary key,
  name text not null check (char_length(name) between 2 and 60),
  icon text not null default '💬',
  color text not null default 'linear-gradient(135deg,#f0cd8a,#b9822e)',
  description text,
  archived boolean not null default false,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.portal_chat_members(
  group_id text not null references public.portal_chat_groups(id) on delete cascade,
  user_id uuid not null,
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id)
);
alter table public.portal_chat_groups enable row level security;
alter table public.portal_chat_members enable row level security;
grant select, insert, update, delete on public.portal_chat_groups to authenticated;
grant select, insert, delete on public.portal_chat_members to authenticated;

-- mensagens passam a aceitar os grupos novos (antes só os 6 fixos)
alter table public.portal_chat_messages drop constraint if exists portal_chat_messages_group_id_check;

create or replace function public.portal_chat_can_access_group(gid text)
returns boolean language sql stable security definer set search_path=public as $$
  select public.portal_chat_is_owner()
    or (gid in ('geral','dreams-house','romantic','capital','san-sossi')
        and public.portal_chat_is_member())
    or (gid='lideres' and public.portal_chat_is_leader())
    or exists(select 1 from public.portal_chat_members m
              where m.group_id=gid and m.user_id=auth.uid()
                and public.portal_chat_is_member());
$$;

drop policy if exists "grupos ler equipe aprovada" on public.portal_chat_groups;
create policy "grupos ler equipe aprovada" on public.portal_chat_groups
  for select to authenticated using (public.portal_chat_is_member());
drop policy if exists "grupos dono cria e edita" on public.portal_chat_groups;
create policy "grupos dono cria e edita" on public.portal_chat_groups
  for all to authenticated
  using (public.portal_chat_is_owner()) with check (public.portal_chat_is_owner());

drop policy if exists "membros ler equipe aprovada" on public.portal_chat_members;
create policy "membros ler equipe aprovada" on public.portal_chat_members
  for select to authenticated using (public.portal_chat_is_member());
drop policy if exists "membro entra se quiser" on public.portal_chat_members;
create policy "membro entra se quiser" on public.portal_chat_members
  for insert to authenticated
  with check (auth.uid()=user_id and public.portal_chat_is_member());
drop policy if exists "membro sai quando quiser" on public.portal_chat_members;
create policy "membro sai quando quiser" on public.portal_chat_members
  for delete to authenticated
  using (auth.uid()=user_id or public.portal_chat_is_owner());

-- ler/postar: grupo novo só quem entrou; LÍDERES continua restrito
drop policy if exists "chat ler equipe aprovada" on public.portal_chat_messages;
create policy "chat ler equipe aprovada" on public.portal_chat_messages
  for select to authenticated using (public.portal_chat_can_access_group(group_id));
drop policy if exists "chat postar equipe aprovada" on public.portal_chat_messages;
create policy "chat postar equipe aprovada" on public.portal_chat_messages
  for insert to authenticated
  with check (auth.uid()=user_id and public.portal_chat_can_access_group(group_id));

do $$ begin
  alter publication supabase_realtime add table public.portal_chat_groups;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.portal_chat_members;
exception when duplicate_object then null; end $$;

-- ===== WeTalk: perfis + arquivos =====
create table if not exists public.portal_chat_profiles(
  user_id uuid primary key,
  display_name text,
  username text unique,
  bio text,
  avatar_url text,
  updated_at timestamptz not null default now()
);
alter table public.portal_chat_profiles enable row level security;
grant select, insert, update on public.portal_chat_profiles to authenticated;
drop policy if exists "perfis ler equipe" on public.portal_chat_profiles;
create policy "perfis ler equipe" on public.portal_chat_profiles for select to authenticated using (public.portal_chat_is_member());
drop policy if exists "perfil proprio escreve" on public.portal_chat_profiles;
create policy "perfil proprio escreve" on public.portal_chat_profiles for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id and public.portal_chat_is_member());
insert into storage.buckets(id,name,public) values('wetalk-files','wetalk-files',true) on conflict(id) do nothing;
drop policy if exists "wetalk arquivos enviar equipe" on storage.objects;
create policy "wetalk arquivos enviar equipe" on storage.objects for insert to authenticated with check (bucket_id='wetalk-files' and public.portal_chat_is_member());
drop policy if exists "wetalk arquivos ler" on storage.objects;
create policy "wetalk arquivos ler" on storage.objects for select to public using (bucket_id='wetalk-files');
