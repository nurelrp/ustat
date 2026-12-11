import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '@/lib/supabase/server';
import { signIn } from '@/app/actions';
import Form from '@/components/Form';

export const metadata = { title: 'Вход' };

export default async function Login({ searchParams }) {
  const { next = '' } = await searchParams;
  const { user } = await viewer();
  if (user) redirect('/cabinet');
  return (
    <main className="wrap narrow">
      <section className="card pane">
        <h1>Вход</h1>
        <Form action={signIn} submit="Войти">
          <input type="hidden" name="next" value={next} />
          <label>Почта<input name="email" type="email" autoComplete="email" required /></label>
          <label>Пароль<input name="password" type="password" autoComplete="current-password" required /></label>
        </Form>
        <p className="muted">Нет аккаунта? <Link href="/signup">Зарегистрируйтесь</Link></p>
      </section>
    </main>
  );
}
