import { Link } from 'react-router';
import { date } from '../lib/format';
import { computeBill } from '../lib/money';
import { useStore } from '../store';

export function History() {
  const { data } = useStore();
  const paid = data.sessions.filter((s) => s.status === 'paid').sort((a, b) => b.createdAt - a.createdAt);
  return (
    <>
      <h1>السجل</h1>
      {paid.length === 0 && <p className="muted">لسه مفيش قعدات مدفوعة</p>}
      {paid.map((s) => (
        <Link className="card" key={s.id} to={`/check/${s.id}`}>
          <div className="row"><strong>{s.room.name}</strong><b className="money">{computeBill(s, 0).collected} ج</b></div>
          <span>{date(s.createdAt)}</span>
          {!!s.paidIds?.length && computeBill(s, 0).lines.some((l) => l.total > 0 && !s.paidIds!.includes(l.id)) && (
            <span>لسه في ناس ما دفعتش</span>
          )}
        </Link>
      ))}
    </>
  );
}
