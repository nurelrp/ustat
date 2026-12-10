// Deletes throwaway test accounts (*@ustat.test) and their uploaded images.
import { createClient } from '@supabase/supabase-js';
const a = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data } = await a.auth.admin.listUsers({ perPage: 1000 });
for (const u of data.users.filter(u => u.email?.endsWith('@ustat.test'))) {
  const { data: files } = await a.storage.from('media').list(u.id);
  if (files?.length) await a.storage.from('media').remove(files.map(f => `${u.id}/${f.name}`));
  await a.auth.admin.deleteUser(u.id);
  console.log('deleted', u.email, 'files', files?.length || 0);
}
