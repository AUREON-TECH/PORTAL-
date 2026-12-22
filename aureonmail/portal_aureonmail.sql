-- AUREONMAIL + CONTROL + ligação preparada com a Aureon Base
-- Rodar 1x no Supabase do PORTAL X > SQL Editor.
create table if not exists public.portal_access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  aureonmail text,
  auth_email text,
  sala text not null,
  funcao text not null,
  status text not null default 'pendente' check (status in ('pendente','aprovado','recusado')),
  aureon_base_project text not null default 'portal-x',
  aureon_base_user_id uuid,
  aureon_base_status text not null default 'aguardando_projeto' check (aureon_base_status in ('aguardando_projeto','vinculado','desativado')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.portal_access_requests add column if not exists aureonmail text;
alter table public.portal_access_requests add column if not exists auth_email text;
alter table public.portal_access_requests add column if not exists aureon_base_project text not null default 'portal-x';
alter table public.portal_access_requests add column if not exists aureon_base_user_id uuid;
alter table public.portal_access_requests add column if not exists aureon_base_status text not null default 'aguardando_projeto';
update public.portal_access_requests
set aureonmail = lower(split_part(email,'@',1)) || '@aureonmail',
    auth_email = lower(email)
where aureonmail is null and lower(email) like '%@aureonmail.invalid';
create unique index if not exists portal_access_requests_one_pending
  on public.portal_access_requests(user_id) where status='pendente';
create unique index if not exists portal_access_requests_aureonmail_unique
  on public.portal_access_requests(lower(aureonmail)) where aureonmail is not null and status in ('pendente','aprovado');
alter table public.portal_access_requests enable row level security;
grant select, insert, update on public.portal_access_requests to authenticated;
drop policy if exists "pedir acesso proprio" on public.portal_access_requests;
create policy "pedir acesso proprio" on public.portal_access_requests
  for insert to authenticated with check (auth.uid()=user_id and status='pendente');
drop policy if exists "ver pedido proprio ou dono" on public.portal_access_requests;
create policy "ver pedido proprio ou dono" on public.portal_access_requests
  for select to authenticated using (auth.uid()=user_id or exists(select 1 from public.portal_owners o where o.user_id=auth.uid()));
drop policy if exists "dono decide pedido" on public.portal_access_requests;
create policy "dono decide pedido" on public.portal_access_requests
  for update to authenticated using (exists(select 1 from public.portal_owners o where o.user_id=auth.uid()))
  with check (exists(select 1 from public.portal_owners o where o.user_id=auth.uid()));
insert into public.portal_owners(user_id)
select id from auth.users where lower(email) in ('raphaelbueno@gmail.com','raphaelbueno.captacao@gmail.com','aureonsaassuporte@gmail.com')
on conflict do nothing;
