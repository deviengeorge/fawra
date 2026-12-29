import { useState } from 'react';
import { t } from '../i18n';
import { shuffle } from '../lib/session';
import type { Mode, Player } from '../lib/types';

/** Draws who plays and who waits. Nothing changes unless طبّق is pressed. */
export function Shuffle({
  players,
  onApply,
  onClose,
}: {
  players: Player[];
  onApply: (playing: string[], queue: string[]) => void;
  onClose: () => void;
}) {
  const [out, setOut] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>(players.length >= 4 ? 'multi' : 'single');
  const [drawn, setDrawn] = useState<Player[] | null>(null);
  const size = mode === 'multi' ? 4 : 2;
  const inRoom = players.filter((p) => !out.includes(p.id));
  const draw = () => setDrawn(shuffle(inRoom));
  const names = (list: Player[]) => list.map((p) => p.name).join(t('list.and'));

  if (drawn) {
    const playing = drawn.slice(0, size);
    const waiting = drawn.slice(size);
    return (
      <>
        <p className="muted">{t('shuffle.playing', { mode: t(`mode.${mode}`) })}</p>
        <p className="text-center text-2xl font-extrabold">
          {names(playing.slice(0, size / 2))}
          <br />
          <small>{t('shuffle.vs')}</small>
          <br />
          {names(playing.slice(size / 2))}
        </p>
        {waiting.length > 0 && (
          <>
            <p className="muted">{t('shuffle.queue')}</p>
            <ol className="list-inside list-decimal">
              {waiting.map((p) => (
                <li key={p.id}>{p.name}</li>
              ))}
            </ol>
          </>
        )}
        <button onClick={onClose}>{t('shuffle.close')}</button>
        <div className="flex justify-center gap-2">
          <button className="ghost small" onClick={draw}>
            {t('shuffle.again')}
          </button>
          <button
            className="ghost small"
            onClick={() =>
              onApply(
                playing.map((p) => p.id),
                waiting.map((p) => p.id),
              )
            }
          >
            {t('common.apply')}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="muted">{t('shuffle.pickOut')}</p>
      <div className="items">
        {players.map((p) => (
          <button
            key={p.id}
            aria-pressed={!out.includes(p.id)}
            className={out.includes(p.id) ? 'ghost' : 'toggle on'}
            onClick={() => setOut(out.includes(p.id) ? out.filter((x) => x !== p.id) : [...out, p.id])}
          >
            {p.name}
          </button>
        ))}
      </div>
      <div className="tabs">
        {(['single', 'multi'] as const).map((m) => (
          <button key={m} aria-pressed={mode === m} onClick={() => setMode(m)}>
            {t(`mode.${m}`)}
          </button>
        ))}
      </div>
      <button disabled={inRoom.length < size} onClick={draw}>
        {t('shuffle.draw')}
      </button>
    </>
  );
}
