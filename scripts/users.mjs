import { createClient } from '@supabase/supabase-js';
const a = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: { users } } = await a.auth.admin.listUsers({ perPage: 1000 });
const { data: profs } = await a.from('profiles').select('id, role, name, slug, title, paid_until, is_admin, created_at');
const { count: reqs } = await a.from('requests').select('*', { count: 'exact', head: true });
const { count: works } = await a.from('works').select('*', { count: 'exact', head: true });
console.log('users', users.length, 'requests', reqs, 'works', works);
for (const p of profs) { const u = users.find(x => x.id === p.id); console.log(p.role, '|', p.name, '|', p.slug, '|', p.title, '| admin', p.is_admin, '| paid', p.paid_until?.slice(0, 10), '| email domain', u?.email?.split('@')[1], '|', p.created_at.slice(0, 16)); }
