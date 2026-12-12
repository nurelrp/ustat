import Link from 'next/link';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/server';
import { portfolio, fmtDate } from '@/lib/data';
import { fmtMoney } from '@/lib/profiles';
import { themeOf } from '@/lib/themes';
import { tgUrl, igUrl } from '@/lib/contacts';

// Full address of the platform: on nurelveb.vercel.app "/" redirects back to this portfolio (next.config.mjs),
// so links home must name the platform's own address.
const PLATFORM_URL = 'https://ustat-eight.vercel.app/';

async function load(params) {
  const { slug } = await params;
  return portfolio(await supabase(), slug);
}

export async function generateMetadata({ params }) {
  const p = await load(params);
  return p ? { title: `${p.name} — ${p.title}`, description: p.about?.slice(0, 160) } : {};
}

const TG = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.6 18.7 19.7c-.2 1-.9 1.3-1.7.8l-4.8-3.5-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2L6.5 13.5 1.8 12c-1-.3-1-1 .2-1.5L20.5 3.4c.9-.3 1.6.2 1.4 1.2Z" /></svg>;

const IG = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2" d="M7 2.5h10A4.5 4.5 0 0 1 21.5 7v10a4.5 4.5 0 0 1-4.5 4.5H7A4.5 4.5 0 0 1 2.5 17V7A4.5 4.5 0 0 1 7 2.5Z" /><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="17.4" cy="6.6" r="1.3" fill="currentColor" /></svg>;

// Registered developers get requests through the site; the built-in portfolio is reached by Telegram or Instagram.
// The first available action is the filled button, the rest are outlined.
function Actions({ p }) {
  const { telegram: tg, instagram: ig } = p.contacts || {};
  const links = [
    tg && { href: tgUrl(tg), icon: TG, text: ig ? 'Telegram' : 'Написать в Telegram' },
    ig && { href: igUrl(ig), icon: IG, text: 'Instagram' },
  ].filter(Boolean);
  return (
    <div className="pf-cta">
      {p.id && <Link className="pf-btn" href={`/requests/new?to=${p.slug}`}>Отправить запрос <span aria-hidden="true">→</span></Link>}
      {links.map((l, i) => (
        <a key={l.href} className={'pf-btn' + (p.id || i > 0 ? ' line' : '')} href={l.href} target="_blank" rel="noopener noreferrer">{l.icon} {l.text}</a>
      ))}
    </div>
  );
}

const Stars = ({ n }) => <span className="pf-stars" aria-label={`${n} из 5`}>{'★'.repeat(Math.round(n))}<i>{'★'.repeat(5 - Math.round(n))}</i></span>;

