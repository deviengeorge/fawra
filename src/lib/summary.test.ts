import { expect, it } from 'vitest';
import { computeBill } from './money';
import { summaryText } from './summary';
import type { Session } from './types';

it('lists only players who owe, then the total', () => {
  const s: Session = {
    id: 's', status: 'open', createdAt: 0,
    room: { id: 'r', name: 'أرينا', singlePrice: 60, multiPrice: 90, items: [] },
    players: [{ id: 'a', name: 'علي' }, { id: 'b', name: 'عمر' }],
    periods: [{ id: 'p', start: 0, end: 3_600_000, playerIds: ['a'] }],
    orders: [],
  };
  expect(summaryText(s, computeBill(s, 0))).toBe('حساب الروم · أرينا\nعلي: 60 ج (لعب 1:00:00)\nالإجمالي: 60 ج');
});
