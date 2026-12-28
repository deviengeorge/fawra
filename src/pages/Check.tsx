import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { Count } from '../components/Count';
import { MatchList } from '../components/Matches';
import { PeriodEditor } from '../components/PeriodEditor';
import { Receipt } from '../components/Receipt';
import { cue } from '../lib/feedback';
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
  const [payTo, setPayTo] = useState<string | null>(null);
  const session = data.sessions.find((s) => s.id === id);

  if (!session) return <Navigate to="/history" replace />; // unknown or just deleted

  const paid = session.status === 'paid';
  const live = !!running(session.periods);
  const bill = computeBill(session, now);
  const took = (l: BillLine) => l.singleMs + l.multiMs > 0 || l.items.length > 0;
  const out = bill.lines.filter((l) => !took(l)).map((l) => l.name);
  const togglePaid = (pid: string) => {
    if (!session.paidIds?.includes(pid)) cue('paid');
    updateSession(session.id, (s) => {
      const ids = s.paidIds ?? [];
      return { ...s, paidIds: ids.includes(pid) ? ids.filter((x) => x !== pid) : [...ids, pid] };
    });
  };
  const owed = bill.lines.filter((l) => !session.paidIds?.includes(l.id)).reduce((sum, l) => sum + l.total, 0);
  const stop = () => {
    const at = Math.floor(Date.now() / 1000) * 1000;
    setBeforeStop(session.periods);
    updateSession(session.id, (s) => ({ ...s, periods: apply(s.periods, [], at) }));
    setStaff('قول للستاف يوقف العداد');
    cue('fulltime');
  };
  // as if stop was never pressed
  const undoStop = () => {
    updateSession(session.id, (s) => ({ ...s, periods: beforeStop! }));
    setStaff(`قول للستاف يشغّل ${MODE[modeOf(running(beforeStop!)!.playerIds.length)]}`);
    setBeforeStop(null);
    cue('alarm');
  };

  return (
    <>
      <header className="bug">
        <div>
          <h1>{live ? 'الحساب لحد دلوقتي' : 'صفارة النهاية'}</h1>
          <span className="badge">
            {session.room.name} · {date(session.createdAt)}
          </span>
        </div>
        <div className="time">
          <Clock ms={bill.roomSingleMs + bill.roomMultiMs} />
        </div>
      </header>

      <div className="totals">
        <div>
          <span>تشيك المحل</span>
          <b>
            <Count value={bill.roomCheck} /> ج
          </b>
        </div>
        <div>
          <span>المتجمع</span>
          <b>
            <Count value={bill.collected} /> ج
          </b>
        </div>
        {!!session.paidIds?.length && (
          <div className="wide">
            <span>لسه ما اتدفعش</span>
            <b>
              <Count value={owed} /> ج
            </b>
          </div>
        )}
      </div>

      {bill.lines.filter(took).map((line, i) => {
        const done = !!session.paidIds?.includes(line.id);
        return (
          <motion.div
            className={`card stat${line.total ? '' : ' zero'}${done ? ' paid' : ''}`}
            key={line.id}
            initial={{ y: 24 }}
            animate={{ y: 0, scale: done ? [1, 1.04, 1] : 1 }}
            transition={{ delay: done ? 0 : i * 0.07 }}
          >
            <details>
              <summary className="row">
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar id={line.id} />
                  <strong>{line.name}</strong>
                </span>
                <span className="flex items-center gap-2">
                  {done && (
                    <span className="stamp" aria-hidden>
                      ✓
                    </span>
                  )}
                  <b className="money">{line.total} ج</b>
                  <Icon name="next" />
                </span>
              </summary>
              <div className="flex flex-col gap-2 pt-2">
                <div className="chips">
                  <span>
                    لعب <b>{line.play} ج</b>
                  </span>
                  <span>
                    طلبات <b>{line.orders} ج</b>
                  </span>
                </div>
                <span className="meta">
                  سنجل <Clock ms={line.singleMs} /> · مالتي <Clock ms={line.multiMs} />
                </span>
                <div className="acts mt-1">
                  {line.total > 0 && (
                    <a
                      className="button fill"
                      target="_blank"
                      rel="noopener"
                      aria-label="ابعتله واتساب"
                      href={waLink(
                        data.players.find((p) => p.id === line.id)?.phone,
                        playerText(session, line, live, false, data.payTo),
                      )}
                    >
                      <Icon name="send" />
                      واتساب
                    </a>
                  )}
                  {!live && (
                    <button className="ghost" onClick={() => setReceipt(line)}>
                      <Icon name="receipt" />
                      الإيصال
                    </button>
                  )}
                </div>
                {!live && line.total > 0 && (
                  <button
                    className={done ? 'toggle on' : 'ghost'}
                    aria-pressed={done}
                    onClick={() => togglePaid(line.id)}
                  >
                    {done ? 'دفع ✓' : 'علّم إنه دفع'}
                  </button>
                )}
              </div>
            </details>
          </motion.div>
        );
      })}

      {out.length > 0 && <p className="muted">ما لعبوش: {out.join('، ')}</p>}

      {!!session.matches?.length && <h2>الماتشات</h2>}
      <MatchList players={session.players} matches={session.matches ?? []} />

      <div className="stack mt-4">
        {!live && (
          <>
            <button onClick={async () => setCopied(await shareText(summaryText(session, bill, data.payTo)))}>
              <Icon name="send" />
              ابعت الملخص للجروب
            </button>
            {copied && (
              <p role="status" className="muted text-center">
                الملخص اتنسخ، الزقه في الجروب
              </p>
            )}
            <button className="ghost" onClick={() => setPayTo(data.payTo ?? '')}>
              {data.payTo ? (
                <span>
                  التحويل على <bdi>{data.payTo}</bdi> · عدّل
                </span>
              ) : (
                'ضيف رقم إنستاباي أو محفظة'
              )}
            </button>
          </>
        )}
        {!live && !paid && (
          <>
            <button className="ghost" onClick={() => setActual(String(session.actual ?? ''))}>
              التشيك طلع رقم تاني؟
            </button>
            <PeriodEditor
              session={session}
              onSave={(periods) => {
                setBeforeStop(null);
                updateSession(session.id, (s) => ({ ...s, periods }));
              }}
            />
          </>
        )}
        {!paid && (
          <button className="ghost" onClick={() => navigate('/session')}>
            رجوع للقعدة
          </button>
        )}
        {paid && (
          <button className="ghost" onClick={() => setDeleting(true)}>
            امسح القعدة من السجل
          </button>
        )}
      </div>

      <AnimatePresence>
        {!paid && (
          <motion.div className="actions" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '250%' }}>
            {live ? (
              <button className="go" onClick={stop}>
                وقّف العداد وحاسب
              </button>
            ) : (
              <>
                {beforeStop && <button onClick={undoStop}>رجّع العداد</button>}
                <button className="go" onClick={() => setPaying(true)}>
                  تم الدفع
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Sheets>
        {actual !== null && (
          <Dialog title="المحل حسب كام؟" onClose={() => setActual(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateSession(session.id, (s) => ({ ...s, actual: actual === '' ? undefined : Number(actual) }));
                setActual(null);
              }}
            >
              <label>
                التشيك كله بالطلبات (سيبه فاضي لحساب العداد)
                <input
                  type="number"
                  inputMode="numeric"
                  min={session.orders.reduce((sum, o) => sum + o.price, 0)}
                  step={1}
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                />
              </label>
              <button>احفظ</button>
            </form>
          </Dialog>
        )}
      </Sheets>

      <Sheets>
        {payTo !== null && (
          <Dialog title="التحويل على إيه؟" onClose={() => setPayTo(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                update((d) => ({ ...d, payTo: payTo.trim() || undefined }));
                setPayTo(null);
              }}
            >
              <label>
                إنستاباي أو رقم محفظة (بيتكتب في الرسايل والإيصال)
                <input
                  dir="ltr"
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={payTo}
                  onChange={(e) => setPayTo(e.target.value)}
                />
              </label>
              <button>احفظ</button>
            </form>
          </Dialog>
        )}
      </Sheets>

      <Sheets>
        {deleting && (
          <Confirm
            title="تمسح القعدة دي خالص؟"
            yes="امسح القعدة"
            onClose={() => setDeleting(false)}
            onYes={() => {
              update((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== session.id) }));
            }}
          />
        )}
      </Sheets>

      <Sheets>
        {staff && (
          <Dialog title={staff}>
            <button onClick={() => setStaff('')}>تمام، قولتله</button>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {paying && (
          <Confirm
            title="تقفل الحساب؟ مش هتقدر تعدّل الأوقات بعد كده"
            yes="أيوه، اتدفع"
            tone="go"
            onClose={() => setPaying(false)}
            onYes={() => {
              cue('paid');
              updateSession(session.id, (s) => ({ ...s, status: 'paid' }));
            }}
          />
        )}
      </Sheets>
      <Sheets>{receipt && <Receipt session={session} line={receipt} onClose={() => setReceipt(null)} />}</Sheets>
    </>
  );
}
