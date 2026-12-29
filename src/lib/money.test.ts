import { describe, expect, it } from 'vitest';
import { computeBill, hasCharges, unpaidTotal } from './money';
import type { Session } from './types';

const min = 60_000;
const session = (over: Partial<Session>): Session => ({
  id: 's',
  room: { id: 'r', name: 'R', singlePrice: 60, multiPrice: 90, items: [] },
  players: ['ali', 'omar', 'sara', 'mo', 'hany'].map((id) => ({ id, name: id })),
  periods: [],
  orders: [],
  status: 'open',
  createdAt: 0,
  ...over,
});
const p = (start: number, end: number | null, ...playerIds: string[]) => ({
  id: `${start}`,
  start: start * min,
  end: end === null ? null : end * min,
  playerIds,
});
const totals = (s: Session, now = 0) => Object.fromEntries(computeBill(s, now).lines.map((l) => [l.name, l.total]));

describe('computeBill', () => {
  it('splits each stretch between the players on it and rounds up once', () => {
    const s = session({
      periods: [p(0, 30, 'ali', 'omar'), p(30, 60, 'ali', 'omar', 'sara', 'mo'), p(60, 90, 'ali')],
      orders: [
        { id: '1', playerId: 'omar', name: 'Pepsi', price: 20 },
        { id: '2', playerId: 'hany', name: 'Tea', price: 15 },
      ],
    });
    expect(totals(s)).toEqual({ ali: 57, omar: 47, sara: 12, mo: 12, hany: 15 });
    expect(computeBill(s, 0).roomCheck).toBe(140);
    expect(computeBill(s, 0).collected).toBe(143);
  });

  it('charges less per head when more play the same time', () => {
    const s = session({ periods: [p(0, 30, 'ali', 'omar', 'sara'), p(30, 60, 'ali', 'omar', 'mo', 'hany')] });
    expect(totals(s)).toEqual({ ali: 27, omar: 27, sara: 15, mo: 12, hany: 12 });
  });

  it('does not add a pound from float error', () => {
    const s = session({ periods: [p(0, 20, 'ali', 'omar'), p(20, 60, 'ali', 'omar')] });
    expect(totals(s)).toMatchObject({ ali: 30, omar: 30 });
  });

  it('splits the real check by play share, orders unchanged', () => {
    const s = session({
      periods: [p(0, 45, 'ali', 'omar'), p(45, 60, 'ali')],
      orders: [{ id: '1', playerId: 'omar', name: 'Tea', price: 15 }],
      actual: 85,
    });
    expect(totals(s)).toMatchObject({ ali: 44, omar: 42 });
    expect(computeBill(s, 0).roomCheck).toBe(85);
  });

  it('counts a running period up to now; idle members pay 0', () => {
    const s = session({ periods: [p(0, null, 'ali')] });
    expect(totals(s, 30 * min)).toEqual({ ali: 30, omar: 0, sara: 0, mo: 0, hany: 0 });
  });
});

describe('bill helpers', () => {
  const { lines } = computeBill(session({ periods: [p(0, 60, 'ali', 'omar')] }), 0);

  it('keeps only players who played or ordered', () => {
    expect(lines.filter(hasCharges).map((l) => l.name)).toEqual(['ali', 'omar']);
  });

  it('counts only unpaid totals', () => {
    expect(unpaidTotal(lines, ['ali'])).toBe(30);
    expect(unpaidTotal(lines)).toBe(60);
  });
});
