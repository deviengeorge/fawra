import { expect, it } from 'vitest';
import { budgetLevel } from './money';
import { setBudget } from './services/session';
import type { Session } from './types';

it('warns from 80% of the budget and is over once it is reached', () => {
  expect([79, 80, 99, 100].map((n) => budgetLevel(n, 100))).toEqual([undefined, 'near', 'near', 'over']);
  expect(budgetLevel(500)).toBeUndefined();
});

it('sets a budget and removes it with zero', () => {
  const set = setBudget('a', 100)({} as Session);
  expect(set.budgets).toEqual({ a: 100 });
  expect(setBudget('a', 0)(set).budgets).toEqual({});
});
