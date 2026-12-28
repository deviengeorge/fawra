import { expect, it } from 'vitest';
import { computeBill } from './money';
import { playerText, summaryText, timeline } from './summary';
import type { Session } from './types';

it('lists only players who owe, then the total', () => {
  const s: Session = {
    id: 's',
    status: 'open',
    createdAt: 0,
    room: { id: 'r', name: 'أرينا', singlePrice: 60, multiPrice: 90, items: [] },
    players: [
      { id: 'a', name: 'علي' },
      { id: 'b', name: 'عمر' },
    ],
    periods: [{ id: 'p', start: 0, end: 3_600_000, playerIds: ['a'] }],
    orders: [],
  };
  expect(summaryText(s, computeBill(s, 0))).toBe('\u200Fفورة · أرينا\n\u200Fعلي: 60 ج (لعب ساعة)\n\u200Fالإجمالي: 60 ج');
});

it('tells a player who they played with, when and for how long', () => {
  const m = 60_000;
  const s: Session = {
    id: 's',
    status: 'open',
    createdAt: 0,
    room: { id: 'r', name: 'أرينا', singlePrice: 60, multiPrice: 90, items: [] },
    players: [
      { id: 'd', name: 'ديفين' },
      { id: 'b', name: 'بيشوي' },
      { id: 'r', name: 'روماني' },
    ],
    periods: [
      { id: '1', start: 0, end: 10 * m, playerIds: ['d', 'b'] },
      { id: '2', start: 10 * m, end: 20 * m, playerIds: ['b', 'd'] }, // same pair goes on: one stretch
      { id: '3', start: 20 * m, end: 60 * m, playerIds: ['d', 'r'] },
      { id: '4', start: 70 * m, end: 80 * m, playerIds: ['r'] },
    ],
    orders: [],
  };
  expect(timeline(s, 'd', 0)).toEqual([
    { start: 0, end: 20 * m, mode: 'single', others: ['بيشوي'], price: 10 },
    { start: 20 * m, end: 60 * m, mode: 'single', others: ['روماني'], price: 20 },
  ]);
  const [dLine, , rLine] = computeBill(s, 0).lines;
  expect(playerText(s, dLine, false, true)).toContain('20 دقيقة سنجل مع بيشوي = 10 ج');
  expect(playerText(s, dLine, false)).not.toContain('بيشوي');
  expect(playerText(s, rLine, false, true)).toContain('10 دقائق سنجل لوحدك = 10 ج');
});

it('starts every line right to left, even with Latin names', () => {
  const s: Session = {
    id: 's',
    status: 'open',
    createdAt: 0,
    room: { id: 'r', name: 'Arena', singlePrice: 60, multiPrice: 90, items: [] },
    players: [{ id: 'd', name: 'Devien' }],
    periods: [{ id: '1', start: 0, end: 60_000, playerIds: ['d'] }],
    orders: [],
  };
  const lines = playerText(s, computeBill(s, 0).lines[0], false, true).split('\n');
  for (const line of lines) expect(line).toMatch(/^\u200F[\u0621-\u064A]/);
});
