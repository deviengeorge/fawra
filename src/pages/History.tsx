import { t } from '../i18n';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar';
import { Confirm, Sheets } from '../components/Dialog';
import { Empty } from '../components/Empty';
import { Icon } from '../components/Icon';
import { useHold } from '../components/useHold';
import { useSheet } from '../components/useSheet';
import { debts, unsettled } from '../lib/debts';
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
      <h1>{t('history.title')}</h1>
      {owed.length > 0 && <h2>{t('history.owed')}</h2>}
      {owed.map((d) => (
        <div className="card" key={`${d.id} ${d.to?.id}`}>
          <div className="row">
            <span className="flex min-w-0 items-center gap-3">
              <Avatar id={d.id} />
              <strong>{d.name}</strong>
              {d.to && <span className="meta">{t('history.owesTo', { name: d.to.name })}</span>}
            </span>
            <b className="money">{t('money', { n: d.total })}</b>
          </div>
          {d.items.map((i) => (
            <Link className="row min-h-tap text-label underline" key={i.sessionId} to={`/check/${i.sessionId}`}>
              <span>
                {i.room} · {date(i.createdAt)}
              </span>
              <span>{t('money', { n: i.amount })}</span>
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
              {t('history.remind')}
            </a>
          </div>
        </div>
      ))}
      {owed.length > 0 && <h2>{t('history.sessions')}</h2>}
      {paid.length === 0 && (
        <Empty icon="history" title={t('history.empty')}>
          <Link className="button go w-full" to="/">
            {t('history.start')}
          </Link>
        </Empty>
      )}
      {paid.map((s, i) => {
        const bill = computeBill(s, 0);
        const owing = unsettled(s, bill.lines).length > 0;
        return (
          <motion.div key={s.id} initial={{ y: 24 }} animate={{ y: 0 }} transition={{ delay: i * 0.05 }}>
            <Link className="card" to={`/check/${s.id}`} {...hold(() => open('delete', { of: s.id }))}>
              <div className="row">
                <strong>{s.room.name}</strong>
                <b className="money">{t('money', { n: bill.collected })}</b>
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
                <span className="self-start rounded-full bg-clock px-3 text-label font-bold">{t('history.owing')}</span>
              )}
            </Link>
          </motion.div>
        );
      })}
      {paid.length > 0 && <p className="muted">{t('history.holdHint')}</p>}
      <Sheets>
        {sheet === 'delete' && of && (
          <Confirm
            title={t('session.deleteAsk')}
            yes={t('session.delete')}
            onClose={close}
            onYes={() => update(deleteSession(of))}
          />
        )}
      </Sheets>
    </>
  );
}
