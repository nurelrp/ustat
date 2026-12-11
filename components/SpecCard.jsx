import Link from 'next/link';
import { fmtMoney } from '@/lib/profiles';

export default function SpecCard({ p, i = 0 }) {
  return (
    <Link className="card spec" href={`/u/${p.slug}`} style={{ '--i': i }}>
      <div className="spec-top">
        {p.photo
          // eslint-disable-next-line @next/next/no-img-element -- avatars come from public/ or Supabase Storage
          ? <img src={p.photo} alt="" width="76" height="76" />
          : <span className="avatar-ph" aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>}
        <div>
          <h3>{p.name}</h3>
          <p className="muted">{p.title}{p.experience ? ` · ${p.experience}` : ''}</p>
          {p.rating ? <p className="spec-rate">★ {p.rating.avg} <small>({p.rating.n})</small></p> : <p className="spec-rate new">Новичок на Ustat</p>}
        </div>
      </div>
      {p.skills?.length > 0 && <ul className="tags">{p.skills.slice(0, 5).map(s => <li key={s}>{s}</li>)}</ul>}
      <div className="spec-foot">
        {p.price ? <span className="spec-price">от {fmtMoney(p.price.from)} {p.price.currency}</span> : <span />}
        <span className="spec-go" aria-hidden="true">→</span>
      </div>
    </Link>
  );
}
