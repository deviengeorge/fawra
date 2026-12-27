import { Avatar } from '../components/Avatar';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { Confirm, Dialog } from '../components/Dialog';
import { PeriodEditor } from '../components/PeriodEditor';
import { Receipt } from '../components/Receipt';
import { date, MODE } from '../lib/format';
import { computeBill, modeOf, type BillLine } from '../lib/money';
import { apply, running } from '../lib/session';
import { shareText, waLink } from '../lib/share';
import { playerText, summaryText } from '../lib/summary';
import type { Period } from '../lib/types';
import { useStore } from '../store';

export function Check() {
  const { id } = useParams();
  const { data, update, updateSession } = useStore();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<BillLine | null>(null);
  const [copied, setCopied] = useState(false);
  const [staff, setStaff] = useState('');
  const [beforeStop, setBeforeStop] = useState<Period[] | null>(null);
  const now = useNow();
  const [actual, setActual] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const session = data.sessions.find((s) => s.id === id);

  if (!session) return <Navigate to="/history" replace />; // unknown or just deleted

  const paid = session.status === 'paid';
  const live = !!running(session.periods);
  const bill = computeBill(session, now);
  const took = (l: BillLine) => l.singleMs + l.multiMs > 0 || l.items.length > 0;
  const out = bill.lines.filter((l) => !took(l)).map((l) => l.name);
  const togglePaid = (pid: string) =>
    updateSession(session.id, (s) => {
      const ids = s.paidIds ?? [];
      return { ...s, paidIds: ids.includes(pid) ? ids.filter((x) => x !== pid) : [...ids, pid] };
    });
  const owed = bill.lines.filter((l) => !session.paidIds?.includes(l.id)).reduce((sum, l) => sum + l.total, 0);
  const stop = () => {
    const at = Math.floor(Date.now() / 1000) * 1000;
    setBeforeStop(session.periods);
    updateSession(session.id, (s) => ({ ...s, periods: apply(s.periods, [], at) }));
    setStaff('قول للستاف يوقف العداد');
  };
  // as if stop was never pressed
  const undoStop = () => {
    updateSession(session.id, (s) => ({ ...s, periods: beforeStop! }));
    setStaff(`قول للستاف يشغّل ${MODE[modeOf(running(beforeStop!)!.playerIds.length)]}`);
    setBeforeStop(null);
  };

  return (
    <>
      <div className="fulltime">
      <header className="bug">
        <div>
          <h1>{live ? 'الحساب لحد دلوقتي' : 'صفارة النهاية'}</h1>
          <span className="badge">{session.room.name} · {date(session.createdAt)}</span>
        </div>
        <div className="time"><Clock ms={bill.roomSingleMs + bill.roomMultiMs} /></div>
      </header>

      {bill.lines.filter(took).map((line, i) => {
        return (
          <motion.div
            className={`card stat${line.total ? '' : ' zero'}`} key={line.id}
            initial={{ y: 24 }} animate={{ y: 0 }} transition={{ delay: i * 0.07 }}
          >
            <div className="row"><Avatar id={line.id} /><strong>{line.name}</strong><b className="money">{line.total} ج</b></div>
            <span>سنجل <Clock ms={line.singleMs} /> · مالتي <Clock ms={line.multiMs} /></span>
            <span>لعب {line.play} ج · طلبات {line.orders} ج</span>
            {line.total > 0 && (
              <a className="button" target="_blank" rel="noopener" href={waLink(data.players.find((p) => p.id === line.id)?.phone, playerText(session, line, live))}>ابعتله واتساب</a>
            )}
            {!live && line.total > 0 && (
              <button className={session.paidIds?.includes(line.id) ? 'toggle on' : 'ghost'} aria-pressed={!!session.paidIds?.includes(line.id)} onClick={() => togglePaid(line.id)}>{session.paidIds?.includes(line.id) ? 'دفع ✓' : 'علّم إنه دفع'}</button>
            )}
            {!live && <button className="ghost" onClick={() => setReceipt(line)}>الإيصال</button>}
          </motion.div>
        );
      })}

      {out.length > 0 && <p className="muted">ما لعبوش: {out.join('، ')}</p>}

      <div className="totals">
        <span>تشيك المحل</span><b>{bill.roomCheck} ج</b>
        <span>المتجمع</span><b>{bill.collected} ج</b>
        {!!session.paidIds?.length && <><span>لسه ما اتدفعش</span><b>{owed} ج</b></>}
      </div>
      </div>

      {live ? (
        <>
          <button className="go" onClick={stop}>وقّف العداد وحاسب</button>
          <button className="ghost" onClick={() => navigate('/session')}>رجوع للقعدة</button>
        </>
      ) : (
        <>
          <button onClick={async () => setCopied(await shareText(summaryText(session, bill)))}>ابعت الملخص للجروب</button>
          {copied && <p role="status">الملخص اتنسخ، الزقه في الجروب</p>}

          {!paid && (
            <>
              {beforeStop && <button onClick={undoStop}>رجّع العداد</button>}
              <button className="ghost" onClick={() => setActual(String(session.actual ?? ''))}>التشيك طلع رقم تاني؟</button>
          <PeriodEditor session={session} onSave={(periods) => { setBeforeStop(null); updateSession(session.id, (s) => ({ ...s, periods })); }} />
              <button className="go" onClick={() => setPaying(true)}>تم الدفع</button>
              <button className="ghost" onClick={() => navigate('/session')}>رجوع للقعدة</button>
            </>
          )}
        </>
      )}

      {actual !== null && (
        <Dialog title="المحل حسب كام؟" onClose={() => setActual(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            updateSession(session.id, (s) => ({ ...s, actual: actual === '' ? undefined : Number(actual) }));
            setActual(null);
          }}>
            <label>التشيك كله بالطلبات (سيبه فاضي لحساب العداد)<input type="number" inputMode="numeric" min={session.orders.reduce((sum, o) => sum + o.price, 0)} step={1} value={actual} onChange={(e) => setActual(e.target.value)} /></label>
            <button>احفظ</button>
          </form>
        </Dialog>
      )}

      {paid && <button className="ghost" onClick={() => setDeleting(true)}>امسح القعدة من السجل</button>}
      {deleting && (
        <Confirm
          title="تمسح القعدة دي خالص؟" yes="امسح القعدة" onClose={() => setDeleting(false)}
          onYes={() => {
            update((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== session.id) }));
          }}
        />
      )}

      {staff && (
        <Dialog title={staff}>
          <button onClick={() => setStaff('')}>تمام، قولتله</button>
        </Dialog>
      )}
      {paying && (
        <Confirm
          title="تقفل الحساب؟ مش هتقدر تعدّل الأوقات بعد كده" yes="أيوه، اتدفع" tone="go" onClose={() => setPaying(false)}
          onYes={() => updateSession(session.id, (s) => ({ ...s, status: 'paid' }))}
        />
      )}
      {receipt && <Receipt session={session} line={receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}
