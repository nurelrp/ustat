-- Portfolio design chosen by the specialist (see lib/themes.js). Safe to re-run.
alter table public.profiles add column if not exists theme text not null default 'noir';
alter table public.profiles drop constraint if exists profiles_theme_check;
alter table public.profiles add constraint profiles_theme_check
  check (theme in ('noir', 'paper', 'neon', 'sunset', 'mint', 'swiss', 'ocean', 'candy', 'forest', 'terminal'));
grant update (theme) on public.profiles to authenticated;
