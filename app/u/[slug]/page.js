import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/server';
import { portfolio } from '@/lib/data';
import { fmtMoney } from '@/lib/profiles';

async function load(params) {
  const { slug } = await params;
  return portfolio(await supabase(), slug);
}

export async function generateMetadata({ params }) {
  const p = await load(params);
  return p ? { title: `${p.name} — ${p.title}`, description: p.about?.slice(0, 160) } : {};
}

function Contact({ p, big }) {
  const tg = p.contacts?.telegram;
  if (!tg) return null;
  return (
    <a className={'btn' + (p.id ? ' ghost' : '') + (big ? ' big' : '')} href={`https://t.me/${tg}`} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.5 1.8 12c-1-.3-1-1 .2-1.5L20.5 3.4c.9-.3 1.6.2 1.4 1.2Z" /></svg>
      Написать в Telegram
    </a>
  );
}

// Registered developers get requests through the site; the built-in portfolio is reached by Telegram.
function Order({ p }) {
  if (!p.id) return null;
  return <Link className="btn big" href={`/requests/new?to=${p.slug}`}>Отправить запрос</Link>;
}

export default async function Profile({ params }) {
  const p = await load(params);
  if (!p) notFound();
  let n = 0;
  const num = () => String(++n).padStart(2, '0');

  return (
    <main className="wrap">
      <section className="hero">
        <div className="hero-photo">
          {p.photo
            // eslint-disable-next-line @next/next/no-img-element -- avatar from public/ or Supabase Storage
            ? <img src={p.photo} alt={`${p.name}, фото`} width="240" height="240" />
            : <span className="avatar-ph big" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>}
          <span className="online">Открыт для заказов</span>
        </div>
        <div className="hero-text">
          <p className="eyebrow">Портфолио</p>
          <h1>{p.name}</h1>
          <p className="role">{p.title}</p>
          {p.about && <p className="lead">{p.about}</p>}
          <ul className="facts">
            {p.experience && <li><b>{p.experience}</b><span>опыта</span></li>}
            {p.price && <li><b>{fmtMoney(p.price.from)}–{fmtMoney(p.price.to)}</b><span>{p.price.currency} за сайт</span></li>}
            <li><b>{p.remote ? 'Удалённо' : 'Офис'}</b><span>формат работы</span></li>
            {p.languages?.length > 0 && <li><b>{p.languages.join(', ')}</b><span>язык</span></li>}
          </ul>
          <div className="cta"><Order p={p} /><Contact p={p} big />{p.works.length > 0 && <a className="btn ghost big" href="#works">Смотреть работы</a>}</div>
        </div>
      </section>

      {(p.services.length > 0 || p.price) && (
        <section className="block" id="services">
          <h2 className="sh"><span>{num()}</span>Услуги</h2>
          {p.services.length > 0 && (
            <div className="grid3">
              {p.services.map(s => (
                <article className="card svc" key={s.title}>
                  <div className="svc-ic" aria-hidden="true">{s.icon}</div>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </article>
              ))}
            </div>
          )}
          {p.price && (
            <div className={"card price" + (p.priceFactors.length ? "" : " solo")}>
              <div>
                <p className="eyebrow">Стоимость</p>
                <p className="price-n">от {fmtMoney(p.price.from)} до {fmtMoney(p.price.to)} <small>{p.price.currency}</small></p>
                <p className="muted">{p.price.note || 'Точную цену специалист назовёт после обсуждения задачи.'}</p>
              </div>
              {p.priceFactors.length > 0 && (
                <ul className="factors">
                  <li className="factors-h">От чего зависит цена</li>
                  {p.priceFactors.map(f => <li key={f}>{f}</li>)}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {p.works.length > 0 && (
        <section className="block" id="works">
          <h2 className="sh"><span>{num()}</span>Работы</h2>
          {p.works.map(w => (
            <article className={'card work' + (w.images.length ? '' : ' noimg')} key={w.id || w.title}>
              {w.images.length > 0 && (
                <a className="work-shots" href={w.url || w.images[0]} target="_blank" rel="noopener noreferrer" aria-label={`Открыть «${w.title}»`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- screenshots from public/ or Supabase Storage */}
                  <img className="shot main" src={w.images[0]} alt={`${w.title}: скриншот`} loading="lazy" />
                  {w.images[1] && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="shot side" src={w.images[1]} alt={`${w.title}: второй скриншот`} loading="lazy" />
                  )}
                </a>
              )}
              <div className="work-text">
                {w.kind && <p className="eyebrow">{w.kind}</p>}
                <h3>{w.title}</h3>
                {w.text && <p>{w.text}</p>}
                {w.tags.length > 0 && <ul className="tags">{w.tags.map(t => <li key={t}>{t}</li>)}</ul>}
                {w.url && <a className="btn ghost" href={w.url} target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a>}
              </div>
            </article>
          ))}
        </section>
      )}

      {p.skills?.length > 0 && (
        <section className="block" id="skills">
          <h2 className="sh"><span>{num()}</span>Навыки</h2>
          <ul className="skills">{p.skills.map(s => <li key={s}>{s}</li>)}</ul>
        </section>
      )}

      {p.steps.length > 0 && (
        <section className="block" id="process">
          <h2 className="sh"><span>{num()}</span>Как я работаю</h2>
          <ol className="steps">
            {p.steps.map((s, i) => (
              <li className="card" key={s.title}><span className="step-n">{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </section>
      )}

      <section className="card final">
        <h2>Нужен сайт?</h2>
        <p>Опишите, что вы хотите, и специалист ответит с ценой и сроками.</p>
        <div className="cta center"><Order p={p} /><Contact p={p} big /></div>
      </section>
    </main>
  );
}
