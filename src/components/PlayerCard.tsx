import { motion } from 'motion/react';
import { t } from '../i18n';
import type { BillLine } from '../lib/money';
import { budgetLevel } from '../lib/money';
import { waLink } from '../lib/share';
import { playerText } from '../lib/summary';
import type { Session } from '../lib/types';
import { useStore } from '../store';
import { Avatar } from './Avatar';
import { BudgetForm } from './BudgetForm';
import { Clock } from './Clock';
import { Icon } from './Icon';

type Props = {
  session: Session;
  line: BillLine;
  /** Position in the list, staggers the entry animation. */
  index: number;
  /** Clock still running: no receipt and no paid button yet. */
  live: boolean;
  onReceipt: () => void;
  onTogglePaid: () => void;
};

/** One player on the check: total, and on open the details and actions. */
export function PlayerCard({ session, line, index, live, onReceipt, onTogglePaid }: Props) {
  const { data } = useStore();
  const done = !!session.paidIds?.includes(line.id);
  const level = budgetLevel(line.total, session.budgets?.[line.id]);

  return (
    <motion.div
      className={`card stat${line.total ? '' : ' zero'}${done ? ' paid' : ''}`}
      initial={{ y: 24 }}
      animate={{ y: 0, scale: done ? [1, 1.04, 1] : 1 }}
      transition={{ delay: done ? 0 : index * 0.07 }}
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
            {level && <span className={`budget ${level}`}>{t(`budget.${level}`)}</span>}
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
          {session.status === 'open' && <BudgetForm session={session} playerId={line.id} />}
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
              <button className="ghost" onClick={onReceipt}>
                <Icon name="receipt" />
                {t('receipt.title')}
              </button>
            )}
          </div>
          {!live && line.total > 0 && session.payerId !== line.id && (
            <button className={done ? 'toggle on' : 'ghost'} aria-pressed={done} onClick={onTogglePaid}>
              {t(done ? 'check.paid' : 'check.markPaid')}
            </button>
          )}
        </div>
      </details>
    </motion.div>
  );
}
