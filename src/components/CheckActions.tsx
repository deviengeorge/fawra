import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { t } from '../i18n';
import type { Bill } from '../lib/money';
import { shareText } from '../lib/share';
import { summaryText } from '../lib/summary';
import type { Period, Session } from '../lib/types';
import { useStore } from '../store';
import { Icon } from './Icon';
import { PeriodEditor } from './PeriodEditor';

type Props = {
  session: Session;
  bill: Bill;
  /** Clock still running. */
  live: boolean;
  canUndo: boolean;
  onStop: () => void;
  onUndoStop: () => void;
  onPeriodsSave: (periods: Period[]) => void;
  onOpen: (sheet: 'payto' | 'actual' | 'delete' | 'pay') => void;
};

/** Every button under the player cards, plus the fixed bar that stops or settles. */
export function CheckActions({ session, bill, live, canUndo, onStop, onUndoStop, onPeriodsSave, onOpen }: Props) {
  const { data } = useStore();
  const navigate = useNavigate();
  const [copiedText, setCopiedText] = useState('');
  const paid = session.status === 'paid';
  const summary = summaryText(session, bill, data.payTo);

  /** Shares the check with the group; remembers the text when it was copied instead. */
  const shareSummary = async () => setCopiedText((await shareText(summary)) ? summary : '');

  return (
    <>
      <div className="stack mt-4">
        {!live && (
          <>
            <button onClick={shareSummary}>
              <Icon name="send" />
              {t('check.shareGroup')}
            </button>
            {/* hidden once the check changes: the clipboard holds the old text */}
            {copiedText === summary && (
              <p role="status" className="muted text-center">
                {t('check.copied')}
              </p>
            )}
            <button className="ghost" onClick={() => onOpen('payto')}>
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
            <button className="ghost" onClick={() => onOpen('actual')}>
              {t('check.otherNumber')}
            </button>
            <PeriodEditor session={session} onSave={onPeriodsSave} />
          </>
        )}
        {!paid && (
          <button className="ghost" onClick={() => navigate('/session')}>
            {t('check.backToSession')}
          </button>
        )}
        {paid && (
          <button className="ghost danger" onClick={() => onOpen('delete')}>
            {t('check.deleteFromHistory')}
          </button>
        )}
      </div>

      <AnimatePresence>
        {!paid && (
          <motion.div className="actions" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '250%' }}>
            {live ? (
              <button className="go" onClick={onStop}>
                {t('check.stopAndSettle')}
              </button>
            ) : (
              <>
                {canUndo && <button onClick={onUndoStop}>{t('clock.undo')}</button>}
                <button className="go" onClick={() => onOpen('pay')}>
                  {t('check.settle')}
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
