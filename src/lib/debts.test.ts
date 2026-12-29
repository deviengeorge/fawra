import { expect, it } from 'vitest';
import { debts } from './debts';
import { debtText } from './summary';
import type { Session } from './types';

const session = (id: string, createdAt: number, paidIds?: string[], status: Session['status'] = 'paid'): Session => ({
  id,
  createdAt,
  status,
  paidIds,
  room: { id: 'r', name: 'أرينا', singlePrice: 60, multiPrice: 90, items: [] },
  players: [
    { id: 'a', name: 'علي' },
    { id: 'b', name: 'عمر' },
  ],
  periods: [{ id: 'p', start: 0, end: 3_600_000, playerIds: ['a', 'b'] }],
  orders: [],
});

it('adds up what each player still owes, and skips settled or open sessions', () => {
  const list = debts([
    session('1', 1, ['a']),
    session('2', 2, ['a']),
    session('3', 3),
    session('4', 4, ['a'], 'open'),
    session('5', 5, ['a', 'b']),
  ]);
  expect(list.map((d) => [d.name, d.total, d.items.map((i) => i.sessionId)])).toEqual([['عمر', 60, ['2', '1']]]);
  const text = debtText(list[0], 'ali@instapay');
  expect(text).toContain('لسه عليك 60 ج');
  expect(text).toContain('حوّل على: ali@instapay');
});

it('nets what two people paid for each other across nights', () => {
  const night = (id: string, createdAt: number, payerId: string): Session => ({ ...session(id, createdAt), payerId });
  expect(debts([night('1', 1, 'a')]).map((d) => [d.name, d.to?.name, d.total])).toEqual([['عمر', 'علي', 30]]);
  expect(debts([night('1', 1, 'a'), night('2', 2, 'b')])).toEqual([]);
  const turned = debts([night('1', 1, 'a'), night('2', 2, 'b'), night('3', 3, 'b')]);
  expect(turned.map((d) => [d.name, d.to?.name, d.total, d.items.map((i) => i.amount)])).toEqual([
    ['علي', 'عمر', 30, [30, 30, -30]],
  ]);
});
