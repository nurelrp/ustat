import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { signUp } from '@/app/actions';
import Form from '@/components/Form';

export const metadata = { title: 'Регистрация' };

export default async function Signup({ searchParams }) {
  const { role = 'client' } = await searchParams;
  const { user } = await viewer();
  if (user) redirect('/cabinet');
  return (
    <main className="wrap narrow">
      <section className="card pane">
        <h1>Регистрация</h1>
        <Form action={signUp} submit="Создать аккаунт">
          <fieldset className="roles">
            <legend>Кто вы?</legend>
            <label className="role-opt">
              <input type="radio" name="role" value="client" defaultChecked={role !== 'dev'} />
              <span><b>Заказчик</b><small>Ищу разработчика для сайта</small></span>
            </label>
            <label className="role-opt">
              <input type="radio" name="role" value="dev" defaultChecked={role === 'dev'} />
              <span><b>Специалист</b><small>Размещаю портфолио: 7 дней бесплатно, затем 500 сом/мес</small></span>
            </label>
          </fieldset>
          <label>Имя<input name="name" autoComplete="name" required minLength={2} maxLength={80} /></label>
          <label>Почта<input name="email" type="email" autoComplete="email" required /></label>
          <label>Пароль<input name="password" type="password" autoComplete="new-password" required minLength={8} /><small>Не короче 8 символов</small></label>
        </Form>
        <p className="muted">Уже есть аккаунт? <Link href="/login">Войдите</Link></p>
      </section>
    </main>
  );
}
