import Link from 'next/link';
import { Unbounded, Manrope } from 'next/font/google';
import { viewer } from '@/lib/supabase/server';
import './globals.css';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['500', '700'], variable: '--fd' });
const text = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '800'], variable: '--ft' });

export const metadata = {
  title: { default: 'Ustat — найдите веб-разработчика', template: '%s · Ustat' },
  description: 'Ustat: портфолио веб-разработчиков. Заказчики находят специалиста и отправляют запрос, разработчики берутся за работу.',
};

export default async function RootLayout({ children }) {
  const { me } = await viewer();
  return (
    <html lang="ru" className={`${display.variable} ${text.variable}`}>
      <body>
        {/* slow aurora behind everything: three blurred colour blobs drifting over a faint grid */}
        <div className="sky" aria-hidden="true"><i /><i /><i /></div>
        <header className="bar">
          <div className="wrap top">
            <Link href="/" className="logo"><span className="mark">U</span>Ustat</Link>
            <nav className="nav" aria-label="Разделы">
              <Link className="hide-sm" href="/#specialists">Специалисты</Link>
              <Link href="/requests">Заявки</Link>
              {me?.is_admin && <Link href="/admin">Админ</Link>}
              {me
                ? <Link className="btn small" href="/cabinet">Кабинет</Link>
                : <><Link href="/login">Войти</Link><Link className="btn small" href="/signup">Регистрация</Link></>}
            </nav>
          </div>
        </header>
        {children}
        <footer className="foot">
          <div className="wrap">Ustat — платформа портфолио веб-разработчиков · {new Date().getFullYear()}</div>
        </footer>
      </body>
    </html>
  );
}
