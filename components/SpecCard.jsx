import Link from 'next/link';
import { fmtMoney } from '@/lib/profiles';

export default function SpecCard({ p }) {
  return (
    <Link className="card spec" href={`/u/${p.slug}`}>
      {p.photo
        // eslint-disable-next-line @next/next/no-img-element -- avatars come from Supabase Storage
        ? <img src={p.photo} alt="" width="72" height="72" />
        : <span className="avatar-ph" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>}
      <div>
        <h3>{p.name}</h3>
        <p className="muted">{p.title}{p.experience ? ` · ${p.experience} опыта` : ''}</p>
        {p.price && <p className="spec-price">от {fmtMoney(p.price.from)} {p.price.currency}</p>}
      </div>
      {p.skills?.length > 0 && <ul className="tags">{p.skills.slice(0, 4).map(s => <li key={s}>{s}</li>)}</ul>}
    </Link>
  );
}
