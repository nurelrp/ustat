import Link from 'next/link';
import { notFound } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { admin } from '@/lib/supabase/admin';
import { isActive, fmtDate, daysLeft } from '@/lib/data';
import { extend } from '@/app/actions';

export const metadata = { title: 'Админ' };

export default async function Admin() {
  const { me } = await viewer();
  if (!me?.is_admin) notFound();
  const a = admin();
  const [{ data: devs }, { data: pays }, { count: reqs }, { data: users }] = await Promise.all([
    a.from('profiles').select('id, name, slug, title, paid_until, created_at').eq('role', 'dev').order('created_at', { ascending: false }),
    a.from('payments').select('dev, amount, created_at').order('created_at', { ascending: false }).limit(20),
    a.from('requests').select('*', { count: 'exact', head: true }),
    a.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  const email = Object.fromEntries((users?.users || []).map(u => [u.id, u.email]));
  const name = Object.fromEntries((devs || []).map(d => [d.id, d.name]));

  return (
    <main className="wrap">
      <section className="cab-head"><div><p className="eyebrow">Администратор</p><h1>Специалисты и оплаты</h1></div></section>
      <p className="muted">Специалистов: {devs?.length || 0} · заявок: {reqs || 0}. Когда специалист оплатил, выберите срок и нажмите «Оплата получена» — подписка продлится на 30 дней за каждый месяц.</p>
      <ul className="reqs">
        {(devs || []).map(d => (
          <li className="card req" key={d.id}>
            <div>
              <h3>{d.name || 'Без имени'} {d.slug && <Link href={`/u/${d.slug}`}>/u/{d.slug}</Link>}</h3>
              <p className="muted">{email[d.id]} · с {fmtDate(d.created_at)} · {isActive(d) ? `активен до ${fmtDate(d.paid_until)} (${daysLeft(d.paid_until)} дн.)` : 'не активен'}</p>
            </div>
            <form action={extend} className="inline">
              <input type="hidden" name="dev" value={d.id} />
              <select name="months" defaultValue="1" aria-label="Месяцев">{[1, 2, 3, 6, 12].map(m => <option key={m} value={m}>{m} мес · {500 * m} сом</option>)}</select>
              <button className="btn small" type="submit">Оплата получена</button>
            </form>
          </li>
        ))}
      </ul>
      {pays?.length > 0 && (
        <section className="block">
          <h2 className="sh"><span>$</span>Последние оплаты</h2>
          <ul className="plain">{pays.map((p, i) => <li key={i}>{fmtDate(p.created_at)} — {name[p.dev] || p.dev}: {p.amount} сом</li>)}</ul>
        </section>
      )}
    </main>
  );
}
