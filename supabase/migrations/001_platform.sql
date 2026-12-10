-- Ustat platform schema: accounts, portfolios, works, client requests, responses, subscription payments.
-- Safe to re-run: every object is created only if missing, policies are dropped and recreated.

-- ───────── profiles: one row per account (client or developer) ─────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  role        text not null check (role in ('client', 'dev')),
  name        text not null default '' check (char_length(name) <= 80),
  slug        text unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,30}$'),
  title       text not null default '' check (char_length(title) <= 80),
  about       text not null default '' check (char_length(about) <= 1500),
  photo_url   text,
  experience  text not null default '' check (char_length(experience) <= 40),
  price_from  integer check (price_from >= 0),
  price_to    integer check (price_to >= 0),
  remote      boolean not null default true,
  languages   text[] not null default '{}',
  skills      text[] not null default '{}',
  services    jsonb not null default '[]',
  telegram    text check (telegram ~ '^[A-Za-z0-9_]{4,32}$'),
  -- set only by the trigger (first-time trial) and by the admin (paid months); users cannot write these
  paid_until  timestamptz,
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now()
);

-- contact details of clients, shown only to the developer they chose
create table if not exists public.contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  value   text not null check (char_length(value) between 3 and 120)
);

create table if not exists public.works (
  id         bigint generated always as identity primary key,
  owner      uuid not null references public.profiles(id) on delete cascade,
  title      text not null check (char_length(title) between 2 and 80),
  text       text not null default '' check (char_length(text) <= 800),
  url        text check (url ~ '^https?://'),
  image_url  text,
  tags       text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.requests (
  id          bigint generated always as identity primary key,
  client      uuid not null references public.profiles(id) on delete cascade,
  target      uuid references public.profiles(id) on delete set null,  -- null = open board
  title       text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 3000),
  budget      integer check (budget >= 0),
  status      text not null default 'open' check (status in ('open', 'in_work', 'done', 'cancelled')),
  taken_by    uuid references public.profiles(id) on delete set null,
  price       integer check (price >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.responses (
  id         bigint generated always as identity primary key,
  request    bigint not null references public.requests(id) on delete cascade,
  dev        uuid not null references public.profiles(id) on delete cascade,
  message    text not null check (char_length(message) between 5 and 1500),
  price      integer check (price >= 0),
  days       integer check (days between 1 and 365),
  created_at timestamptz not null default now(),
  unique (request, dev)
);

-- subscription payments confirmed by the admin: the history developers can see for themselves
create table if not exists public.payments (
  id         bigint generated always as identity primary key,
  dev        uuid not null references public.profiles(id) on delete cascade,
  amount     integer not null,
  months     integer not null default 1,
  note       text,
  created_at timestamptz not null default now()
);

create index if not exists works_owner on public.works(owner);
create index if not exists requests_status on public.requests(status, created_at desc);
create index if not exists requests_client on public.requests(client);
create index if not exists requests_target on public.requests(target);
create index if not exists responses_request on public.responses(request);

-- ───────── helpers ─────────
create or replace function public.is_active_dev(uid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = uid and role = 'dev' and paid_until > now());
$$;

-- a new auth user gets a profile; a developer's first registration starts the 7-day free trial
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data->>'role', 'client');
begin
  insert into profiles (id, role, name, paid_until)
  values (
    new.id,
    case when r = 'dev' then 'dev' else 'client' end,
    left(coalesce(new.raw_user_meta_data->>'name', ''), 80),
    case when r = 'dev' then now() + interval '7 days' end
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists requests_touch on public.requests;
create trigger requests_touch before update on public.requests
  for each row execute function public.touch_updated_at();

-- ───────── row level security ─────────
alter table public.profiles  enable row level security;
alter table public.contacts  enable row level security;
alter table public.works     enable row level security;
alter table public.requests  enable row level security;
alter table public.responses enable row level security;
alter table public.payments  enable row level security;

-- profiles: public portfolio data is readable by anyone; owners edit only the columns granted below
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (name, slug, title, about, photo_url, experience, price_from, price_to, remote,
              languages, skills, services, telegram) on public.profiles to authenticated;

-- contacts: the owner, and a developer who took one of the owner's requests
drop policy if exists contacts_own on public.contacts;
create policy contacts_own on public.contacts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists contacts_taker on public.contacts;
create policy contacts_taker on public.contacts for select to authenticated
  using (exists (select 1 from requests r where r.client = contacts.user_id and r.taken_by = auth.uid()));

-- works: public, owner-managed
drop policy if exists works_read on public.works;
create policy works_read on public.works for select using (true);
drop policy if exists works_write on public.works;
create policy works_write on public.works for all to authenticated
  using (owner = auth.uid()) with check (owner = auth.uid());

-- requests: open board requests are public; direct ones only for the client and the addressed developer
drop policy if exists requests_read on public.requests;
create policy requests_read on public.requests for select using (
  (target is null and status = 'open')
  or client = auth.uid() or target = auth.uid() or taken_by = auth.uid()
);
drop policy if exists requests_insert on public.requests;
create policy requests_insert on public.requests for insert to authenticated
  with check (client = auth.uid() and status = 'open' and taken_by is null and price is null);
drop policy if exists requests_update on public.requests;
create policy requests_update on public.requests for update to authenticated
  using (client = auth.uid()) with check (client = auth.uid());
revoke update on public.requests from anon, authenticated;
grant update (status, taken_by, price) on public.requests to authenticated;

-- responses: an active developer answers an open request they can see; the client sees all answers
drop policy if exists responses_read on public.responses;
create policy responses_read on public.responses for select to authenticated using (
  dev = auth.uid() or exists (select 1 from requests r where r.id = request and r.client = auth.uid())
);
drop policy if exists responses_insert on public.responses;
create policy responses_insert on public.responses for insert to authenticated with check (
  dev = auth.uid() and public.is_active_dev(auth.uid()) and exists (
    select 1 from requests r where r.id = request and r.status = 'open'
      and r.client <> auth.uid() and (r.target is null or r.target = auth.uid())
  )
);
drop policy if exists responses_delete on public.responses;
create policy responses_delete on public.responses for delete to authenticated using (dev = auth.uid());

-- payments: a developer reads their own history; only the admin (service role) writes
drop policy if exists payments_read on public.payments;
create policy payments_read on public.payments for select to authenticated using (dev = auth.uid());
revoke insert, update, delete on public.payments from anon, authenticated;

-- ───────── storage: public bucket for avatars and work screenshots (uploads go through the server) ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
