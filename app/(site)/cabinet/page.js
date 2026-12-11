import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { isActive, isListed, fmtDate, daysLeft } from '@/lib/data';
import { saveProfile, addWork, deleteWork, saveContact, signOut, setTheme } from '@/app/actions';
import { THEMES, themeOf } from '@/lib/themes';
import Form from '@/components/Form';
import RequestRow from '@/components/RequestRow';

export const metadata = { title: 'Кабинет' };

const ADMIN_TG = 'nurelveb';

export default async function Cabinet() {
  const { db, user, me } = await viewer();
  if (!user) redirect('/login?next=/cabinet');

  return (
    <main className="wrap">
      <section className="cab-head">
        <div>
          <p className="eyebrow">{me.role === 'dev' ? 'Кабинет специалиста' : 'Кабинет заказчика'}</p>
          <h1>{me.name || 'Ваш кабинет'}</h1>
        </div>
        <form action={signOut}><button className="btn ghost" type="submit">Выйти</button></form>
      </section>
      {me.role === 'dev' ? <Dev db={db} me={me} /> : <Client db={db} me={me} />}
    </main>
  );
}

async function Dev({ db, me }) {
  const [{ data: works }, { data: direct }, { data: jobs }, { data: mine }, { data: payments }] = await Promise.all([
    db.from('works').select('*').eq('owner', me.id).order('created_at'),
    db.from('requests').select('*').eq('target', me.id).order('created_at', { ascending: false }),
    db.from('requests').select('*').eq('taken_by', me.id).order('updated_at', { ascending: false }),
    db.from('responses').select('created_at, requests(*)').eq('dev', me.id).order('created_at', { ascending: false }),
    db.from('payments').select('*').eq('dev', me.id).order('created_at', { ascending: false }),
  ]);
  const active = isActive(me);
  const trial = !payments?.length;
  const svc = me.services || [];
  const responded = (mine || []).map(x => x.requests).filter(r => r && r.taken_by !== me.id);

  return (
    <>
      <section className={'card sub' + (active ? '' : ' off')}>
        <div>
          <p className="eyebrow">Подписка</p>
          {active
            ? <p className="sub-n">{trial ? 'Бесплатный период' : 'Активна'} до {fmtDate(me.paid_until)} <small>осталось {daysLeft(me.paid_until)} дн.</small></p>
            : <p className="sub-n">Не активна <small>портфолио скрыто из каталога, отклики недоступны</small></p>}
          <p className="muted">Размещение стоит 500 сом в месяц. Чтобы оплатить, напишите администратору в Telegram — после оплаты подписка продлится на 30 дней.</p>
        </div>
        <a className="btn" href={`https://t.me/${ADMIN_TG}`} target="_blank" rel="noopener noreferrer">Оплатить через @{ADMIN_TG}</a>
      </section>

      <section className="card ai-card">
        <span className="ai-badge" aria-hidden="true">✦</span>
        <div>
          <p className="eyebrow">Новое · входит в подписку</p>
          <h2>Соберите портфолио в разговоре</h2>
          <p className="muted">Помощник задаст простые вопросы о вас и ваших работах, составит текст «о себе» и сам заполнит профиль на сайте.</p>
        </div>
        <Link className="btn dark" href="/cabinet/assistant">Открыть помощника</Link>
      </section>

      <section className="block">
        <h2 className="sh"><span>01</span>Запросы и заказы</h2>
        <div className="cols2">
          <div>
            <h3 className="sub-h">Личные запросы вам</h3>
            {direct?.length ? <ul className="reqs">{direct.map(r => <RequestRow r={r} key={r.id} />)}</ul> : <p className="muted">Пока нет. Заказчики пишут вам со страницы портфолио.</p>}
            <h3 className="sub-h">Ваши заказы</h3>
            {jobs?.length ? <ul className="reqs">{jobs.map(r => <RequestRow r={r} key={r.id} note="" />)}</ul> : <p className="muted">Когда заказчик выберет ваш отклик, заказ появится здесь.</p>}
          </div>
          <div>
            <h3 className="sub-h">Ваши отклики</h3>
            {responded.length ? <ul className="reqs">{responded.map(r => <RequestRow r={r} key={r.id} />)}</ul> : <p className="muted">Откликайтесь на <Link href="/requests">открытые заявки</Link>.</p>}
          </div>
        </div>
      </section>

      <section className="block" id="design">
        <h2 className="sh"><span>✦</span>Дизайн портфолио</h2>
        <p className="muted">Выберите, как будет выглядеть ваша страница. Ссылка «Посмотреть» откроет ваше портфолио в этом дизайне, ничего не сохраняя.</p>
        <Form action={setTheme} submit="Сохранить дизайн" className="form themes-form">
          <div className="themes">
            {THEMES.map(t => (
              <label className="theme-opt" key={t.id}>
                <input type="radio" name="theme" value={t.id} defaultChecked={themeOf(me.theme) === t.id} />
                <div className={`pf pf-mini t-${t.id}`} aria-hidden="true">
                  <span className="mini-ph" />
                  <p className="pf-kicker">Портфолио</p>
                  <b>{(me.name || 'Имя').split(' ')[0]}<em>.</em></b>
                  <div className="mini-tick">HTML ✦ CSS ✦ React ✦ Next.js</div>
                  <span className="pf-btn">Написать →</span>
                </div>
                <span className="theme-name">{t.name}</span>
                <small>{t.text}</small>
                {me.slug && <a href={`/u/${me.slug}?theme=${t.id}`} target="_blank" rel="noopener noreferrer">Посмотреть ↗</a>}
              </label>
            ))}
          </div>
        </Form>
      </section>

      <section className="block" id="profile">
        <h2 className="sh"><span>02</span>Профиль</h2>
        <p className="muted">
          {isListed(me)
            ? <>Ваше портфолио: <Link href={`/u/${me.slug}`}>ustat · /u/{me.slug}</Link></>
            : 'Заполните имя, специальность и адрес страницы — после этого портфолио появится в каталоге.'}
        </p>
        <Form action={saveProfile} submit="Сохранить профиль" className="form card pane wide">
          <div className="row2">
            <label>Имя или псевдоним<input name="name" defaultValue={me.name} required minLength={2} maxLength={80} /></label>
            <label>Специальность<input name="title" defaultValue={me.title} placeholder="Frontend-разработчик" required minLength={2} maxLength={80} /></label>
          </div>
          <div className="row2">
            <label>Адрес страницы<span className="prefix"><i>/u/</i><input name="slug" defaultValue={me.slug || ''} placeholder="ivan-dev" required pattern="[a-z0-9][a-z0-9\-]{2,30}" /></span><small>Латиница, цифры, дефис</small></label>
            <label>Фото<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" /><small>JPG, PNG или WEBP до 3 МБ{me.photo_url ? ' · фото уже загружено' : ''}</small></label>
          </div>
          <label>О себе<textarea name="about" rows="4" maxLength={1500} defaultValue={me.about} placeholder="Чем вы занимаетесь и чем можете помочь заказчику" /></label>
          <div className="row3">
            <label>Опыт<input name="experience" defaultValue={me.experience} placeholder="2 года" maxLength={40} /></label>
            <label>Цена от, сом<input name="price_from" inputMode="numeric" defaultValue={me.price_from ?? ''} /></label>
            <label>Цена до, сом<input name="price_to" inputMode="numeric" defaultValue={me.price_to ?? ''} /></label>
          </div>
          <div className="row2">
            <label>Навыки<input name="skills" defaultValue={me.skills.join(', ')} placeholder="HTML, CSS, React" /><small>Через запятую</small></label>
            <label>Языки<input name="languages" defaultValue={me.languages.join(', ')} placeholder="Русский, Кыргызский" /><small>Через запятую</small></label>
          </div>
          <div className="row2">
            <label>Telegram<input name="telegram" defaultValue={me.telegram || ''} placeholder="username без @" /></label>
            <label>Instagram<input name="instagram" defaultValue={me.instagram || ''} placeholder="username без @" /><small>Второй способ связи, необязательно</small></label>
          </div>
          <label className="check"><input type="checkbox" name="remote" defaultChecked={me.remote} /> Работаю удалённо</label>
          <fieldset>
            <legend>Услуги (до трёх)</legend>
            {[1, 2, 3].map(i => (
              <div className="row2" key={i}>
                <input name={`svc${i}_title`} defaultValue={svc[i - 1]?.title || ''} placeholder={`Услуга ${i}: например, «Лендинг»`} maxLength={80} aria-label={`Услуга ${i}, название`} />
                <input name={`svc${i}_text`} defaultValue={svc[i - 1]?.text || ''} placeholder="Коротко, что входит" maxLength={300} aria-label={`Услуга ${i}, описание`} />
              </div>
            ))}
          </fieldset>
        </Form>
      </section>

      <section className="block" id="works">
        <h2 className="sh"><span>03</span>Работы</h2>
        {works?.length > 0 && (
          <ul className="my-works">
            {works.map(w => (
              <li className="card" key={w.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- screenshot from Supabase Storage */}
                {w.image_url ? <img src={w.image_url} alt="" /> : <span className="noshot">без скриншота</span>}
                <div><b>{w.title}</b>{w.url && <small>{w.url}</small>}</div>
                <form action={deleteWork}><input type="hidden" name="id" value={w.id} /><button className="btn ghost small" type="submit">Удалить</button></form>
              </li>
            ))}
          </ul>
        )}
        <Form action={addWork} submit="Добавить работу" className="form card pane wide" resetOnOk>
          <div className="row2">
            <label>Название<input name="title" required minLength={2} maxLength={80} placeholder="Сайт кофейни" /></label>
            <label>Ссылка на сайт<input name="url" type="url" placeholder="https://…" /></label>
          </div>
          <label>Описание<textarea name="text" rows="3" maxLength={800} placeholder="Что за проект и что вы сделали" /></label>
          <div className="row2">
            <label>Скриншот<input name="image" type="file" accept="image/jpeg,image/png,image/webp" /><small>JPG, PNG или WEBP до 3 МБ</small></label>
            <label>Теги<input name="tags" placeholder="Next.js, API" /><small>Через запятую</small></label>
          </div>
        </Form>
      </section>
    </>
  );
}

