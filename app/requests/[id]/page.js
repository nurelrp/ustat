import Link from 'next/link';
import { notFound } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { STATUS, fmtDate, isActive } from '@/lib/data';
import { fmtMoney } from '@/lib/profiles';
import { respond, choose, setStatus } from '@/app/actions';
import Form from '@/components/Form';

export const metadata = { title: 'Заявка' };

const DEV = 'id, name, slug, title, photo_url, telegram';

export default async function RequestPage({ params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { db, user, me } = await viewer();
  const { data: r } = await db.from('requests').select('*').eq('id', Number(id)).maybeSingle();
  if (!r) notFound();

  const owner = user?.id === r.client;
  const taker = user?.id === r.taken_by;
  const [{ data: client }, { data: responses }, { data: chosen }, { data: contact }] = await Promise.all([
    db.from('profiles').select('name').eq('id', r.client).single(),
    user ? db.from('responses').select(`*, profiles(${DEV})`).eq('request', r.id).order('created_at') : { data: [] },
    r.taken_by ? db.from('profiles').select(DEV).eq('id', r.taken_by).single() : { data: null },
    taker ? db.from('contacts').select('value').eq('user_id', r.client).maybeSingle() : { data: null },
  ]);
  const mine = responses?.find(x => x.dev === user?.id);

  return (
    <main className="wrap narrow">
      <section className="card pane">
        <div className="req-top">
          <p className="eyebrow">{r.target ? 'Личный запрос' : 'Заявка'} · {fmtDate(r.created_at)}</p>
          <span className={`status s-${r.status}`}>{STATUS[r.status]}</span>
        </div>
        <h1>{r.title}</h1>
        <p className="muted">Заказчик: {client?.name || 'без имени'}{r.budget != null && <> · бюджет <b>{fmtMoney(r.budget)} сом</b></>}</p>
        <p className="desc">{r.description}</p>

        {/* the deal: who works on it and for how much, visible to both sides */}
        {chosen && (
          <div className="deal">
            <p className="eyebrow">Исполнитель</p>
            <p><Link href={`/u/${chosen.slug}`}><b>{chosen.name}</b></Link> · {chosen.title}{r.price != null && <> · цена <b>{fmtMoney(r.price)} сом</b></>}</p>
            {owner && chosen.telegram && <a className="btn ghost" href={`https://t.me/${chosen.telegram}`} target="_blank" rel="noopener noreferrer">Написать исполнителю в Telegram</a>}
            {taker && <p>Контакт заказчика: <b>{contact?.value || 'не указан'}</b></p>}
          </div>
        )}

        {owner && (r.status === 'open' || r.status === 'in_work') && (
          <div className="cta">
            {r.status === 'in_work' && (
              <form action={setStatus}><input type="hidden" name="request" value={r.id} /><input type="hidden" name="status" value="done" /><button className="btn" type="submit">Работа выполнена</button></form>
            )}
            <form action={setStatus}><input type="hidden" name="request" value={r.id} /><input type="hidden" name="status" value="cancelled" /><button className="btn ghost" type="submit">Отменить заявку</button></form>
          </div>
        )}
      </section>

      {owner && (
        <section className="block">
          <h2 className="sh"><span>{responses?.length || 0}</span>Отклики</h2>
          {responses?.length ? (
            <ul className="resps">
              {responses.map(x => (
                <li className={'card resp' + (x.dev === r.taken_by ? ' picked' : '')} key={x.id}>
                  <div className="resp-who">
                    {/* eslint-disable-next-line @next/next/no-img-element -- avatar from Supabase Storage */}
                    {x.profiles?.photo_url ? <img src={x.profiles.photo_url} alt="" width="48" height="48" /> : <span className="avatar-ph sm">{x.profiles?.name?.[0] || '?'}</span>}
                    <div><Link href={`/u/${x.profiles?.slug}`}><b>{x.profiles?.name}</b></Link><small>{x.profiles?.title}</small></div>
                  </div>
                  <p>{x.message}</p>
                  <p className="muted">{x.price != null && <>Цена: <b>{fmtMoney(x.price)} сом</b> </>}{x.days != null && <>· срок: <b>{x.days} дн.</b></>}</p>
                  {r.status === 'open' && (
                    <form action={choose}><input type="hidden" name="request" value={r.id} /><input type="hidden" name="response" value={x.id} /><button className="btn" type="submit">Выбрать исполнителем</button></form>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="muted">Откликов пока нет. Специалисты увидят заявку и ответят.</p>}
        </section>
      )}

      {!owner && r.status === 'open' && (
        <section className="block">
          {mine ? (
            <div className="card pane"><p className="eyebrow">Ваш отклик</p><p>{mine.message}</p><p className="muted">Ждите: заказчик выбирает исполнителя.</p></div>
          ) : !user ? (
            <div className="card pane"><p>Чтобы откликнуться, <Link href={`/login?next=/requests/${r.id}`}>войдите</Link> как специалист или <Link href="/signup?role=dev">зарегистрируйтесь</Link>.</p></div>
          ) : me?.role !== 'dev' ? null : !isActive(me) ? (
            <div className="card pane"><p>Подписка не активна. Продлите её в <Link href="/cabinet">кабинете</Link>, чтобы откликаться.</p></div>
          ) : (
            <Form action={respond} submit="Откликнуться" className="form card pane">
              <h2>Ваш отклик</h2>
              <input type="hidden" name="request" value={r.id} />
              <label>Сообщение заказчику<textarea name="message" rows="4" required minLength={5} maxLength={1500} placeholder="Как вы сделаете задачу и почему подходите" /></label>
              <div className="row2">
                <label>Ваша цена, сом<input name="price" inputMode="numeric" /></label>
                <label>Срок, дней<input name="days" inputMode="numeric" /></label>
              </div>
            </Form>
          )}
        </section>
      )}
    </main>
  );
}
