// End-to-end check of the row level security rules with throwaway accounts (deleted at the end unless KEEP=1).
import { createClient } from '@supabase/supabase-js';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(URL_, process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const PW = 'Test-password-123';
let fails = 0;
const check = (name, ok) => { console.log(ok ? 'PASS' : 'FAIL', name); if (!ok) fails++; };

async function account(email, role, name) {
  const { data: list } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const old = list.users.find(u => u.email === email);
  if (old) await admin.auth.admin.deleteUser(old.id);
  const { data, error } = await admin.auth.admin.createUser({ email, password: PW, email_confirm: true, user_metadata: { role, name } });
  if (error) throw error;
  const c = createClient(URL_, KEY, { auth: { persistSession: false } });
  await c.auth.signInWithPassword({ email, password: PW });
  return { id: data.user.id, c };
}

const dev1 = await account('rls-dev1@ustat.test', 'dev', 'Тест Дев Один');
const dev2 = await account('rls-dev2@ustat.test', 'dev', 'Тест Дев Два');
const cli = await account('rls-client@ustat.test', 'client', 'Тест Заказчик');

const { data: p1 } = await dev1.c.from('profiles').select('*').eq('id', dev1.id).single();
check('trigger made dev profile with 7-day trial', p1.role === 'dev' && Math.round((new Date(p1.paid_until) - Date.now()) / 864e5) === 7);
const { data: pc } = await cli.c.from('profiles').select('*').eq('id', cli.id).single();
check('client has no trial', pc.role === 'client' && pc.paid_until === null);

let r = await dev1.c.from('profiles').update({ name: 'Дев Один', slug: 'rls-dev-one', title: 'Frontend' }).eq('id', dev1.id).select();
check('dev edits own profile', !r.error && r.data.length === 1);
r = await dev1.c.from('profiles').update({ paid_until: '2099-01-01' }).eq('id', dev1.id);
check('dev cannot extend own subscription', !!r.error);
r = await dev1.c.from('profiles').update({ is_admin: true }).eq('id', dev1.id);
check('dev cannot make self admin', !!r.error);
r = await dev1.c.from('profiles').update({ role: 'client' }).eq('id', dev1.id);
check('dev cannot change role', !!r.error);
r = await dev2.c.from('profiles').update({ name: 'hack' }).eq('id', dev1.id).select();
check('cannot edit someone else profile', !r.error && r.data.length === 0);

r = await dev1.c.from('works').insert({ owner: dev1.id, title: 'Работа' }).select().single();
check('dev adds own work', !r.error);
r = await dev2.c.from('works').insert({ owner: dev1.id, title: 'Чужая' });
check('cannot add work to another dev', !!r.error);

await cli.c.from('contacts').upsert({ user_id: cli.id, value: '@client_tg' });
const open = (await cli.c.from('requests').insert({ client: cli.id, title: 'Лендинг для теста', description: 'Нужен лендинг для проверки правил доступа' }).select().single()).data;
const direct = (await cli.c.from('requests').insert({ client: cli.id, target: dev1.id, title: 'Личный запрос', description: 'Личный запрос только для первого разработчика' }).select().single()).data;
check('client creates requests', !!open && !!direct);
r = await cli.c.from('requests').insert({ client: cli.id, title: 'Сразу в работе', description: 'Попытка создать заявку сразу в работе', status: 'in_work' });
check('cannot create request already in work', !!r.error);

r = await dev2.c.from('requests').select('id').eq('id', direct.id);
check('other dev cannot see direct request', r.data.length === 0);
r = await dev1.c.from('requests').select('id').eq('id', direct.id);
check('target dev sees direct request', r.data.length === 1);
const anon = createClient(URL_, KEY, { auth: { persistSession: false } });
r = await anon.from('requests').select('id').eq('id', open.id);
check('guests see open board request', r.data.length === 1);
r = await anon.from('requests').select('id').eq('id', direct.id);
check('guests cannot see direct request', r.data.length === 0);

r = await dev2.c.from('responses').insert({ request: direct.id, dev: dev2.id, message: 'Хочу взять' });
check('other dev cannot answer direct request', !!r.error);
r = await dev1.c.from('responses').insert({ request: direct.id, dev: dev1.id, message: 'Беру заказ', price: 3000 });
check('target dev answers direct request', !r.error); if (r.error) console.log(r.error);
r = await dev2.c.from('responses').insert({ request: open.id, dev: dev2.id, message: 'Сделаю за неделю', price: 5000, days: 7 }).select().single();
check('dev answers open request', !r.error);
const resp2 = r.data;
r = await cli.c.from('responses').insert({ request: open.id, dev: cli.id, message: 'Клиент' });
check('client cannot answer', !!r.error);

r = await dev1.c.from('responses').select('id').eq('request', open.id);
check('dev cannot read competitors responses', r.data.length === 0);
r = await cli.c.from('responses').select('id').eq('request', open.id);
check('client reads responses to own request', r.data.length === 1);

r = await dev2.c.from('contacts').select('value').eq('user_id', cli.id);
check('client contact hidden before choice', r.data.length === 0);
r = await dev2.c.from('requests').update({ status: 'in_work', taken_by: dev2.id }).eq('id', open.id).select();
check('dev cannot take request by himself', r.data?.length === 0 || !!r.error);
r = await cli.c.from('requests').update({ status: 'in_work', taken_by: resp2.dev, price: resp2.price }).eq('id', open.id).select();
check('client chooses developer', !r.error && r.data.length === 1);
r = await dev2.c.from('contacts').select('value').eq('user_id', cli.id);
check('chosen dev sees client contact', r.data.length === 1 && r.data[0].value === '@client_tg');
r = await dev1.c.from('contacts').select('value').eq('user_id', cli.id);
check('other dev still cannot see contact', r.data.length === 0);
r = await anon.from('requests').select('id').eq('id', open.id);
check('request in work leaves public board', r.data.length === 0);

// messages: a private thread per (request, developer)
r = await cli.c.from('messages').insert({ request: open.id, dev: dev2.id, author: cli.id, body: 'Когда начнёте?' });
check('client writes to chosen dev', !r.error);
r = await dev2.c.from('messages').insert({ request: open.id, dev: dev2.id, author: dev2.id, body: 'Завтра' });
check('dev answers in own thread', !r.error);
r = await dev1.c.from('messages').select('id').eq('request', open.id);
check('outsider dev cannot read the thread', r.data.length === 0);
r = await dev1.c.from('messages').insert({ request: open.id, dev: dev1.id, author: dev1.id, body: 'Я тоже могу' });
check('dev who did not answer cannot start a thread', !!r.error);
r = await dev1.c.from('messages').insert({ request: open.id, dev: dev2.id, author: cli.id, body: 'подделка' });
check('cannot write as someone else', !!r.error);
r = await cli.c.from('messages').insert({ request: open.id, dev: dev1.id, author: cli.id, body: 'Вам' });
check('client cannot open a thread with a dev who did not answer', !!r.error);
r = await dev1.c.from('messages').insert({ request: direct.id, dev: dev1.id, author: dev1.id, body: 'Вопрос по ТЗ' });
check('responding dev writes on direct request', !r.error);
r = await cli.c.from('messages').select('id').eq('request', open.id);
check('client reads the thread', r.data.length === 2);
r = await anon.from('messages').select('id');
check('guests see no messages', !r.data?.length);
r = await dev2.c.from('messages').update({ body: 'изменено' }).eq('request', open.id).select();
check('messages cannot be edited', !!r.error || r.data.length === 0);

// reviews: only the client, only after the job is done, only about the dev who did it
r = await cli.c.from('reviews').insert({ request: open.id, dev: dev2.id, client: cli.id, rating: 5 });
check('no review while in work', !!r.error);
await cli.c.from('requests').update({ status: 'done' }).eq('id', open.id);
r = await dev2.c.from('reviews').insert({ request: open.id, dev: dev2.id, client: dev2.id, rating: 5 });
check('dev cannot review himself', !!r.error);
r = await cli.c.from('reviews').insert({ request: open.id, dev: dev1.id, client: cli.id, rating: 1 });
check('cannot review a dev who did not do the job', !!r.error);
r = await cli.c.from('reviews').insert({ request: open.id, dev: dev2.id, client: cli.id, rating: 6 });
check('rating above 5 rejected', !!r.error);
r = await cli.c.from('reviews').insert({ request: open.id, dev: dev2.id, client: cli.id, rating: 5, text: 'Отлично' });
check('client reviews finished job', !r.error); if (r.error) console.log(r.error);
r = await cli.c.from('reviews').insert({ request: open.id, dev: dev2.id, client: cli.id, rating: 4 });
check('only one review per request', !!r.error);
r = await anon.from('reviews').select('rating').eq('dev', dev2.id);
check('guests read reviews', r.data?.length === 1 && r.data[0].rating === 5);
r = await cli.c.from('reviews').update({ rating: 1 }).eq('request', open.id).select();
check('reviews cannot be edited', !!r.error || r.data.length === 0);

await admin.from('profiles').update({ paid_until: new Date(Date.now() - 864e5).toISOString() }).eq('id', dev2.id);
const open2 = (await cli.c.from('requests').insert({ client: cli.id, title: 'Вторая заявка', description: 'Проверка просроченной подписки разработчика' }).select().single()).data;
r = await dev2.c.from('responses').insert({ request: open2.id, dev: dev2.id, message: 'Хочу' });
check('expired dev cannot answer', !!r.error);
r = await dev1.c.from('payments').insert({ dev: dev1.id, amount: 500 });
check('dev cannot record a payment', !!r.error);

const up = await admin.storage.from('media').upload(`${dev1.id}/t.png`, Buffer.from('89504e470d0a1a0a', 'hex'), { contentType: 'image/png' });
check('storage bucket accepts images', !up.error);
await admin.storage.from('media').remove([`${dev1.id}/t.png`]);

if (!process.env.KEEP) for (const u of [dev1, dev2, cli]) await admin.auth.admin.deleteUser(u.id);
console.log(fails ? `${fails} FAILED` : 'ALL PASSED');