async function Client({ db, me }) {
  const [{ data: reqs }, { data: contact }] = await Promise.all([
    db.from('requests').select('*, responses(count)').eq('client', me.id).order('created_at', { ascending: false }),
    db.from('contacts').select('value').eq('user_id', me.id).maybeSingle(),
  ]);
  return (
    <>
      <section className="block">
        <div className="sh-row">
          <h2 className="sh"><span>01</span>Ваши заявки</h2>
          <Link className="btn" href="/requests/new">Новая заявка</Link>
        </div>
        {reqs?.length
          ? <ul className="reqs">{reqs.map(r => <RequestRow r={r} key={r.id} note={r.status === 'open' ? `откликов: ${r.responses?.[0]?.count ?? 0}` : ''} />)}</ul>
          : <p className="muted">Заявок пока нет. Опишите задачу — специалисты откликнутся, а о цене договоритесь в Telegram.</p>}
      </section>
      <section className="block">
        <h2 className="sh"><span>02</span>Контакт для связи</h2>
        <Form action={saveContact} submit="Сохранить" className="form card pane">
          <label>Имя<input name="name" defaultValue={me.name} minLength={2} maxLength={80} /></label>
          <label>Как с вами связаться<input name="contact" defaultValue={contact?.value || ''} required minLength={3} maxLength={120} placeholder="Telegram @username, Instagram или +996 …" /><small>Его увидит только специалист, которого вы выберете</small></label>
        </Form>
      </section>
    </>
  );
}