// ?theme=<id> previews another design without saving it (used by the design picker in the cabinet)
export default async function Profile({ params, searchParams }) {
  const p = await load(params);
  if (!p) notFound();
  const theme = themeOf((await searchParams).theme || p.theme);
  let n = 0;
  const num = () => String(++n).padStart(2, '0');
  const [first, ...rest] = p.name.split(' ');

  return (
    <div className={`pf t-${theme}`}>
    <div className="pf-glow" aria-hidden="true" />
    <header className="pf-bar">
      <a href={PLATFORM_URL} className="pf-home">← Ustat</a>
    </header>
    <main className="pf-main">
      {/* hero: big editorial name, photo in an offset frame, a spinning "open for work" seal */}
      <section className="pf-hero">
        <div className="pf-hero-text">
          <p className="pf-kicker"><span className="pf-dot" />Портфолио · {p.title}</p>
          <h1>{first}{rest.length > 0 && <> <em>{rest.join(' ')}</em></>}<span className="pf-period">.</span></h1>
          {p.about && <p className="pf-lead">{p.about}</p>}
          <Actions p={p} />
        </div>
        <div className="pf-photo">
          {p.photo
            // eslint-disable-next-line @next/next/no-img-element -- avatar from public/ or Supabase Storage
            ? <img src={p.photo} alt={`${p.name}, фото`} width="360" height="440" />
            : <span className="pf-ph">{p.name.slice(0, 1).toUpperCase()}</span>}
          <svg className="pf-seal" viewBox="0 0 120 120" aria-label="Открыт для заказов">
            <defs><path id="seal" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
            <text><textPath href="#seal">ОТКРЫТ ДЛЯ ЗАКАЗОВ • ОТКРЫТ ДЛЯ ЗАКАЗОВ • </textPath></text>
            <circle cx="60" cy="60" r="9" />
          </svg>
        </div>
      </section>

      {/* key facts as big numbers */}
      <ul className="pf-facts">
        {p.experience && <li><b>{p.experience}</b><span>опыта</span></li>}
        {p.price && <li><b>{fmtMoney(p.price.from)}+</b><span>{p.price.currency} за сайт</span></li>}
        <li><b>{p.remote ? 'Удалённо' : 'В офисе'}</b><span>формат работы</span></li>
        {p.rating && <li><b>★ {p.rating.avg}</b><span>отзывов: {p.rating.n}</span></li>}
        {p.done > 0 && <li><b>{p.done}</b><span>заказов выполнено</span></li>}
        {!p.rating && p.languages?.length > 0 && <li><b>{p.languages.join(', ')}</b><span>язык</span></li>}
      </ul>

      {/* skills ticker */}
      {p.skills?.length > 0 && (
        <div className="pf-ticker" aria-label="Навыки">
          <div className="pf-ticker-in">
            {[0, 1].map(k => (
              <span key={k} aria-hidden={k === 1 ? 'true' : undefined}>
                {p.skills.map(s => <b key={s}>{s}<i>✦</i></b>)}
              </span>
            ))}
          </div>
        </div>
      )}

      {p.services.length > 0 && (
        <section className="pf-sec" id="services">
          <h2 className="pf-h"><span>{num()}</span>Что я <em>делаю</em></h2>
          <ol className="pf-svc">
            {p.services.map((s, i) => (
              <li key={s.title}><span className="pf-svc-n">{String(i + 1).padStart(2, '0')}</span><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </section>
      )}

      {p.price && (
        <section className="pf-price">
          <div>
            <p className="pf-kicker">Стоимость</p>
            <p className="pf-price-n"><span>{fmtMoney(p.price.from)} —</span> <span>{fmtMoney(p.price.to)}</span> <small>{p.price.currency}</small></p>
            <p className="pf-muted">{p.price.note || 'Точную цену назову после обсуждения задачи.'}</p>
          </div>
          {p.priceFactors.length > 0 && (
            <ul>{p.priceFactors.map(f => <li key={f}>{f}</li>)}</ul>
          )}
        </section>
      )}

      {p.works.length > 0 && (
        <section className="pf-sec" id="works">
          <h2 className="pf-h"><span>{num()}</span>Избранные <em>работы</em></h2>
          <div className="pf-works">
            {p.works.map((w, i) => (
              <article className="pf-work" key={w.id || w.title}>
                {w.images.length > 0 && (
                  <a className="pf-shot" href={w.url || w.images[0]} target="_blank" rel="noopener noreferrer" aria-label={`Открыть «${w.title}»`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- screenshots from public/ or Supabase Storage */}
                    <img src={w.images[0]} alt={`${w.title}: скриншот`} loading="lazy" />
                    {w.images[1] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className="pf-shot2" src={w.images[1]} alt={`${w.title}: второй скриншот`} loading="lazy" />
                    )}
                  </a>
                )}
                <div className="pf-work-text">
                  <p className="pf-kicker">{String(i + 1).padStart(2, '0')}{w.kind ? ` · ${w.kind}` : ''}</p>
                  <h3>{w.title}</h3>
                  {w.text && <p>{w.text}</p>}
                  {w.tags.length > 0 && <ul className="pf-tags">{w.tags.map(t => <li key={t}>{t}</li>)}</ul>}
                  {w.url && <a className="pf-link" href={w.url} target="_blank" rel="noopener noreferrer">Открыть сайт ↗</a>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {p.reviews?.length > 0 && (
        <section className="pf-sec" id="reviews">
          <h2 className="pf-h"><span>{num()}</span>Отзывы <em>заказчиков</em></h2>
          <div className="pf-reviews">
            {p.reviews.map((r, i) => (
              <blockquote key={i}>
                <Stars n={r.rating} />
                {r.text && <p>«{r.text}»</p>}
                <cite>{r.name} · {fmtDate(r.date)}</cite>
              </blockquote>
            ))}
          </div>
        </section>
      )}

      {p.steps.length > 0 && (
        <section className="pf-sec" id="process">
          <h2 className="pf-h"><span>{num()}</span>Как я <em>работаю</em></h2>
          <ol className="pf-steps">
            {p.steps.map((s, i) => (
              <li key={s.title}><span>{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
        </section>
      )}

      <section className="pf-final">
        <p className="pf-kicker">Есть задача?</p>
        <h2>Давайте сделаем <em>ваш сайт</em>.</h2>
        <Actions p={p} />
      </section>
    </main>
    <footer className="pf-foot">Портфолио размещено на <a href={PLATFORM_URL}>Ustat</a></footer>
    </div>
  );
}
