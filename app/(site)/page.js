import Link from 'next/link';
import { supabase } from '@/lib/supabase/server';
import { catalog } from '@/lib/data';
import SpecCard from '@/components/SpecCard';

const norm = s => String(s || '').toLowerCase().trim();

export default async function Home({ searchParams }) {
  const { q = '', skill = '', max = '' } = await searchParams;
  const all = await catalog(await supabase());
  // search by name, specialty or skill; filter by one skill and by the lowest price
  const skills = [...new Set(all.flatMap(p => p.skills || []))].sort((a, b) => a.localeCompare(b, 'ru'));
  const budget = Number(String(max).replace(/\s/g, '')) || 0;
  const specs = all.filter(p =>
    (!q || [p.name, p.title, ...(p.skills || [])].some(x => norm(x).includes(norm(q)))) &&
    (!skill || (p.skills || []).includes(skill)) &&
    (!budget || (p.price && p.price.from <= budget)));
  const filtered = Boolean(q || skill || budget);
  const link = s => `/?${new URLSearchParams({ ...(q && { q }), ...(max && { max }), ...(s && s !== skill && { skill: s }) })}#specialists`;

  return (
    <main>
      <section className="land wrap">
        <div className="land-text">
          <p className="sticker s-yellow">🇰🇬 Веб-разработчики Кыргызстана</p>
          <h1>Найдите <mark>разработчика</mark> для своего сайта</h1>
          <p className="lead">Смотрите портфолио, выбирайте специалиста и отправляйте запрос. Или опубликуйте заявку, и разработчики откликнутся сами.</p>
          <div className="cta">
            <a className="btn big" href="#specialists">Смотреть специалистов</a>
            <Link className="btn big ghost" href="/requests/new">Опубликовать заявку</Link>
          </div>
        </div>
        {/* playful collage of sticker shapes */}
        <div className="land-art" aria-hidden="true">
          <span className="shape sh1">&lt;/&gt;</span>
          <span className="shape sh2">★</span>
          <span className="shape sh3">{'{ }'}</span>
          <span className="shape sh4">✓ Сайт готов</span>
          <span className="shape sh5">⚡</span>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-in">
          {[0, 1].map(k => <span key={k}>Лендинги ✦ Интернет-магазины ✦ Сайты-визитки ✦ Веб-приложения ✦ React ✦ Next.js ✦ Дизайн ✦ SEO ✦ </span>)}
        </div>
      </div>

      <section className="block wrap" id="specialists">
        <h2 className="sh"><span>01</span>Специалисты</h2>
        <form className="search card" action="/#specialists">
          <input name="q" defaultValue={q} placeholder="Имя, специальность или навык, например React" aria-label="Поиск" />
          <input name="max" defaultValue={max} inputMode="numeric" placeholder="Бюджет до, сом" aria-label="Бюджет до, сом" />
          {skill && <input type="hidden" name="skill" value={skill} />}
          <button className="btn" type="submit">Найти</button>
        </form>
        {skills.length > 0 && (
          <div className="chips" aria-label="Навыки">
            {skills.slice(0, 16).map(s => <Link key={s} href={link(s)} className={'chip' + (s === skill ? ' on' : '')} scroll={false}>{s}</Link>)}
            {filtered && <Link href="/#specialists" className="chip reset" scroll={false}>Сбросить ✕</Link>}
          </div>
        )}
        {specs.length
          ? <div className="grid3">{specs.map((p, i) => <SpecCard p={p} i={i} key={p.slug} />)}</div>
          : <p className="card pane muted">Никого не нашлось. Попробуйте другой навык или <Link href="/requests/new">опубликуйте заявку</Link>: специалисты откликнутся сами.</p>}
      </section>

      <section className="block wrap" id="how">
        <h2 className="sh"><span>02</span>Как это работает</h2>
        <ol className="steps">
          <li className="card"><span className="step-n">1</span><h3>Выберите специалиста</h3><p>Посмотрите работы, отзывы и цены в портфолио.</p></li>
          <li className="card"><span className="step-n">2</span><h3>Отправьте запрос</h3><p>Напишите конкретному разработчику или опубликуйте заявку для всех.</p></li>
          <li className="card"><span className="step-n">3</span><h3>Выберите исполнителя</h3><p>Задайте вопросы прямо на сайте и выберите лучший отклик.</p></li>
          <li className="card"><span className="step-n">4</span><h3>Договоритесь в Telegram</h3><p>Цену и оплату обсудите напрямую со специалистом, а после работы оставьте отзыв.</p></li>
        </ol>
      </section>

      <section className="wrap">
        <div className="card final">
          <h2>Вы разработчик?</h2>
          <p>Разместите портфолио на Ustat: первые 7 дней бесплатно, затем 500 сом в месяц. ИИ-помощник расспросит вас и сам соберёт портфолио. Заказчики увидят ваши работы и отправят запросы.</p>
          <Link className="btn big dark" href="/signup?role=dev">Разместить портфолио</Link>
        </div>
      </section>
    </main>
  );
}
