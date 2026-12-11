import Link from 'next/link';
import { supabase } from '@/lib/supabase/server';
import RequestRow from '@/components/RequestRow';

export const metadata = { title: 'Заявки' };

export default async function Board() {
  const db = await supabase();
  const { data: reqs } = await db.from('requests').select('*')
    .is('target', null).eq('status', 'open').order('created_at', { ascending: false }).limit(100);
  return (
    <main className="wrap">
      <section className="land small">
        <p className="eyebrow">Доска заявок</p>
        <h1>Открытые заявки</h1>
        <p className="lead">Заказчики описывают задачу, специалисты откликаются. Заказчик выбирает исполнителя, а о цене они договариваются в Telegram.</p>
        <div className="cta"><Link className="btn big" href="/requests/new">Опубликовать заявку</Link></div>
      </section>
      {reqs?.length
        ? <ul className="reqs">{reqs.map(r => <RequestRow r={r} key={r.id} />)}</ul>
        : <p className="card pane muted">Открытых заявок пока нет. Станьте первым — опубликуйте свою.</p>}
    </main>
  );
}
