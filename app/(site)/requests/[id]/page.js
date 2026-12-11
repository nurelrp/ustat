import Link from 'next/link';
import { notFound } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { STATUS, fmtDate, isActive } from '@/lib/data';
import { fmtMoney } from '@/lib/profiles';
import { respond, choose, setStatus, sendMessage, addReview } from '@/app/actions';
import Form from '@/components/Form';
import { tgUrl, igUrl } from '@/lib/contacts';

export const metadata = { title: 'Заявка' };

const DEV = 'id, name, slug, title, photo_url, telegram, instagram';

// Telegram and Instagram buttons for a developer; the first one can be the filled button.
function DevLinks({ dev, tgText, filled }) {
  return (
    <>
      {dev?.telegram && <a className={filled ? 'btn' : 'btn ghost'} href={tgUrl(dev.telegram)} target="_blank" rel="noopener noreferrer">{tgText}</a>}
      {dev?.instagram && <a className={filled && !dev.telegram ? 'btn' : 'btn ghost'} href={igUrl(dev.instagram)} target="_blank" rel="noopener noreferrer">Написать в Instagram</a>}
    </>
  );
}

// one private conversation between the client and one developer, inside the request
function Thread({ messages, me, request, dev, names, open }) {
  return (
    <details className="thread" open={open}>
      <summary>💬 Переписка{messages.length ? ` (${messages.length})` : ''}</summary>
      {messages.length > 0 && (
        <ol className="msgs">
          {messages.map(m => (
            <li key={m.id} className={m.author === me ? 'mine' : ''}>
              <b>{m.author === me ? 'Вы' : names[m.author] || 'Собеседник'}</b>
              <p>{m.body}</p>
              <small>{new Date(m.created_at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bishkek' })}</small>
            </li>
          ))}
        </ol>
      )}
      <Form action={sendMessage} submit="Отправить" className="form msg-form" resetOnOk>
        <input type="hidden" name="request" value={request} />
        <input type="hidden" name="dev" value={dev} />
        <textarea name="body" rows="2" required maxLength={2000} placeholder="Напишите сообщение…" aria-label="Сообщение" />
      </Form>
    </details>
  );
}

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
  const [{ data: messages }, { data: review }] = await Promise.all([
    user ? db.from('messages').select('*').eq('request', r.id).order('created_at') : { data: [] },
    db.from('reviews').select('rating, text').eq('request', r.id).maybeSingle(),
  ]);
  const thread = dev => (messages || []).filter(m => m.dev === dev);
  const names = { [r.client]: client?.name || 'Заказчик' };
  (responses || []).forEach(x => { names[x.dev] = x.profiles?.name; });
  if (chosen) names[chosen.id] = chosen.name;
  const canTalk = r.status !== 'cancelled';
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

        {/* the deal: who works on it; price and payment are agreed between them in Telegram */}
        {chosen && (
          <div className="deal">
            <p className="eyebrow">Исполнитель</p>
            <p><Link href={`/u/${chosen.slug}`}><b>{chosen.name}</b></Link> · {chosen.title}</p>
            <p className="muted">Цену и оплату вы обсуждаете напрямую в Telegram или Instagram — сайт в расчётах не участвует.</p>
            {owner && (chosen.telegram || chosen.instagram) && <div className="cta"><DevLinks dev={chosen} tgText="Написать исполнителю в Telegram" filled /></div>}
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

        {/* after the job: the client rates the developer; the review appears in the portfolio */}
        {r.status === 'done' && chosen && (
          review ? (
            <div className="review-box">
              <p className="eyebrow">Отзыв заказчика</p>
              <p className="stars-big" aria-label={`${review.rating} из 5`}>{'★'.repeat(review.rating)}<i>{'★'.repeat(5 - review.rating)}</i></p>
              {review.text && <p>«{review.text}»</p>}
            </div>
          ) : owner && (
            <Form action={addReview} submit="Оставить отзыв" className="form review-box">
              <p className="eyebrow">Как поработал {chosen.name}?</p>
              <input type="hidden" name="request" value={r.id} />
              <fieldset className="rate" aria-label="Оценка">
                {[5, 4, 3, 2, 1].map(v => (
                  <label key={v} title={`${v} из 5`}><input type="radio" name="rating" value={v} required /><span>★</span></label>
                ))}
              </fieldset>
              <label>Отзыв<textarea name="text" rows="3" maxLength={1000} placeholder="Что понравилось, что можно улучшить" /></label>
            </Form>
          )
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
                  {x.days != null && <p className="muted">Срок: <b>{x.days} дн.</b></p>}
                  <div className="cta">
                    {r.status === 'open' && (
                      <form action={choose}><input type="hidden" name="request" value={r.id} /><input type="hidden" name="response" value={x.id} /><button className="btn" type="submit">Выбрать исполнителем</button></form>
                    )}
                    <DevLinks dev={x.profiles} tgText="Обсудить цену в Telegram" />
                  </div>
                  {canTalk && <Thread messages={thread(x.dev)} me={user.id} request={r.id} dev={x.dev} names={names} open={thread(x.dev).length > 0} />}
                </li>
              ))}
            </ul>
          ) : <p className="muted">Откликов пока нет. Специалисты увидят заявку и ответят.</p>}
        </section>
      )}

      {!owner && user && (mine || taker) && canTalk && (
        <section className="block">
          <h2 className="sh"><span>💬</span>Переписка с заказчиком</h2>
          <div className="card pane"><Thread messages={thread(user.id)} me={user.id} request={r.id} dev={user.id} names={names} open /></div>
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
              <label>Срок, дней<input name="days" inputMode="numeric" /><small>Необязательно. Цену обсудите с заказчиком в Telegram, когда он вас выберет.</small></label>
            </Form>
          )}
        </section>
      )}
    </main>
  );
}
