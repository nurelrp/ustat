import Link from 'next/link';
import { PROFILES, fmtMoney } from '@/lib/profiles';

export default function Home() {
  return (
    <main className="wrap">
      <section className="land">
        <p className="eyebrow">Ustat · платформа веб-разработчиков</p>
        <h1>Найдите разработчика для своего сайта</h1>
        <p className="lead">Смотрите портфолио, выбирайте специалиста и отправляйте запрос. Разработчик увидит его и возьмётся за работу.</p>
        <a className="btn big" href="#specialists">Смотреть специалистов</a>
      </section>

      <section className="block" id="specialists">
        <h2 className="sh"><span>01</span>Специалисты</h2>
        <div className="grid3">
          {PROFILES.map(p => (
            <Link className="card spec" href={`/u/${p.slug}`} key={p.slug}>
              {/* eslint-disable-next-line @next/next/no-img-element -- local static avatar */}
              <img src={p.photo} alt="" width="72" height="72" />
              <div>
                <h3>{p.name}</h3>
                <p className="muted">{p.title} · {p.experience} опыта</p>
                <p className="spec-price">от {fmtMoney(p.price.from)} {p.price.currency}</p>
              </div>
              <ul className="tags">{p.skills.slice(0, 4).map(s => <li key={s}>{s}</li>)}</ul>
            </Link>
          ))}
        </div>
      </section>

      <section className="block" id="how">
        <h2 className="sh"><span>02</span>Как это работает</h2>
        <ol className="steps">
          <li className="card"><span className="step-n">1</span><h3>Выберите специалиста</h3><p>Посмотрите работы, навыки и цены в портфолио.</p></li>
          <li className="card"><span className="step-n">2</span><h3>Отправьте запрос</h3><p>Опишите задачу конкретному разработчику или всем сразу.</p></li>
          <li className="card"><span className="step-n">3</span><h3>Разработчик берётся</h3><p>Он видит запрос, отвечает и начинает работу.</p></li>
          <li className="card"><span className="step-n">4</span><h3>Получите сайт</h3><p>Всё прозрачно: условия и этапы видны обеим сторонам.</p></li>
        </ol>
      </section>
    </main>
  );
}
