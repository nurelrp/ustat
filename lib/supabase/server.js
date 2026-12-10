import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_URL, SUPABASE_KEY } from './env';

// Client acting as the signed-in visitor: every query goes through row level security.
export async function supabase() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        // Server Components cannot set cookies; the proxy refreshes the session instead.
        try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch {}
      },
    },
  });
}

// The visitor's account and profile row, or nulls for guests.
export async function viewer() {
  const db = await supabase();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { db, user: null, me: null };
  const { data: me } = await db.from('profiles').select('*').eq('id', user.id).single();
  return { db, user, me };
}
