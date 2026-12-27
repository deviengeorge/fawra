import { expect, test } from 'vitest';
import { homeStats } from './stats';
import type { Session } from './types';

const HOUR = 3_600_000;
const session = (createdAt: number, ids: string[], hours: number, status: Session['status'] = 'paid'): Session => ({
  id: String(createdAt), createdAt, status, orders: [],
  room: { id: 'r', name: 'r', singlePrice: 60, multiPrice: 90, items: [] },
  players: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
  periods: [{ id: 'p', start: 0, end: hours * HOUR, playerIds: ids }],
});

test('month spend and most played player', () => {
  const now = new Date(2026, 4, 20).getTime();
  const sessions = [
    session(new Date(2026, 4, 1).getTime(), ['a'], 1),
    session(new Date(2026, 3, 1).getTime(), ['b'], 3),
    session(new Date(2026, 4, 2).getTime(), ['a'], 9, 'open'),
  ];
  expect(homeStats(sessions, now)).toEqual({ spent: 60, top: { id: 'b', name: 'B' } });
  expect(homeStats([], now)).toBeNull();
});
