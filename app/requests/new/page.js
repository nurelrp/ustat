import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { createRequest } from '@/app/actions';
import Form from '@/components/Form';

export const metadata = { title: 'Новая заявка' };

export default async function NewRequest({ searchParams }) {
  const { to = '' } = await searchParams;
  const { db, user } = await viewer();
  if (!user) redirect('/login?next=' + encodeURIComponent('/requests/new' + (to ? `?to=${to}` : '')));
  const [{ data: dev }, { data: contact }] = await Promise.all([
    to ? db.from('profiles').select('name, title').eq('slug', to).maybeSingle() : { data: null },
    db.from('contacts').select('value').eq('user_id', user.id).maybeSingle(),
  ]);
  return (
    <main className="wrap narrow">
      <section className="card pane">
        <p className="eyebrow">{dev ? 'Личный запрос' : 'Заявка на доску'}</p>
        <h1>{dev ? `Запрос для ${dev.name}` : 'Опишите задачу'}</h1>
        <p className="muted">
          {dev
            ? `Запрос увидит только ${dev.name}. Специалист ответит с ценой и сроком.`
            : 'Заявку увидят все специалисты. Они откликнутся с ценой и сроком, а вы выберете исполнителя.'}
        </p>
        <Form action={createRequest} submit="Отправить">
          <input type="hidden" name="to" value={dev ? to : ''} />
          <label>Что нужно сделать<input name="title" required minLength={5} maxLength={120} placeholder="Лендинг для кофейни" /></label>
          <label>Подробности<textarea name="description" rows="6" required minLength={20} maxLength={3000} placeholder="Какие страницы, что на них, есть ли пример сайта, который нравится, к какому сроку нужно" /></label>
          <label>Бюджет, сом<input name="budget" inputMode="numeric" placeholder="Например, 5000" /><small>Необязательно</small></label>
          <label>Telegram или телефон<input name="contact" defaultValue={contact?.value || ''} required minLength={3} maxLength={120} placeholder="@username или +996 …" /><small>Его увидит только выбранный вами специалист</small></label>
        </Form>
      </section>
    </main>
  );
}
