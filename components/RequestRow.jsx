import Link from 'next/link';
import { STATUS, fmtDate } from '@/lib/data';
import { fmtMoney } from '@/lib/profiles';

export default function RequestRow({ r, note }) {
  return (
    <li>
      <Link className="card req" href={`/requests/${r.id}`}>
        <div>
          <h3>{r.title}</h3>
          <p className="muted">
            {fmtDate(r.created_at)}
            {r.budget != null && ` · бюджет ${fmtMoney(r.budget)} сом`}
            {r.target && ' · личный запрос'}
            {note && ` · ${note}`}
          </p>
        </div>
        <span className={`status s-${r.status}`}>{STATUS[r.status]}</span>
      </Link>
    </li>
  );
}
