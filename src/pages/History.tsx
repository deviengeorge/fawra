import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar';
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
      {paid.map((s, i) => {
        const bill = computeBill(s, 0);
        const owing = !!s.paidIds?.length && bill.lines.some((l) => l.total > 0 && !s.paidIds!.includes(l.id));
        return (
          <motion.div key={s.id} initial={{ y: 24 }} animate={{ y: 0 }} transition={{ delay: i * 0.05 }}>
          <Link className="card" to={`/check/${s.id}`}>
            <div className="row"><strong>{s.room.name}</strong><b className="money">{bill.collected} ج</b></div>
            <div className="row">
              <span className="meta">{date(s.createdAt)}</span>
              <span className="flex -space-x-2 space-x-reverse">{bill.lines.filter((l) => l.total > 0).map((l) => <Avatar key={l.id} id={l.id} />)}</span>
            </div>
            {owing && <span className="self-start rounded-full bg-clock px-3 text-label font-bold">لسه في ناس ما دفعتش</span>}
          </Link>
          </motion.div>
        );
      })}
    </>
  );
}
