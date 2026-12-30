import { useState } from 'react';
import { useParams } from 'react-router';
import { CheckActions } from '../components/CheckActions';
import { CheckDialogs } from '../components/CheckDialogs';
import { Clock, useNow } from '../components/Clock';
import { Leave } from '../components/Leave';
import { MatchList } from '../components/Matches';
import { PlayerCard } from '../components/PlayerCard';
import { Total } from '../components/Total';
import { useSheet } from '../components/useSheet';
import { useStop } from '../components/useStop';
import { WhoPaid } from '../components/WhoPaid';
import { t } from '../i18n';
import { cue } from '../lib/feedback';
import { date } from '../lib/format';
import { computeBill, hasCharges, unpaidTotal } from '../lib/money';
import { setPeriods, togglePaid } from '../lib/services/session';
import { running } from '../lib/session';
import type { Period } from '../lib/types';
import { useStore } from '../store';

export function Check() {
  const { id } = useParams();
  const { data, updateSession } = useStore();
  const { sheet, of, open, close } = useSheet();
  const [staff, setStaff] = useState('');
  const session = data.sessions.find((s) => s.id === id);
  const live = !!session && !!running(session.periods);
  const now = useNow(live);
  const clock = useStop(session);

  if (!session) return <Leave to="/history" />; // unknown or just deleted

  const bill = computeBill(session, now);
  const didNotPlayNames = bill.lines.filter((l) => !hasCharges(l)).map((l) => l.name);
  const unpaid = unpaidTotal(bill.lines, [...(session.paidIds ?? []), session.payerId ?? '']);
  /** The player whose receipt is open, if any. */
  const receiptLine = sheet === 'receipt' ? bill.lines.find((l) => l.id === of) : undefined;

  /** Marks a player paid, or takes it back. Sound only when marking paid. */
  const togglePlayerPaid = (playerId: string) => {
    if (!session.paidIds?.includes(playerId)) cue('paid');
    updateSession(session.id, togglePaid(playerId));
  };
  /** Saves hand-edited times; the earlier stop can no longer be undone. */
  const savePeriods = (periods: Period[]) => {
    clock.forget();
    updateSession(session.id, setPeriods(periods));
  };
  /** Stops the clock and opens the alert to tell the staff. */
  const stopClock = () => setStaff(clock.stop());
  /** Takes the stop back and tells the staff to start again. */
  const undoStopClock = () => setStaff(clock.undo().text);

  return (
    <>
      <header className="bug">
        <div>
          <h1>{t(live ? 'check.live' : 'check.final')}</h1>
          <span className="badge">
            {session.room.name} · {date(session.createdAt)}
            {session.startedBy && ` · ${t('transfer.startedBy', { name: session.startedBy })}`}
          </span>
        </div>
        <div className="time">
          <Clock ms={bill.roomSingleMs + bill.roomMultiMs} />
        </div>
      </header>

      <div className="totals">
        <Total label={t('check.roomCheck')} value={bill.roomCheck} />
        <Total label={t('check.collected')} value={bill.collected} />
        {(!!session.paidIds?.length || !!session.payerId) && <Total wide label={t('check.owed')} value={unpaid} />}
      </div>

      {!live && session.players.length > 1 && <WhoPaid session={session} />}

      {bill.lines.filter(hasCharges).map((line, index) => (
        <PlayerCard
          key={line.id}
          session={session}
          line={line}
          index={index}
          live={live}
          onReceipt={() => open('receipt', { of: line.id })}
          onTogglePaid={() => togglePlayerPaid(line.id)}
        />
      ))}

      {didNotPlayNames.length > 0 && (
        <p className="muted">{t('check.didNotPlay', { names: didNotPlayNames.join(t('list.comma')) })}</p>
      )}

      {!!session.matches?.length && <h2>{t('match.results')}</h2>}
      <MatchList players={session.players} matches={session.matches ?? []} />

      <CheckActions
        session={session}
        bill={bill}
        live={live}
        canUndo={clock.canUndo}
        onStop={stopClock}
        onUndoStop={undoStopClock}
        onPeriodsSave={savePeriods}
        onOpen={open}
      />

      <CheckDialogs
        session={session}
        sheet={sheet}
        receiptLine={receiptLine}
        staff={staff}
        onStaffDone={() => setStaff('')}
        onClose={close}
      />
    </>
  );
}
