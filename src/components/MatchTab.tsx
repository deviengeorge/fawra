import { t } from '../i18n';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { BillLine } from '../lib/money';
import { removeMatch, removePlayer } from '../lib/services/session';
import type { Session } from '../lib/types';
import { Empty } from './Empty';
import { Icon } from './Icon';
import { MatchList } from './Matches';
import { PlayerChip } from './PlayerChip';
import { useHold } from './useHold';
import { useSheet } from './useSheet';

type Props = {
  session: Session;
  lines: BillLine[];
  /** Who is on the pitch as picked, and who the clock is running for. */
  draft: string[];
  current: string[];
  onDraft: (ids: string[]) => void;
  patch: (fn: (s: Session) => Session) => void;
};

/** The pitch, the bench and the results. */
export function MatchTab({ session, lines, draft, current, onDraft, patch }: Props) {
  const { open } = useSheet();
  const hold = useHold();
  const [shake, setShake] = useState({ id: '', n: 0 });

  const tap = (id: string) => {
    if (draft.includes(id)) onDraft(draft.filter((x) => x !== id));
    else if (draft.length < 4) onDraft([...draft, id]);
    else setShake({ id, n: shake.n + 1 });
  };

  const idle = (id: string) =>
    !draft.includes(id) &&
    !session.periods.some((p) => p.playerIds.includes(id)) &&
    !session.orders.some((o) => o.playerId === id);

  const pitch = lines.filter((l) => draft.includes(l.id));
  const bench = lines.filter((l) => !draft.includes(l.id));
  const queue = (session.queue ?? []).flatMap((id) => bench.filter((l) => l.id === id));

  // shared layoutId makes a player slide between bench and pitch
  const player = (line: BillLine) => (
    <motion.div
      className="player"
      key={line.id}
      layoutId={line.id}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
    >
      <div>
        <PlayerChip
          line={line}
          selected={draft.includes(line.id)}
          playing={current.includes(line.id)}
          budget={session.budgets?.[line.id]}
          shake={shake.id === line.id ? shake.n : 0}
          onTap={() => tap(line.id)}
          holding={hold(() => open('player', { of: line.id }))}
          change={
            !current.length || draft.includes(line.id) === current.includes(line.id)
              ? undefined
              : draft.includes(line.id)
                ? 'in'
                : 'out'
          }
        />
      </div>
      {idle(line.id) && (
        <button
          className="ghost w-11 px-0"
          aria-label={t('match.removePlayer', { name: line.name })}
          onClick={() => patch(removePlayer(line.id))}
        >
          <Icon name="close" />
        </button>
      )}
    </motion.div>
  );

  return (
    <>
      <h2>
        {t('match.onPitch')}{' '}
        <small>
          <bdi>{t('match.ofFour', { n: pitch.length })}</bdi>
        </small>
      </h2>
      {pitch.length === 0 && !session.periods.length ? (
        <Empty icon="history" title={t('match.notStarted')}>
          <p className="muted">{t('match.notStartedHint')}</p>
        </Empty>
      ) : (
        <div className="pitch">
          {pitch.map(player)}
          {pitch.length === 0 && <div className="slot">{t('match.emptyPitch')}</div>}
        </div>
      )}
      <h2>{t('match.bench')}</h2>
      <div className="bench">
        {bench.map(player)}
        <button className="chip add" onClick={() => open('join')}>
          {t('match.addToRoom')}
        </button>
      </div>
      {queue.length > 0 && (
        <p className="muted">
          {t('match.queue', { names: queue.map((l, i) => `${i + 1}. ${l.name}`).join(t('list.comma')) })}
        </p>
      )}
      <p className="muted">{t('match.holdPlayer')}</p>
      {session.players.length > 1 && (
        <button className="ghost" onClick={() => open('shuffle')}>
          {t('match.shuffle')}
        </button>
      )}
      {(current.length > 1 || !!session.matches?.length) && <h2>{t('match.results')}</h2>}
      {current.length > 1 && (
        <button className="ghost" onClick={() => open('score')}>
          {t('match.addResult')}
        </button>
      )}
      <MatchList
        players={session.players}
        matches={[...(session.matches ?? [])].reverse()}
        onRemove={(id) => patch(removeMatch(id))}
      />
    </>
  );
}
