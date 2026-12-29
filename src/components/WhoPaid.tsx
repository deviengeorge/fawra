import { t } from '../i18n';
import { togglePayer } from '../lib/services/session';
import type { Session } from '../lib/types';
import { useStore } from '../store';

/** Who paid the shop for everyone, so the history knows who the others owe. */
export function WhoPaid({ session }: { session: Session }) {
  const { updateSession } = useStore();
  return (
    <>
      <h2>{t('check.whoPaid')}</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t('check.whoPaid')}>
        {session.players.map((p) => {
          const on = session.payerId === p.id;
          return (
            <button
              key={p.id}
              className={on ? 'toggle on' : 'ghost'}
              aria-pressed={on}
              onClick={() => updateSession(session.id, togglePayer(p.id))}
            >
              {p.name}
            </button>
          );
        })}
      </div>
    </>
  );
}
