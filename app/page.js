import Link from 'next/link';
import { supabase } from '@/lib/supabase/server';
import { catalog } from '@/lib/data';
import SpecCard from '@/components/SpecCard';

export default async function Home() {
  const specs = await catalog(await supabase());
  return (
    <main className="wrap">
      <section className="land">
        <p className="eyebrow">Ustat · платформа веб-разработчиков</p>
        <h1>Найдите разработчика для своего сайта</h1>
        <p className="lead">Смотрите портфолио, выбирайте специалиста и отправляйте запрос. Или опубликуйте заявку — разработчики откликнутся сами.</p>
        <div className="cta">
          <a className="btn big" href="#specialists">Смотреть специалистов</a>
          <Link className="btn ghost big" href="/requests/new">Опубликовать заявку</Link>
        </div>
      </section>

      <section className="block" id="specialists">
        <h2 className="sh"><span>01</span>Специалисты</h2>
        <div className="grid3">{specs.map(p => <SpecCard p={p} key={p.slug} />)}</div>
      </section>

      <section className="block" id="how">
        <h2 className="sh"><span>02</span>Как это работает</h2>
        <ol className="steps">
          <li className="card"><span className="step-n">1</span><h3>Выберите специалиста</h3><p>Посмотрите работы, навыки и цены в портфолио.</p></li>
          <li className="card"><span className="step-n">2</span><h3>Отправьте запрос</h3><p>Напишите конкретному разработчику или опубликуйте заявку для всех.</p></li>
          <li className="card"><span className="step-n">3</span><h3>Выберите отклик</h3><p>Разработчики предлагают цену и срок. Вы выбираете подходящего.</p></li>
          <li className="card"><span className="step-n">4</span><h3>Получите сайт</h3><p>Статус заявки и договорённая цена видны обеим сторонам.</p></li>
        </ol>
      </section>

      <section className="card final">
        <h2>Вы разработчик?</h2>
        <p>Разместите портфолио на Ustat: первые 7 дней бесплатно, затем 500 сом в месяц. Заказчики увидят ваши работы и отправят запросы.</p>
        <Link className="btn big" href="/signup?role=dev">Разместить портфолио</Link>
      </section>
    </main>
  );
}
