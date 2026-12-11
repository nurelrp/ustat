import { Dela_Gothic_One, Onest, Playfair_Display, Manrope, Unbounded, JetBrains_Mono, Lora } from 'next/font/google';
import './globals.css';

// platform: chunky Dela Gothic One + friendly Onest; portfolios: editorial Playfair Display + Manrope
const site = Dela_Gothic_One({ subsets: ['latin', 'cyrillic'], weight: '400', variable: '--sd' });
const siteText = Onest({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '700', '800'], variable: '--st' });
const pfDisplay = Playfair_Display({ subsets: ['latin', 'cyrillic'], weight: ['500', '700', '900'], style: ['normal', 'italic'], variable: '--pd' });
const pfText = Manrope({ subsets: ['latin', 'cyrillic'], weight: ['400', '600', '800'], variable: '--pt' });
// extra faces for the portfolio themes; the browser downloads a font file only when a page uses it
const pfWide = Unbounded({ subsets: ['latin', 'cyrillic'], weight: ['400', '500', '700', '800'], variable: '--un' });
const pfMono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], weight: ['400', '700', '800'], variable: '--mono' });
const pfSerif = Lora({ subsets: ['latin', 'cyrillic'], weight: ['500', '700'], style: ['normal', 'italic'], variable: '--lo' });

export const metadata = {
  title: { default: 'Ustat — найдите веб-разработчика', template: '%s · Ustat' },
  description: 'Ustat: портфолио веб-разработчиков. Заказчики находят специалиста и отправляют запрос, разработчики берутся за работу.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru" className={[site.variable, siteText.variable, pfDisplay.variable, pfText.variable, pfWide.variable, pfMono.variable, pfSerif.variable].join(' ')}>
      <body>{children}</body>
    </html>
  );
}
