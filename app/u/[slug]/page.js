import { notFound } from 'next/navigation';
import { PROFILES, getProfile, fmtMoney } from '@/lib/profiles';

export const dynamicParams = false;
export function generateStaticParams() {
  return PROFILES.map(p => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = getProfile(slug);
  return p ? { title: `${p.name} — ${p.title}`, description: p.about } : {};
}

function Contact({ p, big }) {
  const tg = p.contacts.telegram;
  if (!tg) return null;
  return (
    <a className={'btn' + (big ? ' big' : '')} href={`https://t.me/${tg}`} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.5 1.8 12c-1-.3-1-1 .2-1.5L20.5 3.4c.9-.3 1.6.2 1.4 1.2Z" /></svg>
      Написать в Telegram
    </a>
  );
}

export default async function Profile({ params }) {
  const { slug } = await params;
  const p = getProfile(slug);
  if (!p) notFound();

  return (
    <main className="wrap">
      {/* hero */}
      <section className="hero">
        <div className="hero-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- local static avatar */}
          <img src={p.photo} alt={`${p.name}, фото`} width="240" height="240" />
          <span className="online">Открыт для заказов</span>
        </div>
        <div className="hero-text">
          <p className="eyebrow">Портфолио</p>
          <h1>{p.name}</h1>
          <p className="role">{p.title}</p>
          <p className="lead">{p.about}</p>
          <ul className="facts">
            <li><b>{p.experience}</b><span>опыта</span></li>
            <li><b>{fmtMoney(p.price.from)}–{fmtMoney(p.price.to)}</b><span>{p.price.currency} за сайт</span></li>
            <li><b>{p.remote ? 'Удалённо' : 'Офис'}</b><span>формат работы</span></li>
            <li><b>{p.languages.join(', ')}</b><span>язык</span></li>
          </ul>
          <div className="cta"><Contact p={p} big /><a className="btn ghost big" href="#works">Смотреть работы</a></div>
        </div>
      </section>

      {/* services */}
      <section className="block" id="services">
        <h2 className="sh"><span>01</span>Услуги</h2>
        <div className="grid3">
          {p.services.map(s => (
            <article className="card svc" key={s.title}>
              <div className="svc-ic" aria-hidden="true">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
        <div className="card price">
          <div>
            <p className="eyebrow">Стоимость</p>
            <p className="price-n">от {fmtMoney(p.price.from)} до {fmtMoney(p.price.to)} <small>{p.price.currency}</small></p>
            <p className="muted">{p.price.note}</p>
          </div>
          <ul className="factors">
            <li className="factors-h">От чего зависит цена</li>
            {p.priceFactors.map(f => <li key={f}>{f}</li>)}
          </ul>
        </div>
      </section>

      {/* works */}
      <section className="block" id="works">
        <h2 className="sh"><span>02</span>Работы</h2>
        {p.works.map(w => (
          <article className="card work" key={w.title}>
            <a className="work-shots" href={w.url} target="_blank" rel="noopener noreferrer" aria-label={`Открыть сайт «${w.title}»`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local screenshots */}
              <img className="shot main" src={w.images[0]} alt={`${w.title}: главная страница`} loading="lazy" />
              {w.images[1] && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="shot side" src={w.images[1]} alt={`${w.title}: страница матча`} loading="lazy" />
              )}
            </a>
            <div className="work-text">
              <p className="eyebrow">{w.kind}</p>
              <h3>{w.title}</h3>
              <p>{w.text}</p>
              <ul className="tags">{w.tags.map(t => <li key={t}>{t}</li>)}</ul>
              <a className="btn ghost" href={w.url} target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a>
            </div>
          </article>
        ))}
      </section>

      {/* skills */}
      <section className="block" id="skills">
        <h2 className="sh"><span>03</span>Навыки</h2>
        <ul className="skills">{p.skills.map(s => <li key={s}>{s}</li>)}</ul>
      </section>

      {/* process */}
      <section className="block" id="process">
        <h2 className="sh"><span>04</span>Как я работаю</h2>
        <ol className="steps">
          {p.steps.map((s, i) => (
            <li className="card" key={s.title}><span className="step-n">{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>
          ))}
        </ol>
      </section>

      {/* contact */}
      <section className="card final">
        <h2>Нужен сайт?</h2>
        <p>Напишите, что вы хотите, и я отвечу с ценой и сроками.</p>
        <Contact p={p} big />
      </section>
    </main>
  );
}
