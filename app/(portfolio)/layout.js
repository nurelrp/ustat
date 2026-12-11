import Link from 'next/link';

// A developer's portfolio is their own page: dark editorial look, nothing like the platform around it.
export default function PortfolioLayout({ children }) {
  return (
    <div className="pf">
      <div className="pf-glow" aria-hidden="true" />
      <header className="pf-bar">
        <Link href="/" className="pf-home">← Ustat</Link>
      </header>
      {children}
      <footer className="pf-foot">Портфолио размещено на <Link href="/">Ustat</Link></footer>
    </div>
  );
}
