-- PORTAL X: pedidos de acesso dos profissionais (rodar 1x no Supabase > SQL Editor)
create table if not exists public.portal_access_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  sala text not null,
  funcao text not null,
  status text not null default 'pendente' check (status in ('pendente','aprovado','recusado')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists portal_access_requests_one_pending
  on public.portal_access_requests(user_id) where status='pendente';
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

-- Dono/admin principal nunca pendente: garante Raphael em portal_owners
insert into public.portal_owners(user_id)
select id from auth.users where lower(email) in ('raphaelbueno@gmail.com','raphaelbueno.captacao@gmail.com','aureonsaassuporte@gmail.com')
on conflict do nothing;
