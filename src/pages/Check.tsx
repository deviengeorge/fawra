import { Avatar } from '../components/Avatar';
import { motion } from 'motion/react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Clock } from '../components/Clock';
import { Confirm } from '../components/Dialog';
import { PeriodEditor } from '../components/PeriodEditor';
import { Receipt } from '../components/Receipt';
import { date } from '../lib/format';
import { computeBill, type BillLine } from '../lib/money';
import { running } from '../lib/session';
import { shareText } from '../lib/share';
import { summaryText } from '../lib/summary';
import { useStore } from '../store';

export function Check() {
  const { id } = useParams();
  const { data, updateSession } = useStore();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [receipt, setReceipt] = useState<BillLine | null>(null);
  const [copied, setCopied] = useState(false);
  const session = data.sessions.find((s) => s.id === id);

  if (!session) return <Navigate to="/" replace />;
  if (running(session.periods)) return <Navigate to="/session" replace />;

  const paid = session.status === 'paid';
  const bill = computeBill(session, 0); // nothing is running, "now" is unused

  return (
    <>
      <div className="fulltime">
      <header className="bug">
        <div>
          <h1>صفارة النهاية</h1>
          <span className="badge">{session.room.name} · {date(session.createdAt)}</span>
        </div>
        <div className="time"><Clock ms={bill.roomSingleMs + bill.roomMultiMs} /></div>
      </header>

      {bill.lines.map((line, i) => {
        const hasReceipt = line.singleMs + line.multiMs > 0 || line.items.length > 0;
        return (
          <motion.div
            className={`card stat${line.total ? '' : ' zero'}`} key={line.id}
            initial={{ y: 24 }} animate={{ y: 0 }} transition={{ delay: i * 0.07 }}
          >
            <div className="row"><Avatar id={line.id} /><strong>{line.name}</strong><b className="money">{line.total} ج</b></div>
            <span>سنجل <Clock ms={line.singleMs} /> · مالتي <Clock ms={line.multiMs} /></span>
            <span>لعب {line.play} ج · طلبات {line.orders} ج</span>
            {hasReceipt && <button className="ghost" onClick={() => setReceipt(line)}>الإيصال</button>}
          </motion.div>
        );
      })}

      <div className="totals">
        <span>تشيك المحل</span><b>{bill.roomCheck} ج</b>
        <span>المتجمع</span><b>{bill.collected} ج</b>
      </div>
      </div>

      <button onClick={async () => setCopied(await shareText(summaryText(session, bill)))}>ابعت الملخص للجروب</button>
      {copied && <p role="status">الملخص اتنسخ، الزقه في الجروب</p>}

      {!paid && (
        <>
          <PeriodEditor session={session} onSave={(periods) => updateSession(session.id, (s) => ({ ...s, periods }))} />
          <button className="go" onClick={() => setPaying(true)}>تم الدفع</button>
          <button className="ghost" onClick={() => navigate('/session')}>رجوع للقعدة</button>
        </>
      )}

      {paying && (
        <Confirm
          title="كله دفع؟ مش هتقدر تعدّل بعد كده" yes="أيوه، اتدفع" onClose={() => setPaying(false)}
          onYes={() => updateSession(session.id, (s) => ({ ...s, status: 'paid' }))}
        />
      )}
      {receipt && <Receipt session={session} line={receipt} onClose={() => setReceipt(null)} />}
    </>
  );
}
