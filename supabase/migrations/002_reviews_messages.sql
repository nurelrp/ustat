-- Reviews after a finished deal, and messages inside a request. Safe to re-run.

-- ───────── reviews: one per finished request, written by its client about the developer who did it ─────────
create table if not exists public.reviews (
  id         bigint generated always as identity primary key,
  request    bigint not null unique references public.requests(id) on delete cascade,
  dev        uuid not null references public.profiles(id) on delete cascade,
  client     uuid not null references public.profiles(id) on delete cascade,
  rating     smallint not null check (rating between 1 and 5),
  text       text not null default '' check (char_length(text) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists reviews_dev on public.reviews(dev, created_at desc);

alter table public.reviews enable row level security;
drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews for select using (true);
drop policy if exists reviews_insert on public.reviews;
create policy reviews_insert on public.reviews for insert to authenticated with check (
  client = auth.uid() and exists (
    select 1 from requests r
    where r.id = request and r.client = auth.uid() and r.status = 'done' and r.taken_by = dev
  )
);
revoke update, delete on public.reviews from anon, authenticated;

-- ───────── messages: the client and the developers taking part in a request talk on the site ─────────
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  request    bigint not null references public.requests(id) on delete cascade,
  author     uuid not null references public.profiles(id) on delete cascade,
  -- for the client: which developer the message is for (each developer has a private thread with the client)
  dev        uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_thread on public.messages(request, dev, created_at);

-- a developer takes part in a request when they answered it or were chosen for it
create or replace function public.in_thread(req bigint, thread_dev uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from requests r
    where r.id = req and (
      r.client = auth.uid()
      or (thread_dev = auth.uid() and (r.taken_by = auth.uid() or exists (
        select 1 from responses x where x.request = r.id and x.dev = auth.uid())))
    )
  ) and exists (select 1 from responses x where x.request = req and x.dev = thread_dev
                union all select 1 from requests r where r.id = req and r.taken_by = thread_dev);
$$;

alter table public.messages enable row level security;
drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages for select to authenticated using (public.in_thread(request, dev));
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (author = auth.uid() and public.in_thread(request, dev));
revoke update, delete on public.messages from anon, authenticated;
