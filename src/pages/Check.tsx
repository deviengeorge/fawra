import { t } from '../i18n';
import { Avatar } from '../components/Avatar';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Clock, useNow } from '../components/Clock';
import { ActualDialog, PayToDialog } from '../components/CheckSheets';
import { Confirm, Dialog, Sheets } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { Leave } from '../components/Leave';
import { Count } from '../components/Count';
import { MatchList } from '../components/Matches';
import { PeriodEditor } from '../components/PeriodEditor';
import { Receipt } from '../components/Receipt';
import { useSheet } from '../components/useSheet';
import { useStop } from '../components/useStop';
import { cue } from '../lib/feedback';
import { date } from '../lib/format';
import { computeBill, type BillLine } from '../lib/money';
import { markPaid, setActual, setPeriods, togglePaid } from '../lib/services/session';
import { running } from '../lib/session';
import { shareText, waLink } from '../lib/share';
import { playerText, summaryText } from '../lib/summary';
import { deleteSession, setPayTo } from '../lib/services/data';
import { useStore } from '../store';

export function Check() {
  const { id } = useParams();
  const { data, update, updateSession } = useStore();
  const navigate = useNavigate();
  const { sheet, of, open, close } = useSheet();
  const [copied, setCopied] = useState(false);
  const [staff, setStaff] = useState('');
  const session = data.sessions.find((s) => s.id === id);
  const live = !!session && !!running(session.periods);
  const now = useNow(live);
  const clock = useStop(session);

  if (!session) return <Leave to="/history" />; // unknown or just deleted

  const paid = session.status === 'paid';
  const bill = computeBill(session, now);
  const took = (l: BillLine) => l.singleMs + l.multiMs > 0 || l.items.length > 0;
  const out = bill.lines.filter((l) => !took(l)).map((l) => l.name);
  const tick = (pid: string) => {
    if (!session.paidIds?.includes(pid)) cue('paid');
    updateSession(session.id, togglePaid(pid));
  };
  const receipt = sheet === 'receipt' ? bill.lines.find((l) => l.id === of) : undefined;
  const owed = bill.lines.filter((l) => !session.paidIds?.includes(l.id)).reduce((sum, l) => sum + l.total, 0);
  const stop = () => setStaff(clock.stop());
  const undoStop = () => setStaff(clock.undo().text);

  return (
    <>
      <header className="bug">
        <div>
          <h1>{t(live ? 'check.live' : 'check.final')}</h1>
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
          <span>{t('check.roomCheck')}</span>
          <b>
            <Count value={bill.roomCheck} /> {t('egp')}
          </b>
        </div>
        <div>
          <span>{t('check.collected')}</span>
          <b>
            <Count value={bill.collected} /> {t('egp')}
          </b>
        </div>
        {!!session.paidIds?.length && (
          <div className="wide">
            <span>{t('check.owed')}</span>
            <b>
              <Count value={owed} /> {t('egp')}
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
                  <b className="money">{t('money', { n: line.total })}</b>
                  <Icon name="next" />
                </span>
              </summary>
              <div className="flex flex-col gap-2 pt-2">
                <div className="chips">
                  <span>
                    {t('check.play')} <b>{t('money', { n: line.play })}</b>
                  </span>
                  <span>
                    {t('check.orders')} <b>{t('money', { n: line.orders })}</b>
                  </span>
                </div>
                <span className="meta">
                  {t('mode.single')} <Clock ms={line.singleMs} /> · {t('mode.multi')} <Clock ms={line.multiMs} />
                </span>
                <div className="acts mt-1">
                  {line.total > 0 && (
                    <a
                      className="button fill"
                      target="_blank"
                      rel="noopener"
                      aria-label={t('whatsapp.send')}
                      href={waLink(
                        data.players.find((p) => p.id === line.id)?.phone,
                        playerText(session, line, live, false, data.payTo),
                      )}
                    >
                      <Icon name="send" />
                      {t('whatsapp.name')}
                    </a>
                  )}
                  {!live && (
                    <button className="ghost" onClick={() => open('receipt', { of: line.id })}>
                      <Icon name="receipt" />
                      {t('receipt.title')}
                    </button>
                  )}
                </div>
                {!live && line.total > 0 && (
                  <button className={done ? 'toggle on' : 'ghost'} aria-pressed={done} onClick={() => tick(line.id)}>
                    {t(done ? 'check.paid' : 'check.markPaid')}
                  </button>
                )}
              </div>
            </details>
          </motion.div>
        );
      })}

      {out.length > 0 && <p className="muted">{t('check.didNotPlay', { names: out.join(t('list.comma')) })}</p>}

      {!!session.matches?.length && <h2>{t('match.results')}</h2>}
      <MatchList players={session.players} matches={session.matches ?? []} />

      <div className="stack mt-4">
        {!live && (
          <>
            <button onClick={async () => setCopied(await shareText(summaryText(session, bill, data.payTo)))}>
              <Icon name="send" />
              {t('check.shareGroup')}
            </button>
            {copied && (
              <p role="status" className="muted text-center">
                {t('check.copied')}
              </p>
            )}
            <button className="ghost" onClick={() => open('payto')}>
              {data.payTo ? (
                <span>
                  {t('payto.to')} <bdi>{data.payTo}</bdi> · {t('common.edit')}
                </span>
              ) : (
                t('payto.add')
              )}
            </button>
          </>
        )}
        {!live && !paid && (
          <>
            <button className="ghost" onClick={() => open('actual')}>
              {t('check.otherNumber')}
            </button>
            <PeriodEditor
              session={session}
              onSave={(periods) => {
                clock.forget();
                updateSession(session.id, setPeriods(periods));
              }}
            />
          </>
        )}
        {!paid && (
          <button className="ghost" onClick={() => navigate('/session')}>
            {t('check.backToSession')}
          </button>
        )}
        {paid && (
          <button className="ghost danger" onClick={() => open('delete')}>
            {t('check.deleteFromHistory')}
          </button>
        )}
      </div>

      <AnimatePresence>
        {!paid && (
          <motion.div className="actions" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '250%' }}>
            {live ? (
              <button className="go" onClick={stop}>
                {t('check.stopAndSettle')}
              </button>
            ) : (
              <>
                {clock.canUndo && <button onClick={undoStop}>{t('clock.undo')}</button>}
                <button className="go" onClick={() => open('pay')}>
                  {t('check.settle')}
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Sheets>
        {sheet === 'actual' && (
          <ActualDialog
            session={session}
            onSave={(actual) => {
              updateSession(session.id, setActual(actual));
              close();
            }}
            onClose={close}
          />
        )}
      </Sheets>

      <Sheets>
        {sheet === 'payto' && (
          <PayToDialog
            current={data.payTo ?? ''}
            onSave={(payTo) => {
              update(setPayTo(payTo ?? ''));
              close();
            }}
            onClose={close}
          />
        )}
      </Sheets>

      <Sheets>
        {sheet === 'delete' && (
          <Confirm
            title={t('session.deleteAsk')}
            yes={t('session.delete')}
            onClose={close}
            onYes={() => {
              update(deleteSession(session.id));
            }}
          />
        )}
      </Sheets>

      <Sheets>
        {staff && (
          <Dialog title={staff}>
            <button onClick={() => setStaff('')}>{t('staff.done')}</button>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'pay' && (
          <Confirm
            title={t('check.closeAsk')}
            yes={t('check.closeYes')}
            tone="go"
            onClose={close}
            onYes={() => {
              cue('paid');
              updateSession(session.id, markPaid);
            }}
          />
        )}
      </Sheets>
      <Sheets>{receipt && <Receipt session={session} line={receipt} onClose={close} />}</Sheets>
    </>
  );
}
