-- Run once in Supabase → SQL Editor
create table if not exists public.docs (
  collection text        not null,
  id         text        not null,
  data       jsonb       not null default '{}'::jsonb,
  deleted    boolean     not null default false,
  updated_at timestamptz not null default now(),
  primary key (collection, id)
);
create index if not exists docs_updated_idx on public.docs (updated_at);
-- Lock it down: no public/anon access. The server uses the secret key, which bypasses RLS.
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;

-- Public bucket for product / offer / blog images uploaded from /admin
insert into storage.buckets (id, name, public) values ('uploads', 'uploads', true)
on conflict (id) do update set public = true;
