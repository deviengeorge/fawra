import { motion } from 'motion/react';
import { useState } from 'react';
import type { BillLine } from '../lib/money';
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
          aria-label={`شيل ${line.name}`}
          onClick={() => patch((s) => ({ ...s, players: s.players.filter((p) => p.id !== line.id) }))}
        >
          <Icon name="close" />
        </button>
      )}
    </motion.div>
  );

  return (
    <>
      <h2>
        في الملعب{' '}
        <small>
          <bdi>{pitch.length} من 4</bdi>
        </small>
      </h2>
      {pitch.length === 0 && !session.periods.length ? (
        <Empty icon="history" title="العداد لسه ما اشتغلش">
          <p className="muted">دوس على زبون من الدكة ينزل، وبعدين دوس ابدأ.</p>
        </Empty>
      ) : (
        <div className="pitch">
          {pitch.map(player)}
          {pitch.length === 0 && <div className="slot">دوس على زبون من الدكة ينزل</div>}
        </div>
      )}
      <h2>على الدكة</h2>
      <div className="bench">
        {bench.map(player)}
        <button className="chip add" onClick={() => open('join')}>
          + ضيف للروم
        </button>
      </div>
      {queue.length > 0 && <p className="muted">الدور: {queue.map((l, i) => `${i + 1}. ${l.name}`).join('، ')}</p>}
      <p className="muted">دوس مطوّل على زبون للاختصارات</p>
      {session.players.length > 1 && (
        <button className="ghost" onClick={() => open('shuffle')}>
          قرعة: مين يلعب؟
        </button>
      )}
      {(current.length > 1 || !!session.matches?.length) && <h2>الماتشات</h2>}
      {current.length > 1 && (
        <button className="ghost" onClick={() => open('score')}>
          + سجّل نتيجة
        </button>
      )}
      <MatchList
        players={session.players}
        matches={[...(session.matches ?? [])].reverse()}
        onRemove={(id) => patch((s) => ({ ...s, matches: s.matches?.filter((m) => m.id !== id) }))}
      />
    </>
  );
}
