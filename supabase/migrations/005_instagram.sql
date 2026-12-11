-- Second contact method: an Instagram username next to Telegram.
alter table public.profiles
  add column if not exists instagram text
  check (instagram ~ '^[A-Za-z0-9._]{1,30}$');

grant update (instagram) on public.profiles to authenticated;
