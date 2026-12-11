import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { isActive } from '@/lib/data';
import PortfolioWizard from '@/components/PortfolioWizard';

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
        ? <PortfolioWizard userId={user.id} profile={{ name: me.name, title: me.title, experience: me.experience, skills: me.skills, languages: me.languages, telegram: me.telegram, instagram: me.instagram, slug: me.slug, price_from: me.price_from, price_to: me.price_to }} />
        : <div className="card pane"><p>Помощник работает при активной подписке. Продлите её в <Link href="/cabinet">кабинете</Link>.</p></div>}
      <p className="muted chat-note">Каждый ответ сразу сохраняется в ваш профиль. Всё можно поправить потом в кабинете — там же загружаются фото и скриншоты работ.</p>
    </main>
  );
}
