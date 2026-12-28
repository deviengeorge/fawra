import { useState } from 'react';
import { MODE } from '../lib/format';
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
  const names = (list: Player[]) => list.map((p) => p.name).join(' و');

  if (drawn) {
    const playing = drawn.slice(0, size);
    const waiting = drawn.slice(size);
    return (
      <>
        <p className="muted">في الماتش · {MODE[mode]}</p>
        <p className="text-center text-2xl font-extrabold">
          {names(playing.slice(0, size / 2))}
          <br />
          <small>ضد</small>
          <br />
          {names(playing.slice(size / 2))}
        </p>
        {waiting.length > 0 && (
          <>
            <p className="muted">الدور</p>
            <ol className="list-inside list-decimal">
              {waiting.map((p) => (
                <li key={p.id}>{p.name}</li>
              ))}
            </ol>
          </>
        )}
        <button onClick={onClose}>إغلاق</button>
        <div className="flex justify-center gap-2">
          <button className="ghost small" onClick={draw}>
            لخبط تاني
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
            طبّق
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <p className="muted">دوس على اللي مش هيلعب</p>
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
            {MODE[m]}
          </button>
        ))}
      </div>
      <button disabled={inRoom.length < size} onClick={draw}>
        اعمل القرعة
      </button>
    </>
  );
}
