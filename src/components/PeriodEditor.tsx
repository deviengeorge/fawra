import { Avatar } from './Avatar';
import { useState } from 'react';
import { validatePeriods, type PeriodError } from '../lib/session';
import type { Period, Session } from '../lib/types';
import { uid } from '../lib/uid';
import { Dialog, Sheets } from './Dialog';

const toInput = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 19);

const ERRORS: Record<PeriodError, string> = {
  order: 'النهاية لازم تبقى بعد البداية',
  future: 'الوقت ده لسه ما جاش',
  overlap: 'في فترتين داخلين في بعض',
  players: 'كل فترة لازم فيها من 1 لـ 4 زباين',
};

export function PeriodEditor({ session, onSave }: { session: Session; onSave: (p: Period[]) => void }) {
  const [draft, setDraft] = useState<Period[] | null>(null);
  const [error, setError] = useState<PeriodError | null>(null);

  const set = (id: string, patch: Partial<Period>) =>
    setDraft(draft!.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const save = () => {
    const problem = validatePeriods(draft!, Date.now());
    if (problem) return setError(problem);
    onSave([...draft!].sort((a, b) => a.start - b.start));
    setDraft(null);
  };

  const nextDay = (ms: number) => new Date(ms).toDateString() !== new Date(session.createdAt).toDateString();

  const add = () => {
    const end = Math.floor(Date.now() / 1000) * 1000;
    const start = draft!.at(-1)?.end ?? end - 600_000;
    setDraft([...draft!, { id: uid(), start, end, playerIds: [] }]);
  };

  return (
    <>
      <button
        className="ghost"
        onClick={() => {
          setDraft(session.periods);
          setError(null);
        }}
      >
        نسيت توقف أو تحوّل؟ عدّل الأوقات
      </button>
      <Sheets>
        {draft && (
          <Dialog title="الفترات" onClose={() => setDraft(null)}>
            {draft.map((p) => (
              <fieldset key={p.id}>
                {(['start', 'end'] as const).map((key) => (
                  <label key={key}>
                    {key === 'start' ? 'من' : 'لحد'} {nextDay(p[key]!) && <em>تاني يوم</em>}
                    <input
                      type="datetime-local"
                      step="1"
                      value={toInput(p[key]!)}
                      onChange={(e) => e.target.value && set(p.id, { [key]: new Date(e.target.value).getTime() })}
                    />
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
                <button className="ghost" onClick={() => setDraft(draft.filter((x) => x.id !== p.id))}>
                  امسح الفترة
                </button>
              </fieldset>
            ))}
            <button className="ghost" onClick={add}>
              + فترة
            </button>
            {error && (
              <p className="error" role="alert">
                {ERRORS[error]}
              </p>
            )}
            <button onClick={save}>احفظ الأوقات</button>
          </Dialog>
        )}
      </Sheets>
    </>
  );
}
