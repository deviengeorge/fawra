import { describe, expect, it } from 'vitest';
import type { Session } from '../types';
import {
  addMatch,
  addOrders,
  addPlayers,
  markPaid,
  removeMatch,
  removeOrders,
  removePlayer,
  setActual,
  setPeriods,
  setPrices,
  setQueue,
  switchPlayers,
  togglePaid,
} from './session';

const base: Session = {
  id: 's',
  room: { id: 'r', name: 'R', singlePrice: 60, multiPrice: 90, items: [] },
  players: [{ id: 'a', name: 'علي' }],
  periods: [],
  orders: [{ id: 'o1', playerId: 'a', name: 'شاي', price: 15 }],
  status: 'open',
  createdAt: 0,
};

it('adds players as copies, so a later rename cannot reach an old session', () => {
  const player = { id: 'm', name: 'منى' };
  const next = addPlayers(player)(base);
  expect(next.players.map((p) => p.id)).toEqual(['a', 'm']);
  expect(next.players[1]).not.toBe(player);
  expect(removePlayer('a')(next).players).toEqual([player]);
  expect(base.players).toHaveLength(1);
});

it('adds and removes orders', () => {
  const next = addOrders({ id: 'o2', playerId: 'a', name: 'بيبسي', price: 20 })(base);
  expect(next.orders.map((o) => o.id)).toEqual(['o1', 'o2']);
  expect(removeOrders(['o1', 'o2'])(next).orders).toEqual([]);
});

it('adds and removes a match on a session saved without any', () => {
  const match = { id: 'm1', winnerIds: ['a'], loserIds: ['b'], goals: [2, 0] as [number, number] };
  const next = addMatch(match)(base);
  expect(next.matches).toEqual([match]);
  expect(removeMatch('m1')(next).matches).toEqual([]);
});

it('switches who the clock runs for, then stops it', () => {
  const running = switchPlayers(['a'], 1000)(base);
  expect(running.periods).toMatchObject([{ start: 1000, end: null, playerIds: ['a'] }]);
  expect(switchPlayers([], 5000)(running).periods).toMatchObject([{ start: 1000, end: 5000 }]);
  expect(setPeriods([])(running).periods).toEqual([]);
});

describe('money and marks', () => {
  it('toggles who paid', () => {
    const paid = togglePaid('a')(base);
    expect(paid.paidIds).toEqual(['a']);
    expect(togglePaid('a')(paid).paidIds).toEqual([]);
  });
  it('sets prices for this session only', () => {
    expect(setPrices(70, 100)(base).room).toMatchObject({ singlePrice: 70, multiPrice: 100 });
    expect(base.room.singlePrice).toBe(60);
  });
  it('sets the shop total, the queue and the paid status', () => {
    expect(setActual(50)(base).actual).toBe(50);
    expect(setQueue(['a'])(base).queue).toEqual(['a']);
    expect(markPaid(base).status).toBe('paid');
  });
});
