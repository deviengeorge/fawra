import { t } from '../i18n';
import { Avatar } from './Avatar';
import { useState } from 'react';
import { validatePeriods, type PeriodError } from '../lib/session';
import type { Period, Session } from '../lib/types';
import { exactDate } from '../lib/format';
import { uid } from '../lib/uid';
import { Dialog, Sheets } from './Dialog';
import { useSheet } from './useSheet';

const toInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 19);

type Props = { session: Session; onSave: (p: Period[]) => void };

export function PeriodEditor(props: Props) {
  const { sheet, open, close } = useSheet();
  return (
    <>
      <button className="ghost" onClick={() => open('periods')}>
        {t('periods.open')}
      </button>
      <Sheets>{sheet === 'periods' && <PeriodSheet {...props} onClose={close} />}</Sheets>
    </>
  );
}

function PeriodSheet({ session, onSave, onClose }: Props & { onClose: () => void }) {
  const [draft, setDraft] = useState(session.periods);
  const [error, setError] = useState<PeriodError | null>(null);

  const set = (id: string, patch: Partial<Period>) =>
    setDraft(draft.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const save = () => {
    const problem = validatePeriods(draft, Date.now());
    if (problem) return setError(problem);
    onSave([...draft].sort((a, b) => a.start - b.start));
    onClose();
  };

  const nextDay = (ms: number) => new Date(ms).toDateString() !== new Date(session.createdAt).toDateString();

  const add = () => {
    const end = Math.floor(Date.now() / 1000) * 1000;
    const start = draft.at(-1)?.end ?? end - 600_000;
    setDraft([...draft, { id: uid(), start, end, playerIds: [] }]);
  };

  return (
    <Dialog title={t('periods.title')} onClose={onClose}>
      {draft.map((p) => (
        <fieldset key={p.id}>
          {(['start', 'end'] as const).map((key) => (
            <label key={key}>
              {t(key === 'start' ? 'periods.from' : 'periods.to')} {nextDay(p[key]!) && <em>{t('periods.nextDay')}</em>}
              {/* the native field formats by the phone's language: keep its picker, draw our own text */}
              <span className="relative flex min-h-tap items-center rounded-btn bg-strap px-3 text-base text-ink focus-within:outline-3 focus-within:outline-clock">
                <bdi>{exactDate(p[key]!)}</bdi>
                <input
                  className="absolute inset-0 size-full opacity-0"
                  type="datetime-local"
                  step="1"
                  value={toInput(p[key]!)}
                  onClick={(e) => e.currentTarget.showPicker?.()}
                  onChange={(e) => e.target.value && set(p.id, { [key]: new Date(e.target.value).getTime() })}
                />
              </span>
            </label>
          ))}
          <div className="items">
            {session.players.map((player) => {
              const on = p.playerIds.includes(player.id);
              return (
                <button
                  key={player.id}
                  className={on ? 'toggle on' : 'toggle'}
                  aria-pressed={on}
                  disabled={!on && p.playerIds.length >= 4}
                  onClick={() =>
                    set(p.id, {
                      playerIds: on ? p.playerIds.filter((x) => x !== player.id) : [...p.playerIds, player.id],
                    })
                  }
                >
                  <Avatar id={player.id} />
                  {player.name}
                </button>
              );
            })}
          </div>
          <button className="ghost danger" onClick={() => setDraft(draft.filter((x) => x.id !== p.id))}>
            {t('periods.delete')}
          </button>
        </fieldset>
      ))}
      <button className="ghost" onClick={add}>
        {t('periods.add')}
      </button>
      {error && (
        <p className="error" role="alert">
          {t(`periods.error.${error}`)}
        </p>
      )}
      <button onClick={save}>{t('periods.save')}</button>
    </Dialog>
  );
}
