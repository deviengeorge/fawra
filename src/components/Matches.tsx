import { useState } from 'react';
import { cue } from '../lib/feedback';
import { kooz } from '../lib/kooz';
import type { Match, Player } from '../lib/types';
import { Confirm, Dialog, Sheets } from './Dialog';
import { Icon } from './Icon';
import { useSheet } from './useSheet';

const names = (players: Player[], ids: string[]) =>
  players
    .filter((p) => ids.includes(p.id))
    .map((p) => p.name)
    .join(' و');

export function MatchList({
  players,
  matches,
  onRemove,
}: {
  players: Player[];
  matches: Match[];
  onRemove?: (id: string) => void;
}) {
  const worst = kooz(matches);
  const { sheet, of, open, close } = useSheet();
  return (
    <>
      {worst.ids.length > 0 && (
        // the key replays the animation after every result
        <button
          type="button"
          className="kooz"
          key={`${matches.length} ${worst.ids}`}
          onClick={() => {
            cue('kooz');
            open('kooz');
          }}
        >
          <span className="mug">
            <Icon name="cup" />
          </span>
          <span>
            الكوز: <b>{names(players, worst.ids)}</b>
            <small>لبس {worst.goals} جوان</small>
          </span>
        </button>
      )}
      <Sheets>
        {sheet === 'kooz' && worst.ids.length > 0 && (
          <Dialog title="الكوز" onClose={close}>
            <div className="kooz-stage">
              <span className="mug">
                <Icon name="cup" />
              </span>
              <b>{names(players, worst.ids)}</b>
              <p>لبس {worst.goals} جوان</p>
            </div>
          </Dialog>
        )}
      </Sheets>
      <Sheets>
        {sheet === 'unscore' && of && onRemove && (
          <Confirm title="تمسح النتيجة دي؟" yes="امسح النتيجة" onClose={close} onYes={() => onRemove(of)} />
        )}
      </Sheets>
      {matches.map((m) => (
        <div className="card row match" key={m.id}>
          <strong className="min-w-0 flex-1">{names(players, m.winnerIds)}</strong>
          {/* RTL puts the first number next to the winners */}
          <b className="money">
            {m.goals[0]} - {m.goals[1]}
          </b>
          <span className="min-w-0 flex-1 text-end text-soft">{names(players, m.loserIds)}</span>
          {onRemove && (
            <button className="ghost w-11 px-0" aria-label="امسح النتيجة" onClick={() => open('unscore', { of: m.id })}>
              <Icon name="close" />
            </button>
          )}
        </div>
      ))}
    </>
  );
}

export function MatchForm({
  players,
  onSave,
}: {
  players: Player[];
  onSave: (winnerIds: string[], loserIds: string[], goals: [number, number]) => void;
}) {
  const [winners, setWinners] = useState<string[]>([]);
  const [won, setWon] = useState('');
  const [lost, setLost] = useState('');
  const losers = players.filter((p) => !winners.includes(p.id)).map((p) => p.id);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(winners, losers, [Number(won), Number(lost)]);
      }}
    >
      <p className="muted">دوس على اللي كسبوا</p>
      <div className="items">
        {players.map((p) => (
          <button
            type="button"
            key={p.id}
            aria-pressed={winners.includes(p.id)}
            className={winners.includes(p.id) ? 'toggle on' : 'ghost'}
            onClick={() => setWinners(winners.includes(p.id) ? winners.filter((x) => x !== p.id) : [...winners, p.id])}
          >
            {p.name}
          </button>
        ))}
      </div>
      <label>
        جوان الكسبان
        <input
          type="number"
          inputMode="numeric"
          min={lost === '' ? 1 : Number(lost) + 1}
          step={1}
          required
          value={won}
          onChange={(e) => setWon(e.target.value)}
        />
      </label>
      <label>
        جوان الخسران
        <input
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          required
          value={lost}
          onChange={(e) => setLost(e.target.value)}
        />
      </label>
      <button disabled={!winners.length || !losers.length}>احفظ النتيجة</button>
    </form>
  );
}
