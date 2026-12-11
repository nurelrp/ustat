-- Daily counter of AI assistant requests per specialist, to keep the Claude API bill predictable.
-- Only the server (service role) reads and writes it. Safe to re-run.
create table if not exists public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day     date not null,
  turns   integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;

-- atomically count one more request and return the new total for today (Bishkek time)
create or replace function public.ai_bump(uid uuid) returns integer
language sql security definer set search_path = public as $$
  insert into ai_usage (user_id, day, turns) values (uid, (now() at time zone 'Asia/Bishkek')::date, 1)
  on conflict (user_id, day) do update set turns = ai_usage.turns + 1
  returning turns;
$$;
revoke execute on function public.ai_bump(uuid) from public, anon, authenticated;
