import Link from 'next/link';
import { Unbounded, Manrope } from 'next/font/google';
import './globals.css';

const display = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['500', '700'], variable: '--fd' });
const text = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '800'], variable: '--ft' });

export const metadata = {
  title: { default: 'Ustat — найдите веб-разработчика', template: '%s · Ustat' },
  description: 'Ustat: портфолио веб-разработчиков. Заказчики находят специалиста и отправляют запрос, разработчики берутся за работу.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={`${display.variable} ${text.variable}`}>
      <body>
        {/* slow aurora behind everything: three blurred colour blobs drifting over a faint grid */}
        <div className="sky" aria-hidden="true"><i /><i /><i /></div>
        <header className="bar">
          <div className="wrap top">
            <Link href="/" className="logo"><span className="mark">U</span>Ustat</Link>
            <nav className="nav" aria-label="Разделы">
              {/* until the platform pages exist, the menu points at the portfolio sections */}
              <Link href="/u/nurelveb#services">Услуги</Link>
              <Link href="/u/nurelveb#works">Работы</Link>
              <a href="https://t.me/nurelveb" target="_blank" rel="noopener noreferrer">Telegram</a>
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
