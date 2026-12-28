import { modeOf } from './money';
import { uid } from './uid';
import type { Item, Mode, Order, Period, Session } from './types';

export const newOrder = (playerId: string, item: Pick<Item, 'name' | 'price'>): Order => ({
  id: uid(),
  playerId,
  name: item.name,
  price: item.price,
});

export const running = (periods: Period[]) => periods.find((p) => p.end === null);

/** Running unchanged this long: probably nobody pressed stop. */
export const forgotten = (periods: Period[], now: number) => {
  const current = running(periods);
  return !!current && now - current.start >= 3 * 3_600_000;
};

const sameIds = (a: string[], b: string[]) => a.length === b.length && a.every((id) => b.includes(id));

export function apply(periods: Period[], playerIds: string[], now: number): Period[] {
  const current = running(periods);
  if (sameIds(current?.playerIds ?? [], playerIds)) return periods;
  const closed = periods.map((p) => (p.end === null ? { ...p, end: now } : p)).filter((p) => p.end! > p.start);
  return playerIds.length
    ? [...closed, { id: uid(), start: now, end: null, playerIds: playerIds.slice(0, 4) }]
    : closed;
}

export function shuffle<T>(list: T[], random = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** What to tell the staff when the player count goes from `before` to `after`. */
export function switchAlert(before: number, after: number): Mode | 'stop' | null {
  if (!after) return before ? 'stop' : null;
  return before && modeOf(before) === modeOf(after) ? null : modeOf(after);
}

/** Every session change goes through here: the shop's number covers only what was played and ordered when it was typed. */
export function revise(s: Session, fn: (s: Session) => Session): Session {
  const next = fn(s);
  const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
  return same(next.periods, s.periods) && same(next.orders, s.orders) ? next : { ...next, actual: undefined };
}

export type PeriodError = 'order' | 'future' | 'overlap' | 'players';

export function validatePeriods(periods: Period[], now: number): PeriodError | null {
  const sorted = [...periods].sort((a, b) => a.start - b.start);
  for (const [i, p] of sorted.entries()) {
    if (p.playerIds.length < 1 || p.playerIds.length > 4) return 'players';
    if (p.end === null || p.end <= p.start) return 'order';
    if (p.end > now) return 'future';
    if (i && p.start < sorted[i - 1].end!) return 'overlap';
  }
  return null;
}
