import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Confirm, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useHold } from '../components/useHold';
import { useSheet } from '../components/useSheet';
import { debts } from '../lib/debts';
import { date } from '../lib/format';
import { computeBill } from '../lib/money';
import { deleteSession } from '../lib/services/data';
import { waLink } from '../lib/share';
import { debtText } from '../lib/summary';
import { useStore } from '../store';

export function History() {
  const { data, update } = useStore();
  const hold = useHold();
  const { sheet, of, open, close } = useSheet();
  const paid = data.sessions.filter((s) => s.status === 'paid').sort((a, b) => b.createdAt - a.createdAt);
  const owed = debts(data.sessions);
  return (
    <>
      <h1>السجل</h1>
      {owed.length > 0 && <h2>لسه عليهم فلوس</h2>}
      {owed.map((d) => (
        <div className="card" key={d.id}>
          <div className="row">
            <span className="flex min-w-0 items-center gap-3">
              <Avatar id={d.id} />
              <strong>{d.name}</strong>
            </span>
            <b className="money">{d.total} ج</b>
          </div>
          {d.items.map((i) => (
            <Link className="row min-h-tap text-label underline" key={i.sessionId} to={`/check/${i.sessionId}`}>
              <span>
                {i.room} · {date(i.createdAt)}
              </span>
              <span>{i.amount} ج</span>
            </Link>
          ))}
          <div className="acts">
            <a
              className="button fill"
              target="_blank"
              rel="noopener"
              href={waLink(data.players.find((p) => p.id === d.id)?.phone, debtText(d, data.payTo))}
            >
              <Icon name="send" />
              فكّره على واتساب
            </a>
          </div>
        </div>
      ))}
      {owed.length > 0 && <h2>القعدات</h2>}
      {paid.length === 0 && (
        <Empty icon="history" title="لسه مفيش قعدات مدفوعة">
          <Link className="button go w-full" to="/">
            ابدأ قعدة
          </Link>
        </Empty>
      )}
      {paid.map((s, i) => {
        const bill = computeBill(s, 0);
        const owing = !!s.paidIds?.length && bill.lines.some((l) => l.total > 0 && !s.paidIds!.includes(l.id));
        return (
          <motion.div key={s.id} initial={{ y: 24 }} animate={{ y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link className="card" to={`/check/${s.id}`} {...hold(() => open('delete', { of: s.id }))}>
              <div className="row">
                <strong>{s.room.name}</strong>
                <b className="money">{bill.collected} ج</b>
              </div>
              <div className="row">
                <span className="meta">{date(s.createdAt)}</span>
                <span className="flex -space-x-2 space-x-reverse">
                  {bill.lines
                    .filter((l) => l.total > 0)
                    .map((l) => (
                      <Avatar key={l.id} id={l.id} />
                    ))}
                </span>
              </div>
              {owing && (
                <span className="self-start rounded-full bg-clock px-3 text-label font-bold">لسه في ناس ما دفعتش</span>
              )}
            </Link>
          </motion.div>
        );
      })}
      {paid.length > 0 && <p className="muted">دوس مطوّل على قعدة علشان تمسحها</p>}
      <Sheets>
        {sheet === 'delete' && of && (
          <Confirm
            title="تمسح القعدة دي خالص؟"
            yes="امسح القعدة"
            onClose={close}
            onYes={() => update(deleteSession(of))}
          />
        )}
      </Sheets>
    </>
  );
}
