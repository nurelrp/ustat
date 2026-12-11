import Link from 'next/link';
import { viewer } from '@/lib/supabase/server';

// The Ustat platform: bright cream paper, thick ink outlines, hard shadows and sticker colours.
export default async function SiteLayout({ children }) {
  const { me } = await viewer();
  return (
    <div className="site">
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
        <div className="wrap foot-in">
          <span className="logo sm"><span className="mark">U</span>Ustat</span>
          <span>Платформа портфолио веб-разработчиков · {new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>
  );
}
