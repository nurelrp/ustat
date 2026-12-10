import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { SUPABASE_URL, SUPABASE_KEY } from '@/lib/supabase/env';

// Keeps the Supabase login fresh: refreshes the access token and writes the new cookies.
export async function proxy(request) {
  let response = NextResponse.next({ request });
  const db = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await db.auth.getUser();
  return response;
}

export const config = {
  // skip static files and images; run for pages and server actions
  matcher: ['/((?!_next/static|_next/image|img/|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg)$).*)'],
};
