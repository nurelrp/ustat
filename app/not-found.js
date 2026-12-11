import Link from 'next/link';

// Shown outside the route groups, so it wraps itself in the platform look.
export default function NotFound() {
  return (
    <div className="site">
      <main className="wrap narrow land small">
        <p className="sticker s-yellow">404</p>
        <h1>Такой страницы <mark>нет</mark></h1>
        <p className="lead">Возможно, портфолио переехало или ссылка с ошибкой.</p>
        <Link className="btn big" href="/">На главную</Link>
      </main>
    </div>
  );
}
