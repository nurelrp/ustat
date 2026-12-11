import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { isActive } from '@/lib/data';
import AssistantChat from '@/components/AssistantChat';

export const metadata = { title: 'Помощник по портфолио' };

export default async function AssistantPage() {
  const { user, me } = await viewer();
  if (!user) redirect('/login?next=/cabinet/assistant');
  if (me.role !== 'dev') redirect('/cabinet');

  return (
    <main className="wrap narrow">
      <section className="cab-head">
        <div>
          <p className="eyebrow">Входит в подписку · 500 сом в месяц</p>
          <h1>Помощник по портфолио</h1>
        </div>
        <Link className="btn ghost" href="/cabinet">← Кабинет</Link>
      </section>
      {isActive(me)
        ? <AssistantChat userId={user.id} slug={me.slug} />
        : <div className="card pane"><p>Помощник работает при активной подписке. Продлите её в <Link href="/cabinet">кабинете</Link>.</p></div>}
      <p className="muted chat-note">Помощник работает на Claude. Он видит только ваш профиль и работы и меняет только их. Фото и скриншоты загружайте в кабинете.</p>
    </main>
  );
}
